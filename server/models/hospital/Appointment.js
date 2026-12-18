// LOCATION: server/models/hospital/Appointment.js - SEHATLIVE - V3
// RULE: Appointment Order jaisa hai, par Order nahi hai. Order me saman aata hai, isme aadmi jata hai.
// RULE: Phone hi pehchan hai - Patient ka Phone aakhri 10 digit.
// FIX V2: token field joda - SL-XXXXXX wala Token - Clinic pe dikhane ke liye
// FIX V3: sourceType + sourceId joda - Customer kahan se aaya, Request usi ko jayegi
// RULE V3: Doctor ki profile se Book = Request Doctor ko. Hospital ki profile se Book = Request Hospital ko,
//          fir Hospital decide karega konsa Doctor dekhega - assignedDoctorId me wahi Doctor likha jayega.

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const appointmentSchema = new mongoose.Schema({
  // FIX V3 - Customer kahan se aaya - Request isi ko jayegi, Accept / Reject yahi karega
  sourceType: { type: String, enum: ['doctor','hospital','clinic'], default: 'doctor' },
  sourceId: { type: String, default: '' }, // Doctor ki profile se aaya toh Doctor ki Id, Hospital se aaya toh Hospital ki Id
  // Kis Hospital / Clinic / Doctor ke paas ja raha hai
  hospitalId: { type: String, default: '' },
  hospitalName: { type: String, trim: true, default: '' },
  hospitalKind: { type: String, enum: ['hospital','clinic','lab','diagnostics','pharmacy'], default: 'hospital' },
  doctorId: { type: String, default: '' },
  doctorName: { type: String, trim: true, default: '' },
  specialization: { type: String, default: 'General' },
  // FIX V3 - Hospital ne konsa Doctor chuna - Hospital wali Request me pehle khaali rahega,
  // Hospital Doctor chunega tab bharega. Doctor wali Request me doctorId hi kaafi hai.
  assignedDoctorId: { type: String, default: '' },
  assignedDoctorName: { type: String, trim: true, default: '' },
  assignedAt: { type: Date, default: null },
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
  // Status - Jiski profile se aayi hai wahi badlega
  status: { type: String, enum: ['pending','confirmed','completed','cancelled','rejected'], default: 'pending' },
  fees: { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['cash','upi','online'], default: 'cash' },
  // Token - SL-XXXXXX - Clinic pe dikhane ke liye - Book karte waqt appointments.js me banega
  token: { type: String, trim: true, default: '' },
  notes: { type: String, default: '' }, // Doctor ka Note - Baad me likhega
}, { timestamps: true });

appointmentSchema.index({ patientPhone: 1 });
appointmentSchema.index({ hospitalId: 1 });
appointmentSchema.index({ doctorId: 1 });
appointmentSchema.index({ date: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ token: 1 });
// FIX V3 - Dashboard jaldi dhundh lega - Meri profile se aayi Request kaunsi hain
appointmentSchema.index({ sourceType: 1, sourceId: 1 });
appointmentSchema.index({ assignedDoctorId: 1 });

module.exports = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);