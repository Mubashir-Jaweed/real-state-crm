import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema({
  teamName: { type: String, required: true, unique: true },
  teamType: { type: String }, // e.g., Sales, Support
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  subOrdinateTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Team || mongoose.model('Team', teamSchema);