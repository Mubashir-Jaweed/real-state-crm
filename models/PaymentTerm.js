import mongoose from 'mongoose';

const paymentTermSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g., "Full Payment", "12 Months Installments"
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.PaymentTerm || mongoose.model('PaymentTerm', paymentTermSchema);