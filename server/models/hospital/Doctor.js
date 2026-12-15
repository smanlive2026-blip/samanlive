// LOCATION: server/models/hospital/Doctor.js - SEHATLIVE - V1
// RULE: Doctor Hospital se alag hai, Clinic se alag hai. Doctor apne aap bhi ho sakta hai, Hospital me bhi.
// FIX: isOnline joda - Doctor Online / Offline - Dashboard ke Switch se chalega - Server pe Save hoga

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const doctorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, set: normPhone },
  specialization: { type: String, enum: ['General','Child','Skin','Heart','Bone','Eye','Dental','Women','Physio','Other'], default: 'General' },
  qualification: { type: String, trim: true, default: '' }, // MBBS, MD, BDS
  experienceYears: { type: Number, default: 0 },
  fees: { type: Number, default: 0 },
  isOnline: { type: Boolean, default: true }, // Doctor Online hai ya Offline - Patient ko dikhega - Dashboard se badlega
  photo: { type: String, default: '' },
  hospitalId: { type: String, default: '' }, // Kisi Hospital me hai toh uska Id
  clinicId: { type: String, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  availableDays: [{ type: String }],
  availableTime: { type: String, default: '10:00 - 13:00' },
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'pending' },
  rejectReason: { type: String, default: '' },
}, { timestamps: true });
doctorSchema.index({ phone: 1 });
doctorSchema.index({ specialization: 1 });
doctorSchema.index({ status: 1 });
module.exports = mongoose.models.Doctor || mongoose.model('Doctor', doctorSchema);