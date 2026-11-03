import mongoose from 'mongoose';

const smsMaskingSchema = new mongoose.Schema({
  maskName: { type: String, required: true, unique: true }, // e.g., 'ALGHAFOOR'
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.SMSMasking || mongoose.model('SMSMasking', smsMaskingSchema);