// LOCATION: server/models/hospital/Bill.js - SEHATLIVE - V2 - PART 2 - NAYI FILE
// RULE: Bill, Kamai Add karne se alag hai - Bill me Item + Total + Paid + Due hota hai
const mongoose = require('mongoose');
const billSchema = new mongoose.Schema({
  hospitalId: { type: String, required: true },
  billNo: { type: String, trim: true, default: '' }, // SL-BILL-1234
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, trim: true, default: '' },
  admissionId: { type: String, default: '' },
  opdTokenId: { type: String, default: '' },
  items: [{ label: { type: String, default: '' }, amount: { type: Number, default: 0 } }],
  total: { type: Number, default: 0 },
  paid: { type: Number, default: 0 },
  due: { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['cash','upi','card','insurance'], default: 'cash' },
  status: { type: String, enum: ['pending','partial','paid','cancelled'], default: 'pending' },
  date: { type: String, default: '' },
}, { timestamps: true });
billSchema.index({ hospitalId: 1 });
billSchema.index({ status: 1 });
module.exports = mongoose.models.Bill || mongoose.model('Bill', billSchema);