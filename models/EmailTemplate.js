import mongoose from 'mongoose';

const EmailTemplateSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  body: { type: String, required: true },
  replaceTags: { type: [String], default: ['{CLIENT_NAME}'] },
  attachmentUrl: { type: String, default: '' },
  sendOnLeadCreate: { type: Boolean, default: false },
  createdBy: { type: String, default: 'Admin' }
}, { timestamps: true });

export default mongoose.models.EmailTemplate || mongoose.model('EmailTemplate', EmailTemplateSchema);