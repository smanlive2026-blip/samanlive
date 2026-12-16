// LOCATION: server/models/hospital/DoctorReview.js - SEHATLIVE - V1
// RULE: Ek Patient ek Doctor ko ek baar Review dega - Dobara dega toh purana Update hoga - Naya nahi banega
const mongoose = require('mongoose');
const s = new mongoose.Schema({
  doctorId: { type: String, required: true, index: true },
  patientName: { type: String, default: 'Patient' },
  patientPhone: { type: String, default: '' },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  comment: { type: String, trim: true, default: '' },
}, { timestamps: true });
s.index({ doctorId: 1, patientPhone: 1 }, { unique: true });
module.exports = mongoose.models.DoctorReview || mongoose.model('DoctorReview', s);