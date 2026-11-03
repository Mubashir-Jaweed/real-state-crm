import mongoose from 'mongoose';

const inventoryCategorySchema = new mongoose.Schema({
  categoryName: { type: String, required: true, unique: true },
  description: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.InventoryCategory || mongoose.model('InventoryCategory', inventoryCategorySchema);