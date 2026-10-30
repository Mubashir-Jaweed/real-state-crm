import mongoose from 'mongoose';
const schema = new mongoose.Schema({ unitCode: String, projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' }, type: String, size: String, price: Number, status: String }, { timestamps: true });
export default mongoose.models.Inventory || mongoose.model('Inventory', schema);
