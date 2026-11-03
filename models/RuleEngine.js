import mongoose from 'mongoose';

const ruleEngineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  ruleType: { type: String, required: true },
  minValue: { type: Number },
  maxValue: { type: Number },
  validityDays: { type: Number },
  gracePeriod: { type: String },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.RuleEngine || mongoose.model('RuleEngine', ruleEngineSchema);