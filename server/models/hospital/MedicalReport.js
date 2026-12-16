// LOCATION: server/models/hospital/MedicalReport.js - SEHATLIVE - V2 - PART 3 - NAYI FILE
// RULE: Report, Bill se alag hai - Report me Diagnosis + Dawai + Salah hoti hai - Discharge Summary bhi yahi hai
// FIX V3: appointmentId joda - Prescription kis Appointment ki hai - Phone se nahi, Appointment se judegi - Doctor ne Phone galat bhi likha toh bhi Prescription Patient ki Appointment me pahunchegi
const mongoose = require('mongoose');
const reportSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  type: { type: String, enum: ['prescription','discharge'], default: 'prescription' },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, trim: true, default: '' },
  appointmentId: { type: String, trim: true, default: '' }, // FIX V3 - Kis Appointment ki Prescription hai - Isi se Patient ki Appointment me dikhegi
  doctorName: { type: String, trim: true, default: '' },
  diagnosis: { type: String, trim: true, default: '' },
  medicines: { type: String, trim: true, default: '' }, // Dawai ka Naam + Time
  advice: { type: String, trim: true, default: '' }, // Aaram karo / 7 Din baad aao
  date: { type: String, default: '' },
}, { timestamps: true });
reportSchema.index({ hospitalId: 1 });
reportSchema.index({ patientPhone: 1 });
reportSchema.index({ appointmentId: 1 }); // FIX V3 - Appointment se dhoondhna fast hoga
module.exports = mongoose.models.MedicalReport || mongoose.model('MedicalReport', reportSchema);