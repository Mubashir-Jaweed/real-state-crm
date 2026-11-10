import mongoose from 'mongoose';

const PolicySchema = new mongoose.Schema({
  category: { type: String, required: true },
  name: { type: String, required: true },
  effectiveDate: { type: Date, default: Date.now },
  description: { type: String, default: '' },
  attachmentUrl: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.models.Policy || mongoose.model('Policy', PolicySchema);