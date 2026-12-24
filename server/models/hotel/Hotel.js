// LOCATION: server/models/hotel/Hotel.js - V4 HOTEL SYSTEM - DIRECT UPI PAYMENT - FULL CODE
// Paisa seedha hotel owner ke UPI account me jayega
// Payment gateway nahi lagega, isliye per-order charge nahi katega

const mongoose = require('mongoose');

function normPhone(value) {
  if (!value) return value;
  const digits = String(value).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function normUpiId(value) {
  return String(value || '').trim().toLowerCase();
}

const hotelSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  hotelName: { type: String, required: true, trim: true },
  ownerName: { type: String, required: true, trim: true },

  phone: {
    type: String,
    required: true,
    trim: true,
    set: normPhone,
    index: true
  },

  whatsapp: {
    type: String,
    default: '',
    set: normPhone
  },

  email: {
    type: String,
    default: '',
    lowercase: true,
    trim: true
  },

  mode: {
    type: String,
    enum: ['dhaba', 'restaurant', 'hotel'],
    default: 'dhaba',
    index: true
  },

  foodType: {
    type: String,
    enum: ['veg', 'nonveg', 'both'],
    default: 'both'
  },

  address: {
    line1: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' }
  },

  areaCode: {
    type: String,
    default: '',
    uppercase: true,
    trim: true,
    index: true
  },

  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },

  logo: { type: String, default: '' },
  banner: { type: String, default: '' },
  gallery: [{ type: String }],
  description: { type: String, default: '' },

  gstNo: {
    type: String,
    default: '',
    uppercase: true,
    trim: true
  },

  fssaiNo: { type: String, default: '', trim: true },
  gstPercent: { type: Number, default: 5 },

  openTime: { type: String, default: '08:00' },
  closeTime: { type: String, default: '23:00' },

  isOpen: { type: Boolean, default: true },
  isLive: { type: Boolean, default: false, index: true },
  isActive: { type: Boolean, default: true },

  features: {
    table: { type: Boolean, default: true },
    onlineOrder: { type: Boolean, default: true },
    delivery: { type: Boolean, default: false },
    tableBooking: { type: Boolean, default: false },
    rooms: { type: Boolean, default: false },
    banquet: { type: Boolean, default: false },
    stock: { type: Boolean, default: true },
    staff: { type: Boolean, default: true }
  },

  // Customer order settings
  orderSettings: {
    approvalRequired: {
      type: Boolean,
      default: true
    },

    paymentTiming: {
      type: String,
      enum: ['pay-first', 'pay-later', 'both'],
      default: 'both'
    },

    approvalTimeoutMin: {
      type: Number,
      default: 10,
      min: 2,
      max: 60
    }
  },

  // Direct UPI payment settings
  // Owner wahi UPI ID dalega jisse uska soundbox/dabba connected hai
  paymentSettings: {
    directUpiEnabled: {
      type: Boolean,
      default: false
    },

    upiId: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
      set: normUpiId,
      validate: {
        validator: function (value) {
          if (!value) return true;
          return /^[a-z0-9._-]{2,}@[a-z][a-z0-9._-]{1,}$/i.test(value);
        },
        message: 'Sahi UPI ID likhein, example: hotelname@okhdfcbank'
      }
    },

    // UPI app me customer ko dikhne wala naam
    upiName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 50
    },

    // Owner ke paas soundbox hai ya nahi
    soundboxAvailable: {
      type: Boolean,
      default: false
    },

    // QR kitni der valid rahega
    qrExpiryMin: {
      type: Number,
      default: 10,
      min: 3,
      max: 30
    },

    // Customer payment ke baad UTR/reference dal sakta hai ya nahi
    utrRequired: {
      type: Boolean,
      default: false
    }
  },

  deliveryCharge: { type: Number, default: 0 },
  minOrder: { type: Number, default: 0 },

  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },

  // Website owner ki income subscription se hogi
  plan: {
    type: String,
    enum: ['free', 'basic', 'pro'],
    default: 'free'
  },

  planExpiry: { type: Date, default: null }
}, { timestamps: true });

hotelSchema.index({ location: '2dsphere' });

hotelSchema.pre('save', function () {
  if (!this.features) this.features = {};
  if (!this.orderSettings) this.orderSettings = {};
  if (!this.paymentSettings) this.paymentSettings = {};

  if (this.mode === 'hotel') {
    this.features.rooms = true;
    this.features.banquet = true;
    this.features.tableBooking = true;
  }

  if (this.mode === 'restaurant') {
    this.features.tableBooking = true;
  }

  this.features.table = true;

  // UPI ID nahi hai to Direct UPI apne aap band rahega
  if (!this.paymentSettings.upiId) {
    this.paymentSettings.directUpiEnabled = false;
  }

  // UPI par dikhne wala naam khali hai to hotel ka naam use hoga
  if (!this.paymentSettings.upiName) {
    this.paymentSettings.upiName = this.hotelName;
  }
});

module.exports =
  mongoose.models.Hotel ||
  mongoose.model('Hotel', hotelSchema);