import mongoose from 'mongoose';

const areaSchema = new mongoose.Schema({
  state: { type: String, required: true },
  city: { type: String, required: true },
  town: { type: mongoose.Schema.Types.ObjectId, ref: 'Town', required: true },
  unionCouncil: { type: String },
  areaName: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Area || mongoose.model('Area', areaSchema);