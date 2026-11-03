import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  block: { type: mongoose.Schema.Types.ObjectId, ref: 'Block' },
  inventoryType: { type: String }, // e.g., Apartment, Shop, Plot
  unitNo: { type: String, required: true },
  floorNo: { type: String },
  size: { type: Number },
  sizeUnit: { type: String, default: 'Square Feet' }, // Sq.Ft, Sq.Yd
  beds: { type: Number },
  baths: { type: Number },
  salePrice: { type: Number, required: true },
  inventoryImage: { type: String }, // Image URL
  status: { type: String, enum: ['Available', 'Booked', 'Sold'], default: 'Available' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Inventory || mongoose.model('Inventory', inventorySchema);