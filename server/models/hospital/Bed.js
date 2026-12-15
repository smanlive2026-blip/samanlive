// LOCATION: server/models/hospital/Bed.js - SEHATLIVE - V2 - NAYI FILE
// RULE: Bed Hospital ka hai - Bed pe Patient ka Naam hoga toh Full, nahi toh Free
const mongoose = require('mongoose');
const bedSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  bedNo: { type: String, required: true, trim: true }, // B-101, ICU-1
  type: { type: String, enum: ['General','Private','ICU','Emergency','NICU','Day Care'], default: 'General' },
  ward: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['free','full','cleaning'], default: 'free' },
  patientName: { type: String, trim: true, default: '' },
  patientPhone: { type: String, trim: true, default: '' },
  admitDate: { type: String, default: '' },
}, { timestamps: true });
bedSchema.index({ hospitalId: 1 });
bedSchema.index({ status: 1 });
module.exports = mongoose.models.Bed || mongoose.model('Bed', bedSchema);