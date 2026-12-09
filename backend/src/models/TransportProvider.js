import mongoose from 'mongoose';

const transportProviderSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Provider name is required'],
      trim: true,
      maxlength: 140,
    },
    logo: {
      type: String,
      default: '',
      trim: true,
    },
    coverImage: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Provider description is required'],
      trim: true,
    },
    contactNumber: {
      type: String,
      default: '',
      trim: true,
    },
    whatsappNumber: {
      type: String,
      default: '',
      trim: true,
    },
    website: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      type: String,
      default: 'Accra, Ghana',
      trim: true,
    },
    serviceAreas: {
      type: [String],
      default: ['Accra'],
    },
    categories: {
      type: [String],
      default: [],
    },
    services: {
      type: [String],
      default: [],
    },
    airportPickup: {
      type: Boolean,
      default: true,
    },
    priceHint: {
      type: String,
      default: '',
      trim: true,
    },
    isPlaceholder: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

transportProviderSchema.index({ isActive: 1, location: 1 });

export const TransportProvider = mongoose.model(
  'TransportProvider',
  transportProviderSchema
);
