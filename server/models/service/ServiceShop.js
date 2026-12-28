// LOCATION: server/models/service/ServiceShop.js - V3 - NEXT WALI GALTI THEEK - FULL CODE
// V3: Booking number wale hisaab me next() bulaya ja raha tha.
// Naye Mongoose me next milta hi nahi, isliye booking par
// "next is not a function" 500 aa raha tha. Ab next hata diya hai.
const mongoose = require('mongoose');

// ---------- Rate list ka ek kaam ----------
const rateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 }
}, { _id: true });

// ---------- Service dukaan / karigar ----------
const serviceShopSchema = new mongoose.Schema({
  // Malik kaun hai
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

  // Map file se aayega: plumber, salon, general-mistri...
  type: { type: String, required: true, trim: true, index: true },
  category: { type: String, trim: true, index: true },
  worker: { type: Boolean, default: false },

  // Dukaan / bande ki jankari
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, index: true },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  about: { type: String, trim: true, default: '' },
  photo: { type: String, default: '' },

  // Rate aur halat
  rate: { type: Number, default: 0, min: 0 },
  rates: { type: [rateSchema], default: [] },
  open: { type: Boolean, default: true },

  // Bharosa wali cheezein
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalReview: { type: Number, default: 0 },
  totalKaam: { type: Number, default: 0 },

  // Jagah, paas wale ko dikhane ke liye
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] } // [longitude, latitude]
  },

  // Admin approve wala system
  // pending = account bana, admin ka wait
  // active  = admin ne approve kiya, customer ko dikhega
  // band    = admin ne band kiya
  // block   = galat kaam par block
  status: {
    type: String,
    enum: ['pending', 'active', 'band', 'block'],
    default: 'pending',
    index: true
  },
  approvedAt: { type: Date },
  approvedBy: { type: String, trim: true, default: '' },
  rejectWajah: { type: String, trim: true, default: '' }
}, { timestamps: true });

serviceShopSchema.index({ location: '2dsphere' });
serviceShopSchema.index({ type: 1, area: 1, open: 1 });
serviceShopSchema.index({ status: 1, createdAt: -1 });

// ---------- Customer ki booking ----------
const serviceBookingSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceShop',
    required: true,
    index: true
  },
  type: { type: String, trim: true, index: true },
  category: { type: String, trim: true },

  bookingNo: { type: String, unique: true, index: true },

  customer: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, index: true },

  // Map ke fields yahan aayenge: problem, address, vehicleNo, date...
  // Har service ke fields alag hain, isliye khula rakha hai
  details: { type: mongoose.Schema.Types.Mixed, default: {} },

  chunaKaam: { type: String, trim: true, default: '' },
  amount: { type: Number, default: 0, min: 0 },
  paidAmount: { type: Number, default: 0, min: 0 },

  status: {
    type: String,
    enum: ['new', 'accept', 'chalu', 'done', 'cancel'],
    default: 'new',
    index: true
  },
  cancelWajah: { type: String, trim: true, default: '' },

  acceptAt: { type: Date },
  doneAt: { type: Date }
}, { timestamps: true });

serviceBookingSchema.index({ shopId: 1, status: 1, createdAt: -1 });

// Booking number apne aap bane: SRV + samay + 4 ank
// V3 FIX: next() wala purana tareeka hata diya, naye Mongoose me chalta nahi
serviceBookingSchema.pre('validate', function () {
  if (!this.bookingNo) {
    this.bookingNo = 'SRV' + Date.now().toString(36).toUpperCase() +
      Math.floor(1000 + Math.random() * 9000);
  }
});

const ServiceShop =
  mongoose.models.ServiceShop ||
  mongoose.model('ServiceShop', serviceShopSchema);

const ServiceBooking =
  mongoose.models.ServiceBooking ||
  mongoose.model('ServiceBooking', serviceBookingSchema);

module.exports = { ServiceShop, ServiceBooking };