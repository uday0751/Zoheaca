import mongoose from 'mongoose';

export const STAFF_ROLES = ['receptionist', 'coordinator', 'manager', 'nurse'];
export const STAFF_PERMISSIONS = [
  'assign_doctor',
  'accept_appointment',
  'reject_appointment',
  'block_appointment',
  'manage_staff',
  'manage_doctors',
];

const staffProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    staffRole: { type: String, enum: STAFF_ROLES, required: true },
    permissions: { type: [String], enum: STAFF_PERMISSIONS, default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('StaffProfile', staffProfileSchema);
