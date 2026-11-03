import mongoose from 'mongoose';

const recordingSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  phoneExt: { type: String },
  duration: { type: String },
  type: { type: String, enum: ['INCOMING', 'OUTGOING'] },
  audioFile: { type: String }, // URL of the recording
}, { timestamps: true });

export default mongoose.models.Recording || mongoose.model('Recording', recordingSchema);