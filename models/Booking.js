import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, unique: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  inventory: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory', required: true },
  bookingDate: { type: Date, required: true },
  unitRate: { type: Number },
  actualPrice: { type: Number, required: true },
  categoryDiscount: { type: Number, default: 0 },
  extraDiscount: { type: Number, default: 0 },
  netSaleAmount: { type: Number }, // actualPrice - total discounts
  paymentPlan: { type: String }, // Later we can link it to a PaymentTerm model
  dealer: { type: String }, // Dealer remarks/name
  status: { type: String, enum: ['Pending Approval', 'Approved', 'Cancelled'], default: 'Pending Approval' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Booking || mongoose.model('Booking', bookingSchema);