import { Router } from 'express';
import {
  uploadDocument, getDocument, getDocumentFile, listMyDocuments, listDocumentsForPatient, deleteDocument,
  createGrant, listGrants, revokeGrant, getAccessLogs,
} from '../controllers/documentController.js';
import { requireAuth, requireRole, requireFeatureByRole } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';

const router = Router();

router.post(
  '/',
  requireAuth, requireRole('patient', 'doctor'),
  requireFeatureByRole({ patient: 'medical_records', doctor: 'appointment_management' }),
  uploadSingle('file'), uploadDocument,
);
router.get('/mine', requireAuth, requireRole('patient'), listMyDocuments);
router.get('/', requireAuth, requireRole('doctor', 'hospital', 'staff', 'admin'), listDocumentsForPatient); // ?patientId=
router.get('/:id', requireAuth, getDocument); // ownership checked inside
router.get('/:id/file', requireAuth, getDocumentFile); // ownership checked inside
router.delete('/:id', requireAuth, deleteDocument); // ownership checked inside

router.post('/:id/grants', requireAuth, createGrant); // ownership checked inside
router.get('/:id/grants', requireAuth, listGrants); // ownership checked inside
router.delete('/:id/grants/:grantId', requireAuth, revokeGrant); // ownership checked inside

router.get('/:id/access-logs', requireAuth, getAccessLogs); // ownership checked inside

export default router;
