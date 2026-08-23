import mongoose from 'mongoose';

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    dosage: { type: String, default: '' },
    frequency: { type: String, default: '' },
    duration: { type: String, default: '' },
  },
  { _id: false }
);

const consultationSchema = new mongoose.Schema(
  {
    diagnosis: { type: String, default: '' },
    medicines: { type: [medicineSchema], default: [] },
    precautions: { type: String, default: '' },
    summary: { type: String, default: '' },
    updatedAt: { type: Date },
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    type: {
      type: String,
      enum: ['prescription', 'report', 'document', 'other'],
      default: 'document',
    },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

const invoiceItemSchema = new mongoose.Schema(
  {
    description: { type: String, default: '' },
    amount: { type: Number, default: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    items: { type: [invoiceItemSchema], default: [] },
    totalAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'paid', 'overdue', 'cancelled'],
      default: 'pending',
    },
    issuedDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    paidAt: { type: Date },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Set only when the patient booked a specific doctor. Hospitals cannot
    // reassign these — they may only accept / reject / block.
    requestedDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Null until either the patient tags a doctor directly, or the hospital
    // assigns one for an untagged request.
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    type: { type: String, enum: ['clinic'], default: 'clinic' },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'confirmed', 'rejected', 'blocked', 'completed', 'cancelled'],
      default: 'pending',
    },
    notes: { type: String, default: '' },
    consultation: { type: consultationSchema, default: () => ({}) },
    attachments: { type: [attachmentSchema], default: [] },
    invoice: { type: invoiceSchema, default: null },
  },
  { timestamps: true }
);

appointmentSchema.index({ hospital: 1, status: 1, createdAt: -1 });
appointmentSchema.index({ hospital: 1, patient: 1 });

export default mongoose.model('Appointment', appointmentSchema);
