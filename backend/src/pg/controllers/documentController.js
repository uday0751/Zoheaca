import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { storageProvider } from '../services/storage/index.js';
import { authorizeDocumentAccess, toSafeDocument } from '../utils/documentAccess.js';
import { resolveActor } from '../utils/permissions.js';
import { notifyUser } from '../services/notifications/index.js';

const DOCUMENT_TYPES = ['prescription', 'report', 'lab_result', 'scan', 'document', 'other'];

// upload.js's fileFilter only checks the CLIENT-DECLARED multipart
// Content-Type for the file part — trivially spoofable (any file can be
// sent with `Content-Type: application/pdf` regardless of real content).
// This checks the actual bytes against each allowed type's magic number,
// so a mislabeled file is rejected before it's ever written to storage.
function matchesDeclaredType(buffer, mimeType) {
  if (buffer.length < 12) return false;
  if (mimeType === 'application/pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (mimeType === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'file is required' });
  if (!matchesDeclaredType(req.file.buffer, req.file.mimetype)) {
    return res.status(400).json({ message: 'File content does not match its declared type' });
  }
  const docType = DOCUMENT_TYPES.includes(req.body.docType) ? req.body.docType : 'document';

  let patientId;
  let appointmentId = null;
  let organizationId = null;

  if (req.user.role === 'patient') {
    patientId = req.user.id;
    if (req.body.appointmentId) {
      const appointment = await prisma.appointment.findUnique({ where: { id: req.body.appointmentId } });
      if (!appointment || appointment.patientId !== req.user.id) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      appointmentId = appointment.id;
      organizationId = appointment.organizationId;
    }
  } else {
    // doctor
    const { patientId: bodyPatientId, appointmentId: bodyAppointmentId } = req.body;
    if (!bodyPatientId) return res.status(400).json({ message: 'patientId is required' });

    // Never let a doctor attach a document to a patient they have no
    // legitimate appointment relationship with.
    const relationship = await prisma.appointment.findFirst({ where: { doctorId: req.user.id, patientId: bodyPatientId } });
    if (!relationship) return res.status(403).json({ message: 'No relationship with this patient' });

    patientId = bodyPatientId;
    if (bodyAppointmentId) {
      const appointment = await prisma.appointment.findUnique({ where: { id: bodyAppointmentId } });
      if (!appointment || appointment.doctorId !== req.user.id || appointment.patientId !== bodyPatientId) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      appointmentId = appointment.id;
      organizationId = appointment.organizationId;
    } else {
      organizationId = relationship.organizationId;
    }
  }

  const stored = await storageProvider.save(req.file.buffer, { originalName: req.file.originalname, mimeType: req.file.mimetype });
  const document = await prisma.medicalDocument.create({
    data: {
      patientId, uploadedById: req.user.id, appointmentId, organizationId,
      docType, fileUrl: stored.key, fileMime: req.file.mimetype, fileSize: req.file.size,
      storageProvider: storageProvider.name,
    },
  });

  res.status(201).json({ document: toSafeDocument(document) });

  // Only notify the patient when someone else (their doctor) added a
  // document — no need to tell a patient about their own upload.
  if (req.user.role === 'doctor') {
    const doctor = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } }).catch(() => null);
    notifyUser(patientId, {
      actor: req.user.id, type: 'medical_document_added', category: 'medical', priority: 'high',
      title: 'New medical document',
      message: `${doctor?.name || 'Your doctor'} added a new ${docType.replace('_', ' ')} to your medical record.`,
      details: { documentType: docType },
      entityType: 'medical_document', entityId: document.id, actionUrl: '/patient/medical-records',
    }).catch((err) => console.error('Document-upload notification failed:', err));
  }
});

export const getDocument = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (!(await authorizeDocumentAccess(req, document))) return res.status(403).json({ message: 'Forbidden' });

  await prisma.documentAccessLog.create({ data: { documentId: document.id, accessedById: req.user.id, action: 'view' } });
  res.json({ document: toSafeDocument(document) });
});

// The only place document bytes are ever served from — never a public
// static path. Every fetch is authenticated, authorization-checked, and
// logged.
export const getDocumentFile = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (!(await authorizeDocumentAccess(req, document))) return res.status(403).json({ message: 'Forbidden' });

  await prisma.documentAccessLog.create({ data: { documentId: document.id, accessedById: req.user.id, action: 'download' } });

  const stream = await storageProvider.readStream(document.fileUrl);
  res.setHeader('Content-Type', document.fileMime || 'application/octet-stream');
  res.setHeader('Content-Disposition', 'inline');
  stream.pipe(res);
});

export const listMyDocuments = asyncHandler(async (req, res) => {
  const documents = await prisma.medicalDocument.findMany({ where: { patientId: req.user.id }, orderBy: { createdAt: 'desc' } });
  res.json({ documents: documents.map(toSafeDocument) });
});

