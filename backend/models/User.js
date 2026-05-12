const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    title: {
      type: String,
      default: 'Analyst',
      trim: true,
    },
    organization: {
      type: String,
      default: '',
      trim: true,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 500,
    },
    avatar: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    // News preferences
    preferences: {
      categories: {
        type: [String],
        default: ['Technology', 'AI & Robotics', 'Finance & Markets'],
      },
      emailAlerts: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      breakingNewsAlerts: { type: Boolean, default: true },
      aiInsightsDigest: { type: Boolean, default: true },
      collaboratorActivity: { type: Boolean, default: false },
      industryAlerts: { type: Boolean, default: true },
    },
    // Subscription
    subscriptionType: {
      type: String,
      enum: ['free', 'premium', 'enterprise'],
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
      enum: ['active', 'cancelled', 'expired', 'trialing'],
      default: 'active',
    },
    subscriptionExpiryDate: {
      type: Date,
      default: null,
    },
    pendingPaymentSessionId: {
      type: String,
      default: null,
    },
    stripeCustomerId: {
      type: String,
      default: null,
    },
    paymentHistory: [
      {
        amount: Number,
        currency: { type: String, default: 'USD' },
        gateway: String,
        plan: String,
        status: { type: String, enum: ['success', 'failed', 'pending'] },
        date: { type: Date, default: Date.now },
        transactionId: String,
      },
    ],
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
