import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  phone: { type: String },
  phoneExt: { type: String },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' }, // Link to Role model
  designation: { type: String }, // e.g., Manager, Sales Executive
  team: { type: String }, // Team assignment
  status: { type: String, enum: ['Active', 'Disabled'], default: 'Active' },
  tokenVersion: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);