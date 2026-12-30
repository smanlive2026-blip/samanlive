// LOCATION: server/models/product/Company.js - V1 - COMPANY RECORD - FULL CODE
// Product Manager jis company se baat kare, uska record yahan rahega.
// PM badal jaye to bhi company ka contact system me rahega, phone me nahi.

const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  // Kis PM ne jodi hai
  productManagerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductManager',
    required: true,
    index: true
  },

  name: { type: String, required: true, trim: true, index: true },
  brand: { type: String, default: '', trim: true },
  // Company kya banati hai: aata, tel, sabun, dawai...
  kyaBanatiHai: { type: String, default: '', trim: true },

  // Baat karne wala aadmi
  contactName: { type: String, default: '', trim: true },
  contactPhone: { type: String, default: '', trim: true, index: true },
  contactWhatsapp: { type: String, default: '', trim: true },

  city: { type: String, default: '', trim: true },
  address: { type: String, default: '', trim: true },
  gst: { type: String, default: '', trim: true, uppercase: true },

  // Sauda kaise hota hai
  paisaKitneDinMe: { type: Number, default: 0 },   // 0 matlab pehle paisa
  samanKitneDinMe: { type: Number, default: 0 },   // order ke baad kitne din
  kamSeKamOrder: { type: Number, default: 0 },     // rupaye me

  note: { type: String, default: '', trim: true },
  band: { type: Boolean, default: false }
}, { timestamps: true });

// Ek PM ek hi company do baar na jode
companySchema.index(
  { productManagerId: 1, name: 1 },
  { unique: true }
);

module.exports = mongoose.models.Company ||
  mongoose.model('Company', companySchema);