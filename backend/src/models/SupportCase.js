import mongoose from 'mongoose';

const supportCaseSchema = new mongoose.Schema(
  {
    caseNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    topic: {
      type: String,
      required: true,
      enum: [
        'Payment or receipt',
        'Booking change',
        'Cancellation / refund',
        'Accommodation issue',
        'Delayed / missing driver',
        'Other',
      ],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['open', 'in_review', 'resolved'],
      default: 'open',
    },
  },
  { timestamps: true }
);

export const SupportCase = mongoose.model('SupportCase', supportCaseSchema);
