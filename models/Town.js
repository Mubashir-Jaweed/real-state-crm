import mongoose from 'mongoose';

const townSchema = new mongoose.Schema({
  state: { type: String, required: true },
  city: { type: String, required: true },
  townName: { type: String, required: true, unique: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Town || mongoose.model('Town', townSchema);