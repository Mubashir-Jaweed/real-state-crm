import mongoose from 'mongoose';
const schema = new mongoose.Schema({ name: String, email: { type: String, unique: true }, password: String, role: { type: String, default: 'Staff' } }, { timestamps: true });
export default mongoose.models.User || mongoose.model('User', schema);
