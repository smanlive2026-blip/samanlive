// LOCATION: server/models/hospital/Medicine.js - SEHATLIVE - V1
// RULE: Dawai Product nahi hai. Dawai me Expiry + Power + Company hoti hai.
// RULE: Phone hi pehchan hai - Pharmacy ka Phone aakhri 10 digit.

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const medicineSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, // Paracetamol, Crocin, Dolo 650
  company: { type: String, trim: true, default: '' }, // Sun Pharma, Cipla
  power: { type: String, trim: true, default: '' }, // 500mg, 650mg, 100ml
  type: { type: String, enum: ['Tablet','Syrup','Injection','Capsule','Drops','Cream','Inhaler','Other'], default: 'Tablet' },
  pack: { type: String, trim: true, default: '' }, // 10 Tablet ka patta, 100ml Bottle
  price: { type: Number, required: true, default: 0 }, // Bechne wala Price
  mrp: { type: Number, default: 0 },
  stock: { type: Number, default: 0 },
  expiry: { type: String, default: '' }, // 2027-12
  photo: { type: String, default: '' },
  description: { type: String, trim: true, default: '' },
  // Kis Pharmacy ki Dawai hai
  pharmacyId: { type: String, default: '' },
  pharmacyName: { type: String, trim: true, default: '' },
  pharmacyPhone: { type: String, trim: true, set: normPhone, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  // Kya Prescription chahiye?
  needPrescription: { type: Boolean, default: false },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'approved' },
}, { timestamps: true });

medicineSchema.index({ name: 1 });
medicineSchema.index({ pharmacyId: 1 });
medicineSchema.index({ city: 1 });
medicineSchema.index({ status: 1 });
medicineSchema.index({ name: 'text', company: 'text' });

module.exports = mongoose.models.Medicine || mongoose.model('Medicine', medicineSchema);