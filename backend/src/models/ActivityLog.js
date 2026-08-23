import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'create_doctor',
  'create_staff',
  'assign_doctor',
  'accept_appointment',
  'reject_appointment',
  'block_appointment',
];

const activityLogSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Snapshotted so the log still reads sensibly if the acting user is ever removed.
    actorName: { type: String, required: true },
    actorRole: { type: String, enum: ['hospital', 'staff'], required: true },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    description: { type: String, required: true },
    targetType: { type: String, enum: ['doctor', 'staff', 'appointment'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('ActivityLog', activityLogSchema);
