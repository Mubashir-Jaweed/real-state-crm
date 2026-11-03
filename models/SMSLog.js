import mongoose from 'mongoose';

const smsLogSchema = new mongoose.Schema({
  contentType: { type: String },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  messageBody: { type: String },
  sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.SMSLog || mongoose.model('SMSLog', smsLogSchema);