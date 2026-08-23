import mongoose from 'mongoose';

const patientProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dob: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    address: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('PatientProfile', patientProfileSchema);
