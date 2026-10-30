import mongoose from 'mongoose';
const schema = new mongoose.Schema({ type: String, recipient: String, content: String, status: String }, { timestamps: true });
export default mongoose.models.Communication || mongoose.model('Communication', schema);
