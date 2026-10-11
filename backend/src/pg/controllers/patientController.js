import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const USER_SELECT = { id: true, name: true, email: true, phone: true };

export const getMyProfile = asyncHandler(async (req, res) => {
  const [user, profile] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.user.id }, select: USER_SELECT }),
    prisma.patientProfile.findUnique({ where: { userId: req.user.id } }),
  ]);
  res.json({ user, profile });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const { dob, gender, bloodGroup, address, emergencyContactName, emergencyContactPhone } = req.body;
  if (gender !== undefined && gender !== null && !['male', 'female', 'other'].includes(gender)) {
    return res.status(400).json({ message: 'gender must be male, female, or other' });
  }
  const data = {
    ...(dob !== undefined ? { dob: dob ? new Date(dob) : null } : {}),
    ...(gender !== undefined ? { gender } : {}),
    ...(bloodGroup !== undefined ? { bloodGroup } : {}),
    ...(address !== undefined ? { address } : {}),
    ...(emergencyContactName !== undefined ? { emergencyContactName } : {}),
    ...(emergencyContactPhone !== undefined ? { emergencyContactPhone } : {}),
  };
  const profile = await prisma.patientProfile.upsert({
    where: { userId: req.user.id },
    update: data,
    create: { userId: req.user.id, address: '', ...data },
  });
  res.json({ profile });
});

// Same IDOR pattern as GET /api/pg/users/:id/profile — self or admin only.
// Deliberately does not expose appointments/medical records (not ported
// to Postgres yet) or any doctor-relationship view — nothing here for a
// doctor's request to leak, by construction.
export const getPatientProfileById = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const user = await prisma.user.findUnique({ where: { id: req.params.id }, select: { ...USER_SELECT, role: true } });
  if (!user || user.role !== 'patient') return res.status(404).json({ message: 'Patient not found' });

  const profile = await prisma.patientProfile.findUnique({ where: { userId: req.params.id } });
  res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone }, profile });
});
