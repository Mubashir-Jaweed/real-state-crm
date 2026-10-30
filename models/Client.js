import mongoose from 'mongoose';
const schema = new mongoose.Schema({ clientNo: String, name: String, phone: String, email: String, cnic: String, city: String }, { timestamps: true });
export default mongoose.models.Client || mongoose.model('Client', schema);
