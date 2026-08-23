import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin', 'hospital', 'staff'],
      required: true,
    },
    accountStatus: { type: String, enum: ['active', 'restricted', 'blocked'], default: 'active' },
    accessRestrictions: {
      type: [String],
      enum: ['appointment_booking', 'appointment_management', 'profile_management', 'user_management', 'billing'],
      default: [],
    },
    moderationReason: { type: String, default: '' },
    riskScore: { type: Number, min: 0, max: 100, default: 0 },
    riskLevel: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'low' },
    location: {
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: '' },
      region: { type: String, default: '' },
    },
    lastLoginAt: { type: Date, default: null },
    loginCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, accountStatus: 1, createdAt: -1 });
userSchema.index({ 'location.country': 1, 'location.city': 1 });

export default mongoose.model('User', userSchema);
