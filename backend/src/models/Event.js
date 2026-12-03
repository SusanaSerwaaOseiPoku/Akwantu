import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      maxlength: 140,
    },
    area: {
      type: String,
      required: [true, 'Event venue or area is required'],
      trim: true,
      maxlength: 140,
    },
    date: {
      type: String,
      required: [true, 'Event date (YYYY-MM-DD) is required'],
      trim: true,
    },
    time: {
      type: String,
      required: [true, 'Event time (HH:mm) is required'],
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Music & culture',
        'Conference',
        'Live music',
        'Festivals & culture',
        'Nightlife',
        'Food & lifestyle',
        'Tourism',
        'Sports & recreation',
        'Other',
      ],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    ticketUrl: {
      type: String,
      default: '',
      trim: true,
    },
    source: {
      type: String,
      enum: ['manual', 'api', 'demo'],
      default: 'manual',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

eventSchema.index({ category: 1, date: 1 });

export const Event = mongoose.model('Event', eventSchema);
