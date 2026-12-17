import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  subType: { type: String }, 
  meetingLocation: { type: String },
  dateTime: { type: Date, required: true },
  taskPriority: { type: String, enum: ['High', 'Moderate', 'Low'] },
  taskStatus: { type: String, enum: ['In Progress', 'Completed'], default: 'In Progress' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  taskDescription: { type: String },
  attachment: { type: String }, // URL if any file uploaded
  nextTask: { type: String }, // Follow-up details
  nextTaskDateTime: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

taskSchema.index({ lead: 1 });
taskSchema.index({ client: 1 });
taskSchema.index({ assignedTo: 1, taskStatus: 1, dateTime: 1 });
taskSchema.index({ taskStatus: 1, dateTime: 1 });

export default mongoose.models.Task || mongoose.model('Task', taskSchema);