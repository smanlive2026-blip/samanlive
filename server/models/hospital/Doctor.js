// LOCATION: server/models/hospital/Doctor.js - SEHATLIVE - V3
// RULE: Doctor Hospital se alag hai, Clinic se alag hai. Doctor apne aap bhi ho sakta hai, Hospital me bhi.
// FIX V2: Photo + Address + Pincode + Location + About joda - Patient ko poora Profile dikhega - Main App se Auto bharega
// FIX V3: coverPhoto (Banner) Field jodi - Ye Field nahi thi isliye Mongoose Banner ko chup-chap kaat ke phenk deta tha - Save Success dikhta tha par DB me jata hi nahi tha
// RULE: Photo hamesha Cloudinary URL hoga - Base64 kabhi nahi - Main App wala hi Rule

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
  photo: { type: String, default: '' }, // Main App wali Profile Photo - Cloudinary URL - Patient ko dikhegi
  coverPhoto: { type: String, default: '' }, // FIX V3 - Banner - Upar wali Badi Photo - Cloudinary URL - Patient ke Profile me dikhegi - Ye Field nahi thi isliye Banner Save hi nahi ho raha tha
  about: { type: String, trim: true, default: '' }, // Doctor apne baare me 2 line likhega - Jaise 10 saal se Bachon ka Doctor hun
  hospitalId: { type: String, default: '' }, // Kisi Hospital me hai toh uska Id
  clinicId: { type: String, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' }, // Poora Address - Jaise Shop No. 5, Adajan Road
  state: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  location: { lat: { type: Number, default: 0 }, lng: { type: Number, default: 0 } }, // Map ke liye - Direction Button isi se chalega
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