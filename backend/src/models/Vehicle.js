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
      enum: ['Private car', 'Sedan', 'Van', 'Minibus', '4x4', 'Party bus'],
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
