import mongoose from 'mongoose';
const schema = new mongoose.Schema({ title: String, assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, dueDate: Date, status: String, priority: String }, { timestamps: true });
export default mongoose.models.Task || mongoose.model('Task', schema);
