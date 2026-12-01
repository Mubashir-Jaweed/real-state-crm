import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  companyName: {
    type: String,
    default: 'Al-Ghafoor Group'
  },
  currency: {
    type: String,
    default: 'PKR'
  },
  supportEmail: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  }
}, { timestamps: true });

export default mongoose.models.Setting || mongoose.model('Setting', settingSchema);