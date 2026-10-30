import mongoose from 'mongoose';
const schema = new mongoose.Schema({ bookingId: String, clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' }, unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' }, netSale: Number, status: String }, { timestamps: true });
export default mongoose.models.Booking || mongoose.model('Booking', schema);
