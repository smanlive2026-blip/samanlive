// LOCATION: server/models/hospital/PharmacyOrder.js - SEHATLIVE - V1
// RULE: Dawai Order, Appointment nahi hai, Shop Order nahi hai. Dawai Order me Dawai + Delivery Address hota hai.

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const pharmacyOrderSchema = new mongoose.Schema({
  orderId: { type: String, trim: true, default: '' }, // SL-PH-XXXX - Frontend me banega ya yahan
  // Kaun mangwa raha hai
  userId: { type: String, default: '' },
  buyerName: { type: String, required: true, trim: true },
  buyerPhone: { type: String, required: true, trim: true, set: normPhone },
  // Kahan bhejni hai
  address: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  pincode: { type: String, trim: true, default: '' },
  // Kis Pharmacy se
  pharmacyId: { type: String, default: '' },
  pharmacyName: { type: String, trim: true, default: '' },
  // Kya-kya Dawai hai
  items: [{
    medicineId: { type: String, default: '' },
    name: { type: String, default: '' },
    company: { type: String, default: '' },
    power: { type: String, default: '' },
    type: { type: String, default: 'Tablet' },
    price: { type: Number, default: 0 },
    mrp: { type: Number, default: 0 },
    qty: { type: Number, default: 1 },
    photo: { type: String, default: '' },
  }],
  total: { type: Number, default: 0 },
  deliveryCharge: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['cash','upi','online'], default: 'cash' },
  prescriptionPhoto: { type: String, default: '' }, // Baad me - Prescription Upload
  status: { type: String, enum: ['pending','confirmed','packed','out','delivered','cancelled','rejected'], default: 'pending' },
  notes: { type: String, default: '' },
}, { timestamps: true });

pharmacyOrderSchema.index({ buyerPhone: 1 });
pharmacyOrderSchema.index({ pharmacyId: 1 });
pharmacyOrderSchema.index({ userId: 1 });
pharmacyOrderSchema.index({ status: 1 });

module.exports = mongoose.models.PharmacyOrder || mongoose.model('PharmacyOrder', pharmacyOrderSchema);