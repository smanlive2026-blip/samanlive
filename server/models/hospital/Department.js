// LOCATION: server/models/hospital/Department.js - SEHATLIVE - V2 - PART 3 - NAYI FILE
// RULE: Department, Doctor se alag hai - Ek Department me kai Doctor ho sakte hai
const mongoose = require('mongoose');
const deptSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  name: { type: String, required: true, trim: true }, // General, Child, Heart, Bone, Gynae
  headDoctor: { type: String, trim: true, default: '' },
  description: { type: String, trim: true, default: '' },
  fees: { type: Number, default: 0 }, // Is Department ki OPD Fees
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
deptSchema.index({ hospitalId: 1 });
module.exports = mongoose.models.Department || mongoose.model('Department', deptSchema);