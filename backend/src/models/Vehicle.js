import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: 140,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Private car',
        'Sedan',
        'Van',
        'Minibus',
        '4x4',
        'Party bus',
        'Mini / Compact',
        'Economy',
        'Luxury',
        'SUV',
        'Mini Bus',
      ],
    },
    marketplaceCategory: {
      type: String,
      enum: ['Mini / Compact', 'Economy', 'Luxury', 'SUV', 'Van', 'Mini Bus', ''],
      default: '',
    },
    purposes: {
      type: [String],
      enum: ['Airport Transfers', 'Group Travel', 'City Rides', 'Intercity Travel'],
      default: [],
    },
    providerSlug: {
      type: String,
      default: '',
      trim: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TransportProvider',
      default: null,
    },
    area: {
      type: String,
      default: 'Accra',
      trim: true,
    },
    providerName: {
      type: String,
      required: [true, 'Provider name is required'],
      trim: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    pricingModel: {
      type: String,
      enum: ['per_trip', 'per_day', 'quote'],
      default: 'per_trip',
    },
    currency: {
      type: String,
      default: 'GHS',
    },
    model: {
      type: String,
      default: '',
      trim: true,
    },
    colour: {
      type: String,
      default: '',
      trim: true,
    },
    registration: {
      type: String,
      default: '',
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    passengerLabel: {
      type: String,
      default: '',
      trim: true,
    },
    luggageCapacity: {
      type: String,
      default: '',
      trim: true,
    },
    transmission: {
      type: String,
      default: 'Automatic',
      trim: true,
    },
    airConditioning: {
      type: Boolean,
      default: true,
    },
    chauffeurAvailable: {
      type: Boolean,
      default: true,
    },
    estimatedPrice: {
      type: String,
      default: '',
      trim: true,
    },
    serviceCoverage: {
      type: [String],
      default: ['Accra'],
    },
    isPlaceholder: {
      type: Boolean,
      default: false,
    },
    services: {
      type: [String],
      enum: ['Airport transfer', 'Point-to-point', 'Group / event', 'Multi-day'],
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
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

vehicleSchema.index({ category: 1, capacity: 1 });

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
