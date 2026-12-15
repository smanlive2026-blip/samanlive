// LOCATION: server/models/hospital/Staff.js - SEHATLIVE - V2 - PART 3 - NAYI FILE
// RULE: Staff, Doctor se alag hai - Doctor ka kaam ilaaj hai, Staff ka kaam Hospital chalana hai
const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}
const staffSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, set: normPhone },
  role: { type: String, enum: ['Nurse','Reception','Ward Boy','Lab Tech','Pharmacist','Security','Housekeeping','Accountant','Other'], default: 'Nurse' },
  department: { type: String, trim: true, default: 'General' },
  shift: { type: String, enum: ['Morning','Evening','Night'], default: 'Morning' },
  salary: { type: Number, default: 0 },
  duty: { type: String, enum: ['on-duty','off-duty','leave'], default: 'on-duty' },
}, { timestamps: true });
staffSchema.index({ hospitalId: 1 });
staffSchema.index({ role: 1 });
module.exports = mongoose.models.Staff || mongoose.model('Staff', staffSchema);