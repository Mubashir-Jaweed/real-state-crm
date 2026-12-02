import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Payment amount must be greater than zero']
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Bank Transfer', 'Cheque', 'Online Deposit'],
      default: 'Bank Transfer'
    },
    paymentType: {
      type: String,
      enum: ['Installment', 'Down Payment', 'Possession Fee', 'Maintenance Fee'],
      default: 'Installment'
    },
    referenceNumber: {
      type: String,
      default: '',
      trim: true
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Rejected', 'Cancelled'],
      default: 'Confirmed',
      index: true
    },
    remarks: {
      type: String,
      default: ''
    },
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

paymentSchema.index({ booking: 1, status: 1 });

export default mongoose.models.Payment || mongoose.model('Payment', paymentSchema);