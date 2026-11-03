import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  assignTeam: { type: String }, // Team schema baad mein link karenge
  address: { type: String },
  revenuePercentage: { type: Number },
  facingType: { type: String },
  country: { type: String, default: 'Pakistan' },
  state: { type: String, default: 'Sindh' },
  city: { type: String, default: 'Karachi' },
  buildingHeight: { type: String },
  landArea: { type: String },
  launchDate: { type: Date },
  handOverDate: { type: Date },
  description: { type: String },
  estimatedCost: { type: Number },
  projectLogo: { type: String }, // S3/Cloudinary URL
  status: { type: String, enum: ['Active', 'Completed', 'On Hold'], default: 'Active' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Project || mongoose.model('Project', projectSchema);