import mongoose from 'mongoose';

const systemOptionSchema = new mongoose.Schema({
  category: { type: String, required: true }, // e.g., 'Priority', 'LeadStatus', 'Beds'
  title: { type: String, required: true }, // e.g., 'Very Hot', 'Interested'
  value: { type: String }, // e.g., 'very_hot'
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.SystemOption || mongoose.model('SystemOption', systemOptionSchema);