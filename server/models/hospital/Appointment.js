// LOCATION: server/models/hospital/Appointment.js - SEHATLIVE - V1
// RULE: Appointment Order jaisa hai, par Order nahi hai. Order me saman aata hai, isme aadmi jata hai.
// RULE: Phone hi pehchan hai - Patient ka Phone aakhri 10 digit.
// FIX V2: token field joda - SL-XXXXXX wala Token - Clinic pe dikhane ke liye - Step 3 wali Success Slip isi Token se chalegi - Pehle Model me Token ka Field hi nahi tha, isliye Token Save hi nahi hota tha - Ab Appointment banate waqt token bhi Save hoga

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const appointmentSchema = new mongoose.Schema({
  // Kis Hospital / Clinic / Doctor ke paas ja raha hai
  hospitalId: { type: String, default: '' },
  hospitalName: { type: String, trim: true, default: '' },
  hospitalKind: { type: String, enum: ['hospital','clinic','lab','diagnostics','pharmacy'], default: 'hospital' },
  doctorId: { type: String, default: '' },
  doctorName: { type: String, trim: true, default: '' },
  specialization: { type: String, default: 'General' },
  // Kaun ja raha hai - Patient
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  patientAge: { type: Number, default: 0 },
  patientGender: { type: String, enum: ['male','female','other',''], default: '' },
  userId: { type: String, default: '' }, // Login wala User - AuthCore se aayega
  // Kab ja raha hai
  date: { type: String, required: true }, // 2026-12-13
  time: { type: String, required: true }, // 10:00 - 10:30
  reason: { type: String, trim: true, default: '' }, // Bukhar, Pet dard, Checkup
  // Status - Doctor / Hospital wala badlega
  status: { type: String, enum: ['pending','confirmed','completed','cancelled','rejected'], default: 'pending' },
  fees: { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['cash','upi','online'], default: 'cash' },
  // FIX V2 - Token - Clinic pe dikhane ke liye - SL-XXXXXX - Book karte waqt appointments.js me banega
  token: { type: String, trim: true, default: '' },
  notes: { type: String, default: '' }, // Doctor ka Note - Baad me likhega
}, { timestamps: true });

appointmentSchema.index({ patientPhone: 1 });
appointmentSchema.index({ hospitalId: 1 });
appointmentSchema.index({ doctorId: 1 });
appointmentSchema.index({ date: 1 });
appointmentSchema.index({ status: 1 });
// FIX V2 - Token pe Index - Clinic wala Token daal ke Appointment jaldi dhoondh lega
appointmentSchema.index({ token: 1 });

module.exports = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);