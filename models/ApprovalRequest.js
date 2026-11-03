import mongoose from 'mongoose';

const approvalRequestSchema = new mongoose.Schema({
  referenceType: { type: String, required: true }, // e.g., 'BookingExtension', 'Rebate'
  referenceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  comments: { type: String },
  actionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actionAt: { type: Date }
}, { timestamps: true });

export default mongoose.models.ApprovalRequest || mongoose.model('ApprovalRequest', approvalRequestSchema);