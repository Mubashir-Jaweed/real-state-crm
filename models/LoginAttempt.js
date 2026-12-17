import mongoose from 'mongoose';

const loginAttemptSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    // MongoDB removes the document automatically once this time has passed
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

loginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.LoginAttempt || mongoose.model('LoginAttempt', loginAttemptSchema);
