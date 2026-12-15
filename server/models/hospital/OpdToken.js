// LOCATION: server/models/hospital/OpdToken.js - SEHATLIVE - V2 - NAYI FILE
// RULE: OPD Token, Appointment se alag hai - Token No, Queue wala hai - Walk-in Patient ke liye
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const opdSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  hospitalName: { type: String, trim: true, default: '' },
  tokenNo: { type: Number, required: true }, // 1, 2, 3 - Aaj ka
  date: { type: String, required: true }, // 2026-12-15
  doctorId: { type: String, default: '' },
  doctorName: { type: String, trim: true, default: '' },
  department: { type: String, trim: true, default: 'General' },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  patientAge: { type: Number, default: 0 },
  reason: { type: String, trim: true, default: '' },
  fees: { type: Number, default: 0 },
  status: { type: String, enum: ['waiting','in-room','done','cancelled'], default: 'waiting' },
}, { timestamps: true });
opdSchema.index({ hospitalId: 1 });
opdSchema.index({ date: 1 });
opdSchema.index({ status: 1 });
module.exports = mongoose.models.OpdToken || mongoose.model('OpdToken', opdSchema);