import mongoose from 'mongoose';

const userLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ipAddress: { type: String },
  source: { type: String },
  country: { type: String },
  countryCode: { type: String },
  region: { type: String },
  city: { type: String },
  zipCode: { type: String },
  loginTime: { type: Date, default: Date.now }
});

export default mongoose.models.UserLog || mongoose.model('UserLog', userLogSchema);