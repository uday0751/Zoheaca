import mongoose from 'mongoose';

const hospitalProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    profileType: { type: String, enum: ['hospital', 'clinic'], required: true },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    departments: { type: [String], default: [] },
    bedCapacity: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('HospitalProfile', hospitalProfileSchema);
