// LOCATION: server/models/hospital/Lab.js - SEHATLIVE - V1
// RULE: Lab Hospital se alag hai, Clinic se alag hai. Lab me Test hota hai, Doctor nahi hota.
// RULE: Phone hi pehchan hai - aakhri 10 digit.
// CHANGE: Sirf documents joda hai - Baaki sab same hai

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const labSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, // Sharma Lab, City Lab
  ownerName: { type: String, trim: true, default: '' },
  ownerPhone: { type: String, required: true, trim: true, set: normPhone },
  phone: { type: String, trim: true, set: normPhone, default: '' },
  email: { type: String, trim: true, lowercase: true, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  photo: { type: String, default: '' },
  cover: { type: String, default: '' },
  // Kya-kya suvidha hai
  facilities: [{ type: String }], // Home Collection, Report Online, Emergency
  homeCollection: { type: Boolean, default: false }, // Ghar se Sample lega ya nahi
  reportTime: { type: String, default: '24 Hours' }, // Report kitne time me milegi
  openTime: { type: String, default: '08:00' },
  closeTime: { type: String, default: '21:00' },
  openDays: [{ type: String }],
  // DOCUMENTS - NAYA - Sirf ye joda hai - Lab License, Registration, Aadhar - Admin yahi dekh ke Approve karega
  documents: [{
    label: { type: String, default: '', trim: true },
    name: { type: String, default: '', trim: true },
    url: { type: String, default: '', trim: true }
  }],
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'pending' },
  rejectReason: { type: String, default: '' },
  isOpen: { type: Boolean, default: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0,0] }
  },
}, { timestamps: true });

labSchema.index({ ownerPhone: 1 });
labSchema.index({ city: 1 });
labSchema.index({ status: 1 });
labSchema.index({ location: '2dsphere' });

module.exports = mongoose.models.Lab || mongoose.model('Lab', labSchema);