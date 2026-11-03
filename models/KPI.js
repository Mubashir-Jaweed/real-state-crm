import mongoose from 'mongoose';

const kpiSchema = new mongoose.Schema({
  team: { type: String }, // Team/Department name
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true }, // e.g., 'October'
  year: { type: Number, required: true }, // e.g., 2026
  primaryUnitTarget: { type: Number, default: 0 },
  salesTarget: { type: Number, default: 0 },
  callsTarget: { type: Number, default: 0 },
  meetingsTarget: { type: Number, default: 0 },
  emailsTarget: { type: Number, default: 0 },
  leadsTarget: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.KPI || mongoose.model('KPI', kpiSchema);