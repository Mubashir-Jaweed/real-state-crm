import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // e.g., Admin, Manager, Staff
  permissions: {
    // Har module ke liye specific permissions store karenge
    type: Map,
    of: {
      canAll: { type: Boolean, default: false },
      canCreate: { type: Boolean, default: false },
      canEdit: { type: Boolean, default: false },
      canDelete: { type: Boolean, default: false },
      canShow: { type: Boolean, default: false },
      canExport: { type: Boolean, default: false }
    }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Role || mongoose.model('Role', roleSchema);