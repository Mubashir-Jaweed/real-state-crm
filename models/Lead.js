import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema({
  leadNo: { type: String, unique: true, sparse: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  source: { type: String }, // Facebook, Instagram, Walk-in
  priority: { type: String }, // High, Medium, Low
  budgetMin: { type: Number },
  budgetMax: { type: Number },
  areaOfInterest: { type: mongoose.Schema.Types.ObjectId, ref: 'Area' },
  remarks: { type: String },
  status: { type: String, enum: ['Open', 'In Progress', 'Close Won', 'Close Loss'], default: 'Open' },
  assignTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Assigned staff member
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

leadSchema.index({ client: 1 });
leadSchema.index({ project: 1 });
leadSchema.index({ assignTo: 1, createdAt: -1 });
leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ source: 1 });
leadSchema.index({ createdAt: -1 });

export default mongoose.models.Lead || mongoose.model('Lead', leadSchema);