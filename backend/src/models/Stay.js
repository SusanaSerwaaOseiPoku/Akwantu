import mongoose from 'mongoose';

const staySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Stay name is required'],
      trim: true,
      maxlength: 140,
    },
    area: {
      type: String,
      required: [true, 'Area is required'],
      trim: true,
      maxlength: 140,
    },
    type: {
      type: String,
      required: true,
      enum: ['Apartment', 'Hotel', 'Bed & breakfast', 'Guesthouse', 'Villa', 'Resort'],
    },
    bedrooms: {
      type: Number,
      required: true,
      min: 0,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    distanceKm: {
      type: Number,
      default: 0,
      min: 0,
    },
    pricePerNight: {
      type: Number,
      required: [true, 'Nightly price is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'GHS',
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    features: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    providerName: {
      type: String,
      required: [true, 'Provider name is required'],
      trim: true,
    },
    isVerifiedPartner: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    available: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

staySchema.index({ area: 1, pricePerNight: 1, distanceKm: 1 });

export const Stay = mongoose.model('Stay', staySchema);
