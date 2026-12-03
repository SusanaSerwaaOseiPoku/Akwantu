import mongoose from 'mongoose';

const itineraryItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Activity title is required'],
      trim: true,
      maxlength: 140,
    },
    date: {
      type: String,
      required: [true, 'Activity date (YYYY-MM-DD) is required'],
      trim: true,
    },
    time: {
      type: String,
      required: [true, 'Activity time (HH:mm) is required'],
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['draft', 'saved'],
      default: 'saved',
    },
  },
  { timestamps: true }
);

itineraryItemSchema.index({ user: 1, date: 1, time: 1 });

export const ItineraryItem = mongoose.model('ItineraryItem', itineraryItemSchema);
