import mongoose from 'mongoose';

const workingHourSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      required: true,
    },
    start: { type: String, required: true },
    end: { type: String, required: true },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    specialty: { type: String, required: true },
    experienceYears: { type: Number, default: 0 },
    consultationFee: { type: Number, required: true },
    clinicName: { type: String, required: true },
    clinicAddress: { type: String, required: true },
    workingHours: { type: [workingHourSchema], default: [] },
    bio: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'away', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

doctorProfileSchema.index({ hospital: 1, status: 1, createdAt: -1 });

export default mongoose.model('DoctorProfile', doctorProfileSchema);
