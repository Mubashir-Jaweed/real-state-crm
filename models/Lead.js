import mongoose from 'mongoose';
const schema = new mongoose.Schema({ leadNo: String, name: String, phone: String, project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' }, source: String, stage: String, priority: String }, { timestamps: true });
export default mongoose.models.Lead || mongoose.model('Lead', schema);
