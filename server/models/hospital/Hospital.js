// LOCATION: server/models/hospital/Hospital.js - SEHATLIVE - V2
// RULE: Phone is the identity - Last 10 digits. Email is never the identity.
// RULE: One phone can have multiple Hospitals - Phone is NOT unique.
// RULE: Profile media - Logo + Cover Photo + Banner + Gallery - Customer sees Banner on Detail Page.
// RULE: Remaining profile fields sync from Main App User Profile - Hospital never types them twice.
// CHANGE V2: Added - about, state, logo, coverPhoto, banner, emergencyNumber, totalBeds - Old fields untouched.

const mongoose = require('mongoose');

function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g, '');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const hospitalSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  kind: { type: String, enum: ['hospital','clinic','lab','pharmacy','diagnostics'], default: 'hospital' },
  ownerName: { type: String, trim: true, default: '' },
  ownerPhone: { type: String, required: true, trim: true, set: normPhone },
  phone: { type: String, trim: true, set: normPhone, default: '' },
  email: { type: String, trim: true, lowercase: true, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  about: { type: String, trim: true, default: '' },
  // PROFILE MEDIA - Customer sees these on Detail Page + List
  photo: { type: String, default: '' },
  logo: { type: String, default: '' },
  cover: { type: String, default: '' },
  coverPhoto: { type: String, default: '' },
  banner: { type: String, default: '' },
  gallery: [{ type: String }],
  // Facilities
  facilities: [{ type: String }], // ICU, OT, Emergency, Ward, X-Ray, Lab
  bedCount: { type: Number, default: 0 },
  totalBeds: { type: Number, default: 0 },
  hasICU: { type: Boolean, default: false },
  hasEmergency: { type: Boolean, default: false },
  hasAmbulance: { type: Boolean, default: false },
  emergencyNumber: { type: String, trim: true, default: '' },
  // Timing
  openTime: { type: String, default: '09:00' },
  closeTime: { type: String, default: '21:00' },
  openDays: [{ type: String }], // Mon, Tue, Wed...
  // DOCUMENTS - Hospital Registration, License, Aadhar, Photo - Admin approves after verification
  documents: [{
    label: { type: String, default: '', trim: true },
    name: { type: String, default: '', trim: true },
    url: { type: String, default: '', trim: true }
  }],
  // Rating + Status
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'pending' },
  rejectReason: { type: String, default: '' },
  isOpen: { type: Boolean, default: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0,0] } // [lng, lat]
  },
}, { timestamps: true });

hospitalSchema.index({ ownerPhone: 1 });
hospitalSchema.index({ city: 1 });
hospitalSchema.index({ status: 1 });
hospitalSchema.index({ location: '2dsphere' });

module.exports = mongoose.models.Hospital || mongoose.model('Hospital', hospitalSchema);