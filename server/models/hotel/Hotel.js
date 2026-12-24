// LOCATION: server/models/hotel/Hotel.js - V3 HOTEL SYSTEM - DHABA / RESTAURANT / HOTEL - FULL CODE
// Owner decide karega: order approval chahiye ya nahi
// Owner decide karega: payment pehle, baad me, ya customer ki choice

const mongoose = require('mongoose');

function normPhone(value) {
  if (!value) return value;
  const digits = String(value).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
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
    // true: Owner Accept karega tabhi order aage badhega
    // false: Order seedha kitchen me jayega
    approvalRequired: {
      type: Boolean,
      default: true
    },

    // pay-first: KOT se pehle full payment
    // pay-later: Khana khane ke baad payment
    // both: Customer khud select karega
    paymentTiming: {
      type: String,
      enum: ['pay-first', 'pay-later', 'both'],
      default: 'both'
    },

    // Customer order kitni der me auto-cancel hoga
    // Agar owner ne Accept/Reject nahi kiya
    approvalTimeoutMin: {
      type: Number,
      default: 10,
      min: 2,
      max: 60
    }
  },

  deliveryCharge: { type: Number, default: 0 },
  minOrder: { type: Number, default: 0 },

  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },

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

  if (this.mode === 'hotel') {
    this.features.rooms = true;
    this.features.banquet = true;
    this.features.tableBooking = true;
  }

  if (this.mode === 'restaurant') {
    this.features.tableBooking = true;
  }

  this.features.table = true;
});

module.exports =
  mongoose.models.Hotel ||
  mongoose.model('Hotel', hotelSchema);