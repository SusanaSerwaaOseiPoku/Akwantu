import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 70,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    passwordHash: {
      type: String,
      required: function () {
        return this.authProvider !== 'google';
      },
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
      trim: true,
    },
    authProvider: {
      type: String,
      enum: ['email', 'phone', 'google'],
      default: 'email',
    },
    role: {
      type: String,
      enum: ['traveller', 'admin'],
      default: 'traveller',
    },
    tripDates: {
      arrival: { type: String, default: '' },
      departure: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
