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
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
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

userSchema.pre('validate', function () {
  if (!this.email) this.email = undefined;
  if (!this.phone) this.phone = undefined;
  if (!this.email && !this.phone) {
    this.invalidate('email', 'An email address or phone number is required.');
  }
});

export const User = mongoose.model('User', userSchema);
