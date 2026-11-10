import mongoose from 'mongoose';

const KPISchema = new mongoose.Schema({
  team: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true },
  year: { type: Number, required: true, default: 2026 },
  primaryUnitTarget: { type: Number, default: 0 },
  salesTarget: { type: Number, default: 0 },
  callsTarget: { type: Number, default: 0 },
  meetingsTarget: { type: Number, default: 0 },
  emailsTarget: { type: Number, default: 0 },
  leadsTarget: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.models.KPI || mongoose.model('KPI', KPISchema);