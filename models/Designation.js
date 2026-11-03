import mongoose from 'mongoose';

const designationSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // e.g., Manager, Staff
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Designation || mongoose.model('Designation', designationSchema);