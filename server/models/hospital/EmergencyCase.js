// LOCATION: server/models/hospital/EmergencyCase.js - SEHATLIVE - V2 - PART 2 - NAYI FILE
// RULE: Emergency, OPD se alag hai - Emergency me Queue nahi hota, Red Alert hota hai
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const emgSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  condition: { type: String, trim: true, default: '' }, // Accident / Heart / Breathing
  severity: { type: String, enum: ['red','yellow','green'], default: 'red' }, // Red = Turant
  from: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['incoming','in-treatment','admitted','discharged','cancelled'], default: 'incoming' },
  date: { type: String, default: '' },
  time: { type: String, default: '' },
}, { timestamps: true });
emgSchema.index({ hospitalId: 1 });
emgSchema.index({ status: 1 });
module.exports = mongoose.models.EmergencyCase || mongoose.model('EmergencyCase', emgSchema);