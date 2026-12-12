// LOCATION: server/models/hospital/LabBooking.js - SEHATLIVE - V1
// RULE: Test Booking Appointment jaisi hai, par isme Doctor nahi hai, Test hai.

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const bookingSchema = new mongoose.Schema({
  // Kis Lab me, Kaunsa Test
  labId: { type: String, default: '' },
  labName: { type: String, trim: true, default: '' },
  testId: { type: String, default: '' },
  testName: { type: String, trim: true, default: '' },
  testCategory: { type: String, default: 'Blood' },
  // Kaun karwa raha hai
  userId: { type: String, default: '' },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, required: true, trim: true, set: normPhone },
  patientAge: { type: Number, default: 0 },
  patientGender: { type: String, enum: ['male','female','other',''], default: '' },
  // Kab, Kahan
  date: { type: String, required: true },
  time: { type: String, required: true },
  type: { type: String, enum: ['lab','home'], default: 'lab' }, // Lab pe jayega ya Ghar pe Sample dega
  address: { type: String, trim: true, default: '' }, // Home Collection ho toh Address chahiye
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  price: { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['cash','upi','online'], default: 'cash' },
  status: { type: String, enum: ['pending','confirmed','sample','report','completed','cancelled','rejected'], default: 'pending' },
  reportUrl: { type: String, default: '' }, // Report aa gayi toh uska Link - Baad me
  notes: { type: String, default: '' },
}, { timestamps: true });

bookingSchema.index({ patientPhone: 1 });
bookingSchema.index({ labId: 1 });
bookingSchema.index({ testId: 1 });
bookingSchema.index({ date: 1 });
bookingSchema.index({ status: 1 });

module.exports = mongoose.models.LabBooking || mongoose.model('LabBooking', bookingSchema);