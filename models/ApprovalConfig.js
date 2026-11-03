import mongoose from 'mongoose';

const approvalConfigSchema = new mongoose.Schema({
  moduleName: { type: String, required: true }, // e.g., 'Booking', 'Discount'
  requireApproval: { type: Boolean, default: true },
  approverRoles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Role' }], // Kis role ko permission hai
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.ApprovalConfig || mongoose.model('ApprovalConfig', approvalConfigSchema);