import mongoose from 'mongoose';

const rebateConfigSchema = new mongoose.Schema({
  staff: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  commissionPercentage: { type: Number },
  ratePerSize: { type: Number },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.RebateConfig || mongoose.model('RebateConfig', rebateConfigSchema);