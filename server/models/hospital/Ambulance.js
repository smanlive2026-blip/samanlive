// LOCATION: server/models/hospital/Ambulance.js - SEHATLIVE - V1
// RULE: Ambulance Hospital se alag hai. Ambulance me Bed nahi hota, Driver + Vehicle hota hai.
// RULE: Phone hi pehchan hai - Driver / Owner ka Phone aakhri 10 digit.

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const ambulanceSchema = new mongoose.Schema({
  vehicleNo: { type: String, required: true, trim: true, uppercase: true }, // GJ05-XXXX
  driverName: { type: String, trim: true, default: '' },
  driverPhone: { type: String, required: true, trim: true, set: normPhone },
  ownerName: { type: String, trim: true, default: '' },
  ownerPhone: { type: String, trim: true, set: normPhone, default: '' },
  type: { type: String, enum: ['Normal','ICU','Oxygen','Dead Body'], default: 'Normal' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  pricePerKm: { type: Number, default: 0 },
  basePrice: { type: Number, default: 0 }, // Shuru ke 5 KM ka
  isAvailable: { type: Boolean, default: true }, // Abhi khali hai ya busy hai
  photo: { type: String, default: '' },
  hospitalId: { type: String, default: '' }, // Kisi Hospital ki hai toh uska Id
  hospitalName: { type: String, trim: true, default: '' },
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'pending' },
  rejectReason: { type: String, default: '' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0,0] }
  },
}, { timestamps: true });

ambulanceSchema.index({ driverPhone: 1 });
ambulanceSchema.index({ city: 1 });
ambulanceSchema.index({ type: 1 });
ambulanceSchema.index({ status: 1 });
ambulanceSchema.index({ isAvailable: 1 });
ambulanceSchema.index({ location: '2dsphere' });

module.exports = mongoose.models.Ambulance || mongoose.model('Ambulance', ambulanceSchema);