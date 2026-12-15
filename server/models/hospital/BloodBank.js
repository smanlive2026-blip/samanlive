// LOCATION: server/models/hospital/BloodBank.js - SEHATLIVE - V2 - REAL API
// RULE: Blood Bank me Blood Group wise Stock hota hai - A+, B+ alag-alag.
// RULE: Blood Request alag cheez hai - Patient ko chahiye, Blood Bank ke paas hai.
// CHANGE: Neeche Donor + Camp Model jode hai - Purani 2 Model same hai
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const bloodBankSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  ownerName: { type: String, trim: true, default: '' },
  ownerPhone: { type: String, required: true, trim: true, set: normPhone },
  phone: { type: String, trim: true, set: normPhone, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  photo: { type: String, default: '' },
  stock: {
    'A+': { type: Number, default: 0 },
    'A-': { type: Number, default: 0 },
    'B+': { type: Number, default: 0 },
    'B-': { type: Number, default: 0 },
    'O+': { type: Number, default: 0 },
    'O-': { type: Number, default: 0 },
    'AB+': { type: Number, default: 0 },
    'AB-': { type: Number, default: 0 },
  },
  openTime: { type: String, default: '09:00' },
  closeTime: { type: String, default: '21:00' },
  isOpen: { type: Boolean, default: true },
  rating: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'pending' },
  rejectReason: { type: String, default: '' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0,0] }
  },
}, { timestamps: true });
bloodBankSchema.index({ ownerPhone: 1 });
bloodBankSchema.index({ city: 1 });
bloodBankSchema.index({ status: 1 });
bloodBankSchema.index({ location: '2dsphere' });

const bloodRequestSchema = new mongoose.Schema({
  bloodBankId: { type: String, default: '' },
  bloodBankName: { type: String, trim: true, default: '' },
  bloodGroup: { type: String, enum: ['A+','A-','B+','B-','O+','O-','AB+','AB-'], required: true },
  units: { type: Number, default: 1 },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  hospitalName: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  urgent: { type: Boolean, default: false },
  userId: { type: String, default: '' },
  status: { type: String, enum: ['pending','approved','fulfilled','cancelled','rejected'], default: 'pending' },
  notes: { type: String, default: '' },
}, { timestamps: true });
bloodRequestSchema.index({ patientPhone: 1 });
bloodRequestSchema.index({ bloodBankId: 1 });
bloodRequestSchema.index({ bloodGroup: 1 });
bloodRequestSchema.index({ status: 1 });

// ===== NAYA - Donor Model =====
const bloodDonorSchema = new mongoose.Schema({
  bloodBankId: { type: String, default: '' },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, set: normPhone },
  bloodGroup: { type: String, enum: ['A+','A-','B+','B-','O+','O-','AB+','AB-'], required: true },
  city: { type: String, trim: true, default: '' },
  lastDonated: { type: String, default: '' },
}, { timestamps: true });
bloodDonorSchema.index({ bloodBankId: 1 });
bloodDonorSchema.index({ phone: 1 });

// ===== NAYA - Camp Model =====
const bloodCampSchema = new mongoose.Schema({
  bloodBankId: { type: String, default: '' },
  name: { type: String, required: true, trim: true },
  date: { type: String, default: '' },
  place: { type: String, trim: true, default: '' },
}, { timestamps: true });
bloodCampSchema.index({ bloodBankId: 1 });

const BloodBank = mongoose.models.BloodBank || mongoose.model('BloodBank', bloodBankSchema);
const BloodRequest = mongoose.models.BloodRequest || mongoose.model('BloodRequest', bloodRequestSchema);
const BloodDonor = mongoose.models.BloodDonor || mongoose.model('BloodDonor', bloodDonorSchema);
const BloodCamp = mongoose.models.BloodCamp || mongoose.model('BloodCamp', bloodCampSchema);
module.exports = { BloodBank, BloodRequest, BloodDonor, BloodCamp };