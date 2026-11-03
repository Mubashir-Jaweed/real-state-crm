import mongoose from 'mongoose';

const bookingExtensionSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  registrationNo: { type: String },
  bookingDate: { type: Date },
  bookingValidDate: { type: Date },
  gracePeriodRequested: { type: Number }, // in days
  gracePeriodApproved: { type: Number },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.BookingExtension || mongoose.model('BookingExtension', bookingExtensionSchema);