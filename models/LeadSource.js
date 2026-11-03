import mongoose from 'mongoose';

const leadSourceSchema = new mongoose.Schema({
  sourceName: { type: String, required: true, unique: true },
  description: { type: String },
  address: { type: String },
  country: { type: String },
  state: { type: String },
  city: { type: String },
  eventDate: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.LeadSource || mongoose.model('LeadSource', leadSourceSchema);