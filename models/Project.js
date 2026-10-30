import mongoose from 'mongoose';
const schema = new mongoose.Schema({ name: String, location: String, status: String }, { timestamps: true });
export default mongoose.models.Project || mongoose.model('Project', schema);
