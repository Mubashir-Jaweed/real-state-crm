import mongoose from 'mongoose';

const emailTemplateSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  body: { type: String, required: true }, // Will contain rich text HTML with tags like {CLIENT_NAME}
  attachment: { type: String },
  sendEmailOnLeadCreate: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.EmailTemplate || mongoose.model('EmailTemplate', emailTemplateSchema);