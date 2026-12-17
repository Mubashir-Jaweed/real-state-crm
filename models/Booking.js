import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: true
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    inventory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inventory',
      required: true
    },
    bookingDate: {
      type: Date,
      default: Date.now
    },
    actualPrice: {
      type: Number,
      required: true
    },
    netSaleAmount: {
      type: Number,
      required: true
    },
    downPayment: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['Pending Approval', 'Approved', 'Cancelled'],
      default: 'Pending Approval'
    },
    remarks: {
      type: String,
      default: ''
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

bookingSchema.index({ client: 1 });
bookingSchema.index({ inventory: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Booking || mongoose.model('Booking', bookingSchema);