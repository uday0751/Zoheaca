import mongoose from 'mongoose';

const securityEventSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, enum: ['fake_profile', 'spam', 'misbehavior', 'unusual_activity', 'access_violation'], required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
    status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
    score: { type: Number, min: 0, max: 100, default: 0 },
    title: { type: String, required: true },
    description: { type: String, required: true },
    signals: { type: [String], default: [] },
    evidence: { type: mongoose.Schema.Types.Mixed, default: {} },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    resolutionNote: { type: String, default: '' },
  },
  { timestamps: true }
);

securityEventSchema.index({ status: 1, severity: 1, createdAt: -1 });
securityEventSchema.index({ user: 1, createdAt: -1 });
export default mongoose.model('SecurityEvent', securityEventSchema);
