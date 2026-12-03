import mongoose from 'mongoose';

const modificationRequestSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    requestedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['pending', 'approved', 'declined'],
      default: 'pending',
    },
  },
  { _id: true }
);

const bookingSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    kind: {
      type: String,
      enum: ['stay', 'transport'],
      required: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    listingSnapshot: {
      name: { type: String, required: true },
      providerName: { type: String, required: true },
      area: { type: String, default: '' },
      unitPrice: { type: Number, required: true },
      imageUrl: { type: String, default: '' },
      model: { type: String, default: '' },
      colour: { type: String, default: '' },
      registration: { type: String, default: '' },
    },
    searchDetails: {
      location: { type: String, default: '' },
      checkin: { type: String, default: '' },
      checkout: { type: String, default: '' },
      guests: { type: Number },
      nights: { type: Number },
      pickup: { type: String, default: '' },
      destination: { type: String, default: '' },
      date: { type: String, default: '' },
      time: { type: String, default: '' },
      end: { type: String, default: '' },
      days: { type: Number },
      passengers: { type: Number },
      service: { type: String, default: '' },
    },
    serviceDate: {
      type: String,
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'GHS',
    },
    paymentMethod: {
      type: String,
      enum: ['MoMo', 'Card'],
      required: true,
    },
    paid: {
      type: Boolean,
      default: false,
    },
    policySnapshot: {
      type: String,
      required: true,
    },

    policyAcceptedAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: [
        'Confirmed',
        'Provider confirmation pending',
        'Cancellation requested',
        'Refund pending',
        'Refunded',
        'Cancelled',
      ],
      default: 'Provider confirmation pending',
    },
    driverAssignment: {
      assigned: { type: Boolean, default: false },
      driverName: { type: String, default: '' },
      vehicleModel: { type: String, default: '' },
      vehicleColour: { type: String, default: '' },
      registration: { type: String, default: '' },
    },
    modificationRequests: {
      type: [modificationRequestSchema],
      default: [],
    },
    cancellationApproved: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const Booking = mongoose.model('Booking', bookingSchema);
