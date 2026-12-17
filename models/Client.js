import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  mobileNo: { type: String, required: true },
  email: { type: String },
  country: { type: String, default: 'Pakistan' },
  state: { type: String },
  city: { type: String },
  clientType: { type: String }, // e.g., Walk-in, Corporate
  cmc: { type: String }, // CNIC or ID Number
  dateOfBirth: { type: Date },
  occupation: { type: String },
  address: { type: String },
  zipcode: { type: String },
  clientRating: { type: String }, // Hot, Warm, Cold
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  access: { type: String, enum: ['Private', 'Public'], default: 'Public' },
  assignTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

clientSchema.index({ mobileNo: 1 });
clientSchema.index({ assignTo: 1, createdAt: -1 });
clientSchema.index({ createdAt: -1 });
clientSchema.index({ name: 1 });

export default mongoose.models.Client || mongoose.model('Client', clientSchema);