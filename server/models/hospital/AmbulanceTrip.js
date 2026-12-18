// LOCATION: server/models/hospital/AmbulanceTrip.js - SEHATLIVE - V3
// RULE: Ambulance Book nahi hoti, Ambulance Bulayi jati hai - Isliye yahan Order nahi, Trip hai
// RULE V3: Bulane wala 4 ho sakta hai - Customer / Hospital / Clinic / Doctor
// RULE V3: Trip ki haalat kadam-kadam chalegi - Bulaya, Accept, Raaste me, Patient liya, Pahunchaya, Complete
// RULE V3: Fare server gin ke likhega - Customer ke bheje hue paise par bharosa nahi

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const tripSchema = new mongoose.Schema({
  // ===== GAADI - Kaun si Ambulance gayi =====
  ambulanceId: { type: String, default: '', index: true },
  vehicleNo: { type: String, trim: true, default: '' },
  ambulanceType: { type: String, default: 'Normal' },
  driverName: { type: String, trim: true, default: '' },
  driverPhone: { type: String, trim: true, set: normPhone, default: '' },
  ownerPhone: { type: String, trim: true, set: normPhone, default: '' },

  // ===== BULAYA KISNE - Customer / Hospital / Clinic / Doctor =====
  sourceType: {
    type: String,
    enum: ['customer','hospital','clinic','doctor'],
    default: 'customer',
    index: true
  },
  sourceId: { type: String, default: '', index: true },
  sourceName: { type: String, trim: true, default: '' },
  partnerId: { type: String, default: '' }, // Judai wale Record ki ID, agar judi hui thi

  // ===== PATIENT - Kaun ja raha hai =====
  userId: { type: String, default: '', index: true },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  patientAge: { type: Number, default: 0 },
  patientGender: { type: String, trim: true, default: '' },
  condition: { type: String, trim: true, default: '' }, // Kya hua hai - Saans, Chot, Bukhaar

  // ===== KAHAN SE KAHAN =====
  from: { type: String, trim: true, default: '' },
  to: { type: String, trim: true, default: '' },
  fromLat: { type: Number, default: 0 },
  fromLng: { type: Number, default: 0 },
  toLat: { type: Number, default: 0 },
  toLng: { type: Number, default: 0 },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  distanceKm: { type: Number, default: 0 },

  // ===== FARE - Server ginega, hisaab alag-alag likha rahega =====
  baseFare: { type: Number, default: 0 },
  kmFare: { type: Number, default: 0 },
  extraFare: { type: Number, default: 0 },
  fare: { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['cash','upi','online'], default: 'cash' },
  paymentStatus: { type: String, enum: ['pending','paid'], default: 'pending' },

  // ===== HAALAT - Kadam-kadam =====
  status: {
    type: String,
    enum: ['pending','accepted','driver-on-way','patient-picked','reached','on-trip','completed','cancelled','rejected'],
    default: 'pending',
    index: true
    // pending        = Bulaya gaya, driver ka jawaab baaki
    // accepted       = Driver ne haan kaha, gaadi Busy ho gayi
    // driver-on-way  = Driver patient ki taraf nikla
    // patient-picked = Patient ko gaadi me liya
    // reached        = Hospital pahuncha diya
    // on-trip        = Purani haalat, purani Trip ke liye rakhi hai
    // completed      = Trip khatm, gaadi phir Available
    // cancelled      = Bulane wale ne roka
    // rejected       = Driver ne mana kiya
  },
  cancelReason: { type: String, trim: true, default: '' },

  date: { type: String, default: '' },
  time: { type: String, default: '' },
  notes: { type: String, trim: true, default: '' },

  // ===== SAMAY - Kab kya hua =====
  acceptedAt: { type: Date, default: null },
  pickedAt: { type: Date, default: null },
  reachedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },

  // ===== REVIEW - Trip ke baad customer dega =====
  rating: { type: Number, default: 0 },
  review: { type: String, trim: true, default: '' },
  reviewedAt: { type: Date, default: null }
}, { timestamps: true });

tripSchema.index({ patientPhone: 1, createdAt: -1 });
tripSchema.index({ sourceType: 1, sourceId: 1, status: 1 });
tripSchema.index({ ownerPhone: 1, status: 1 });

module.exports = mongoose.models.AmbulanceTrip || mongoose.model('AmbulanceTrip', tripSchema);