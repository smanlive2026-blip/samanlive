// LOCATION: server/models/hospital/IpdAdmission.js - SEHATLIVE - V2 - PART 2 - NAYI FILE
// RULE: IPD, OPD se alag hai - OPD me Token hota hai, IPD me Admit + Discharge hota hai
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const ipdSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  bedId: { type: String, default: '' },
  bedNo: { type: String, trim: true, default: '' },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  patientAge: { type: Number, default: 0 },
  department: { type: String, trim: true, default: 'General' },
  doctorId: { type: String, default: '' },
  doctorName: { type: String, trim: true, default: '' },
  diagnosis: { type: String, trim: true, default: '' },
  admitDate: { type: String, default: '' },
  dischargeDate: { type: String, default: '' },
  status: { type: String, enum: ['admitted','discharged','cancelled'], default: 'admitted' },
}, { timestamps: true });
ipdSchema.index({ hospitalId: 1 });
ipdSchema.index({ status: 1 });
module.exports = mongoose.models.IpdAdmission || mongoose.model('IpdAdmission', ipdSchema);