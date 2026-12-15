// LOCATION: server/models/hospital/AmbulanceTrip.js - SEHATLIVE - V2 - NAYI FILE
// RULE: Ambulance Trip, Lab Booking jaisa hai - Par isme Kahan se Kahan + Fare hota hai
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const tripSchema = new mongoose.Schema({
  ambulanceId: { type: String, default: '' },
  vehicleNo: { type: String, trim: true, default: '' },
  driverName: { type: String, trim: true, default: '' },
  // Kaun ja raha hai
  userId: { type: String, default: '' },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  // Kahan se Kahan
  from: { type: String, trim: true, default: '' },
  to: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  distanceKm: { type: Number, default: 0 },
  fare: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','accepted','on-trip','completed','cancelled','rejected'], default: 'pending' },
  date: { type: String, default: '' },
  time: { type: String, default: '' },
  notes: { type: String, default: '' },
}, { timestamps: true });
tripSchema.index({ ambulanceId: 1 });
tripSchema.index({ patientPhone: 1 });
tripSchema.index({ status: 1 });
module.exports = mongoose.models.AmbulanceTrip || mongoose.model('AmbulanceTrip', tripSchema);