// LOCATION: server/models/hospital/MedicalReport.js - SEHATLIVE - V2 - PART 3 - NAYI FILE
// RULE: Report, Bill se alag hai - Report me Diagnosis + Dawai + Salah hoti hai - Discharge Summary bhi yahi hai
const mongoose = require('mongoose');
const reportSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  type: { type: String, enum: ['prescription','discharge'], default: 'prescription' },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, trim: true, default: '' },
  doctorName: { type: String, trim: true, default: '' },
  diagnosis: { type: String, trim: true, default: '' },
  medicines: { type: String, trim: true, default: '' }, // Dawai ka Naam + Time
  advice: { type: String, trim: true, default: '' }, // Aaram karo / 7 Din baad aao
  date: { type: String, default: '' },
}, { timestamps: true });
reportSchema.index({ hospitalId: 1 });
reportSchema.index({ patientPhone: 1 });
module.exports = mongoose.models.MedicalReport || mongoose.model('MedicalReport', reportSchema);