// Doctor/hospital/staff/admin listing documents — every branch is scoped
// so unrelated patients' documents never appear. A doctor must always
// narrow to one specific patientId (their relationship check depends on
// it); hospital/staff/admin may omit it to browse their whole org's
// documents, since their scoping is already organization-wide.
export const listDocumentsForPatient = asyncHandler(async (req, res) => {
  const { patientId } = req.query;
  if (req.user.role === 'doctor' && !patientId) {
    return res.status(400).json({ message: 'patientId is required' });
  }

  const where = patientId ? { patientId } : {};

  if (req.user.role === 'doctor') {
    const myAppointments = await prisma.appointment.findMany({ where: { doctorId: req.user.id, patientId }, select: { id: true } });
    if (!myAppointments.length) return res.status(403).json({ message: 'No relationship with this patient' });
    const grantedDocIds = (await prisma.documentAccessGrant.findMany({ where: { grantedToId: req.user.id }, select: { documentId: true } })).map((g) => g.documentId);
    where.OR = [{ appointmentId: { in: myAppointments.map((a) => a.id) } }, { id: { in: grantedDocIds } }];
  } else if (req.user.role === 'hospital' || req.user.role === 'staff') {
    const actor = await resolveActor(req.user);
    if (!actor) return res.status(403).json({ message: 'Forbidden' });
    where.organizationId = actor.organizationId;
  } else if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  } else if (!patientId) {
    // Admin with no patientId narrowing and no org to scope to — refuse
    // rather than silently return every document in the system.
    return res.status(400).json({ message: 'patientId is required for admin document lookups' });
  }

  const documents = await prisma.medicalDocument.findMany({
    where, orderBy: { createdAt: 'desc' },
    include: {
      patient: { select: { id: true, name: true } },
      uploadedBy: { select: { id: true, name: true } },
      appointment: { select: { id: true, date: true, type: true } },
    },
  });
  res.json({ documents: documents.map(toSafeDocument) });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });

  const canDelete = req.user.role === 'admin' || document.uploadedById === req.user.id || document.patientId === req.user.id;
  if (!canDelete) return res.status(403).json({ message: 'Forbidden' });

  await storageProvider.delete(document.fileUrl);
  await prisma.medicalDocument.delete({ where: { id: document.id } });
  res.json({ message: 'Document deleted' });
});

// --- Explicit access grants -------------------------------------------------

export const createGrant = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });

  const canGrant = req.user.role === 'admin' || document.patientId === req.user.id || document.uploadedById === req.user.id;
  if (!canGrant) return res.status(403).json({ message: 'Forbidden' });

  const { grantedToId, scope } = req.body;
  if (!grantedToId) return res.status(400).json({ message: 'grantedToId is required' });
  if (scope && !['view', 'download'].includes(scope)) return res.status(400).json({ message: 'scope must be view or download' });

  const targetUser = await prisma.user.findUnique({ where: { id: grantedToId } });
  if (!targetUser) return res.status(404).json({ message: 'User not found' });

  const grant = await prisma.documentAccessGrant.upsert({
    where: { documentId_grantedToId: { documentId: document.id, grantedToId } },
    update: { scope: scope || 'view', grantedById: req.user.id },
    create: { documentId: document.id, grantedToId, grantedById: req.user.id, scope: scope || 'view' },
  });
  res.status(201).json({ grant });
});

export const listGrants = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });

  const canView = req.user.role === 'admin' || document.patientId === req.user.id || document.uploadedById === req.user.id;
  if (!canView) return res.status(403).json({ message: 'Forbidden' });

  const grants = await prisma.documentAccessGrant.findMany({
    where: { documentId: document.id },
    include: { grantedTo: { select: { id: true, name: true, email: true, role: true } } },
  });
  res.json({ grants });
});

export const revokeGrant = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });

  const canRevoke = req.user.role === 'admin' || document.patientId === req.user.id || document.uploadedById === req.user.id;
  if (!canRevoke) return res.status(403).json({ message: 'Forbidden' });

  const grant = await prisma.documentAccessGrant.findUnique({ where: { id: req.params.grantId } });
  if (!grant || grant.documentId !== document.id) return res.status(404).json({ message: 'Grant not found' });

  await prisma.documentAccessGrant.delete({ where: { id: grant.id } });
  res.json({ message: 'Access revoked' });
});

// --- Audit trail -------------------------------------------------------------

// "Who has viewed my records" — only the patient who owns the document or
// an admin may see the access log itself.
export const getAccessLogs = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });

  const canView = req.user.role === 'admin' || document.patientId === req.user.id;
  if (!canView) return res.status(403).json({ message: 'Forbidden' });

  const logs = await prisma.documentAccessLog.findMany({
    where: { documentId: document.id },
    include: { accessedBy: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ logs });
});
