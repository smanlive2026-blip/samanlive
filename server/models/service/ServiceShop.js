// LOCATION: server/models/service/ServiceShop.js - V6 HYBRID LINK - FULL CODE
// V6: shopId aur hybridType joda - dono wali dukaan ke liye
// V3: Booking number me next() wali galti theek ki thi.
// V4: Phase 1 ke 15 system ki jagah jodi hai - logo, banner, malik photo,
// gallery, location, range, area list, timing, chhutti, experience,
// bhasha, verification, GST, WhatsApp, UPI.
// V5: Advance ki setting aur booking par advance ka hisaab.
// Purani dukaan band nahi hogi, naye khane khaali rahenge.
const mongoose = require('mongoose');

// ---------- Rate list ka ek kaam ----------
const rateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  time: { type: String, trim: true, default: '' },
  photo: { type: String, default: '' }
}, { _id: true });

// ---------- Ek din ka timing ----------
const dinTimingSchema = new mongoose.Schema({
  band: { type: Boolean, default: false },
  open: { type: String, trim: true, default: '09:00' },
  close: { type: String, trim: true, default: '21:00' }
}, { _id: false });

// ---------- Gallery ki ek photo ----------
const gallerySchema = new mongoose.Schema({
  url: { type: String, required: true },
  caption: { type: String, trim: true, default: '' },
  kaam: { type: String, trim: true, default: '' }
}, { _id: true, timestamps: true });

// ---------- Service dukaan / karigar ----------
const serviceShopSchema = new mongoose.Schema({
  // Malik kaun hai
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

  // ===== V6 HYBRID - DONO WALI DUKAAN =====
  // shopId = product wali dukaan se taar, khali matlab sirf service wala
  // hybridType = mobile, bakery, paint-shop jaisa naam
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', default: null, index: true },
  hybridType: { type: String, trim: true, default: '' },
  // ===== V6 END =====

  // Map file se aayega: plumber, salon, general-mistri...
  type: { type: String, required: true, trim: true, index: true },
  category: { type: String, trim: true, index: true },
  worker: { type: Boolean, default: false },

  // Dukaan / bande ki jankari
  name: { type: String, required: true, trim: true },
  ownerName: { type: String, trim: true, default: '' },
  phone: { type: String, required: true, trim: true, index: true },
  whatsapp: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '', index: true },
  address: { type: String, trim: true, default: '' },
  about: { type: String, trim: true, default: '' },

  // ===== PHASE 1: PHOTO =====
  photo: { type: String, default: '' },
  logo: { type: String, default: '' },
  banner: { type: String, default: '' },
  ownerPhoto: { type: String, default: '' },
  gallery: { type: [gallerySchema], default: [] },

  // ===== PHASE 1: PEHCHAN =====
  experienceSaal: { type: Number, default: 0, min: 0 },
  bhasha: { type: [String], default: [] },
  gstNumber: { type: String, trim: true, default: '' },
  upiId: { type: String, trim: true, default: '' },
  upiName: { type: String, trim: true, default: '' },

  // ===== ADVANCE KI SETTING =====
  advanceType: {
    type: String,
    enum: ['nahi', 'fix', 'percent'],
    default: 'nahi'
  },
  advanceValue: { type: Number, default: 0, min: 0 },

  // Kagaz wala bharosa, admin dekhega
  verification: {
    docType: { type: String, trim: true, default: '' },
    docPhoto: { type: String, default: '' },
    docNumber: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['nahi', 'pending', 'active', 'reject'],
      default: 'nahi'
    },
    wajah: { type: String, trim: true, default: '' },
    checkedAt: { type: Date }
  },

  // Rate aur halat
  rate: { type: Number, default: 0, min: 0 },
  rateNote: { type: String, trim: true, default: '' },
  rates: { type: [rateSchema], default: [] },
  open: { type: Boolean, default: true },
  openNote: { type: String, trim: true, default: '' },

  // ===== PHASE 1: TIMING AUR CHHUTTI =====
  timing: {
    mon: { type: dinTimingSchema, default: () => ({}) },
    tue: { type: dinTimingSchema, default: () => ({}) },
    wed: { type: dinTimingSchema, default: () => ({}) },
    thu: { type: dinTimingSchema, default: () => ({}) },
    fri: { type: dinTimingSchema, default: () => ({}) },
    sat: { type: dinTimingSchema, default: () => ({}) },
    sun: { type: dinTimingSchema, default: () => ({ band: true }) }
  },
  chhuttiTareekh: { type: [String], default: [] },

  // Bharosa wali cheezein
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalReview: { type: Number, default: 0 },
  totalKaam: { type: Number, default: 0 },
  jawabSamayMin: { type: Number, default: 0 },

  // ===== PHASE 1: JAGAH AUR RANGE =====
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }
  },
  locationNaam: { type: String, trim: true, default: '' },
  rangeKm: { type: Number, default: 5, min: 1, max: 100 },
  areas: { type: [String], default: [] },
  pincodes: { type: [String], default: [] },
  gharAataHai: { type: Boolean, default: true },
  dukaanParAanaPadega: { type: Boolean, default: false },
  visitCharge: { type: Number, default: 0, min: 0 },

  // Admin approve wala system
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
serviceShopSchema.index({ city: 1, type: 1, status: 1 });

// Abhi khula hai ya nahi, timing aur chhutti dekh ke
serviceShopSchema.methods.abhiKhulaHai = function (kab) {
  if (!this.open) return false;
  const ab = kab ? new Date(kab) : new Date();
  const tareekh = ab.toISOString().slice(0, 10);
  if ((this.chhuttiTareekh || []).includes(tareekh)) return false;
  const din = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][ab.getDay()];
  const t = this.timing && this.timing[din];
  if (!t || t.band) return false;
  const ghanta = String(ab.getHours()).padStart(2, '0') + ':' +
    String(ab.getMinutes()).padStart(2, '0');
  return ghanta >= (t.open || '09:00') && ghanta <= (t.close || '21:00');
};

// Customer se kitni door hai, km me
serviceShopSchema.methods.dooriKm = function (lng, lat) {
  const c = this.location && this.location.coordinates;
  if (!c || (!c[0] && !c[1]) || !lng || !lat) return null;
  const R = 6371;
  const dLat = (lat - c[1]) * Math.PI / 180;
  const dLng = (lng - c[0]) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(c[1] * Math.PI / 180) * Math.cos(lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
};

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

  details: { type: mongoose.Schema.Types.Mixed, default: {} },

  chunaKaam: { type: String, trim: true, default: '' },
  amount: { type: Number, default: 0, min: 0 },
  paidAmount: { type: Number, default: 0, min: 0 },

  // ===== ADVANCE AUR PAISA =====
  advanceAmount: { type: Number, default: 0, min: 0 },
  paisaDiyaBola: { type: Boolean, default: false },
  paisaKisKa: { type: String, enum: ['', 'advance', 'baki'], default: '' },
  paisaClaimAmount: { type: Number, default: 0, min: 0 },
  paisaUtr: { type: String, trim: true, default: '' },
  paisaDiyaAt: { type: Date },
  paisaPakkaAt: { type: Date },

  status: {
    type: String,
    enum: ['new', 'accept', 'chalu', 'done', 'cancel'],
    default: 'new',
    index: true
  },
  cancelWajah: { type: String, trim: true, default: '' },
  cancelAt: { type: Date },

  acceptAt: { type: Date },
  doneAt: { type: Date }
}, { timestamps: true });

serviceBookingSchema.index({ shopId: 1, status: 1, createdAt: -1 });

// Booking number apne aap bane: SRV + samay + 4 ank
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