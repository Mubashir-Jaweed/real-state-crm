import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  siteName: { type: String, required: true },
  address1: { type: String },
  address2: { type: String },
  phone: { type: String },
  email: { type: String },
  website: { type: String },
  dateFormat: { type: String, default: 'MM-DD-YYYY' },
  timeFormat: { type: String, default: 'hh:mm A' },
  maxUploadSize: { type: String, default: '1MB' },
  allowedFileExtensions: { type: String, default: 'jpg,jpeg,png,pdf,txt' },
  siteLogo: { type: String },
  pdfLogo: { type: String },
  companyWatermark: { type: String },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.Setting || mongoose.model('Setting', settingSchema);