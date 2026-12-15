// LOCATION: server/models/hospital/Surgery.js - SEHATLIVE - V2 - PART 3 - NAYI FILE
// RULE: Surgery, OPD se alag hai - Surgery me OT No + Time + Surgeon hota hai
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const surgerySchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  surgeryType: { type: String, required: true, trim: true }, // Appendix, Fracture, Delivery, Cataract
  doctorId: { type: String, default: '' },
  doctorName: { type: String, trim: true, default: '' },
  otNo: { type: String, trim: true, default: 'OT-1' },
  date: { type: String, required: true },
  time: { type: String, default: '10:00' },
  status: { type: String, enum: ['scheduled','in-progress','completed','cancelled'], default: 'scheduled' },
  notes: { type: String, trim: true, default: '' },
}, { timestamps: true });
surgerySchema.index({ hospitalId: 1 });
surgerySchema.index({ date: 1 });
module.exports = mongoose.models.Surgery || mongoose.model('Surgery', surgerySchema);