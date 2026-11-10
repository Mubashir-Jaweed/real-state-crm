import mongoose from 'mongoose';

const TownSchema = new mongoose.Schema({
  state: { type: String, default: 'Sindh' },
  city: { type: String, default: 'Karachi' },
  townName: { type: String, required: true },
  unionCouncil: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.models.Town || mongoose.model('Town', TownSchema);