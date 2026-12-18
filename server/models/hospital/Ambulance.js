// LOCATION: server/models/hospital/Ambulance.js - SEHATLIVE - V2
// RULE: Ambulance Hospital se alag hai. Ambulance me Bed nahi hota, Driver + Vehicle hota hai.
// RULE: Phone hi pehchan hai - Driver / Owner ka Phone aakhri 10 digit.
// RULE V2: Ek Malik ki kai Ambulance ho sakti hai - ownerPhone unique NAHI hai
// RULE V2: Ek Ambulance kai Hospital / Clinic / Doctor se jud sakti hai - Judna alag File me hai
// RULE V2: Photo hamesha Cloudinary URL hoga - Base64 kabhi nahi

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const ambulanceSchema = new mongoose.Schema({
  // ===== MALIK - Kaun chala raha hai - Ek Malik, Kai Gaadi =====
  ownerUserId: { type: String, default: '', index: true },
  ownerName: { type: String, trim: true, default: '' },
  ownerPhone: { type: String, trim: true, set: normPhone, default: '' },
  serviceName: { type: String, trim: true, default: '' }, // Example: Sharma Ambulance Service

  // ===== GAADI =====
  vehicleNo: { type: String, required: true, trim: true, uppercase: true },
  vehicleModel: { type: String, trim: true, default: '' },
  type: { type: String, enum: ['Normal','ICU','Oxygen','Cardiac','Dead Body'], default: 'Normal' },
  about: { type: String, trim: true, default: '' },
  facilities: [{ type: String }], // Oxygen, Ventilator, Monitor, Stretcher, AC, Paramedic
  hasParamedic: { type: Boolean, default: false },

  // ===== DRIVER =====
  driverName: { type: String, trim: true, default: '' },
  driverPhone: { type: String, required: true, trim: true, set: normPhone },
  driverPhoto: { type: String, default: '' },
  driverExperienceYears: { type: Number, default: 0 },

  // ===== PHOTO - Customer ko dikhegi =====
  photo: { type: String, default: '' },
  coverPhoto: { type: String, default: '' },
  gallery: [{ type: String }],

  // ===== KAHAN KAAM KARTI HAI =====
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  serviceAreas: [{ type: String }],
  serviceRadiusKm: { type: Number, default: 0 },

  // ===== RATE CARD - Customer ko pehle se dikhega =====
  basePrice: { type: Number, default: 0 },
  baseKm: { type: Number, default: 5 },
  pricePerKm: { type: Number, default: 0 },
  oxygenCharge: { type: Number, default: 0 },
  waitingChargePerHour: { type: Number, default: 0 },
  nightCharge: { type: Number, default: 0 },

  // ===== HAALAT - Available / Trip pe / Offline =====
  isAvailable: { type: Boolean, default: true },
  dutyStatus: { type: String, enum: ['available','busy','offline'], default: 'available' },
  currentTripId: { type: String, default: '' },
  lastLocationAt: { type: Date, default: null },

  // ===== PURANA KHANA - Todna nahi hai, nayi judai alag File me hogi =====
  hospitalId: { type: String, default: '' },
  hospitalName: { type: String, trim: true, default: '' },

  // ===== DOCUMENT - Admin approve se pehle dekhega =====
  documents: [{
    label: { type: String, default: '', trim: true },
    name: { type: String, default: '', trim: true },
    url: { type: String, default: '', trim: true }
  }],

  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  totalTrips: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'pending' },
  rejectReason: { type: String, default: '' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0,0] }
  },
}, { timestamps: true });

ambulanceSchema.index({ ownerPhone: 1 });
ambulanceSchema.index({ driverPhone: 1 });
ambulanceSchema.index({ vehicleNo: 1 });
ambulanceSchema.index({ city: 1 });
ambulanceSchema.index({ type: 1 });
ambulanceSchema.index({ status: 1 });
ambulanceSchema.index({ dutyStatus: 1 });
ambulanceSchema.index({ location: '2dsphere' });

module.exports = mongoose.models.Ambulance || mongoose.model('Ambulance', ambulanceSchema);