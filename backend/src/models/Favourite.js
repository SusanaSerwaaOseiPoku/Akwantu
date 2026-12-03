import mongoose from 'mongoose';

const favouriteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    kind: {
      type: String,
      enum: ['event', 'stay', 'transport'],
      required: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  },
  { timestamps: true }
);

favouriteSchema.index({ user: 1, kind: 1, itemId: 1 }, { unique: true });

export const Favourite = mongoose.model('Favourite', favouriteSchema);
