// LOCATION: server/models/ProductPool.js - V15 - COMPANY + CAPACITY - FULL CODE
// V14: PM product chadhata tha, executive approve karta tha.
// V15: Company ka naam, brand, capacity, MRP, kam se kam order,
//      company ke paas stock, expiry - sab jud gaya.
//      Product ki seedhi: pending -> approved -> area_set -> assigned

const mongoose = require('mongoose');

const ProductPoolSchema = new mongoose.Schema({
  productManagerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductManager', required: true, index: true
  },

  // ===== COMPANY =====
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company', index: true
  },
  companyName: { type: String, default: '', trim: true, index: true },
  brand: { type: String, default: '', trim: true, index: true },

  // ===== PRODUCT =====
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  category: { type: String, required: true, trim: true, index: true },
  images: [{ type: String }],
  thumbnail: { type: String },

  // Capacity: 1 kilo, 500 gram, 1 litre, 12 piece ka dabba
  capacity: { type: String, default: '', trim: true },
  capacityValue: { type: Number, default: 0 },
  unit: { type: String, default: 'piece', trim: true },

  // ===== DAAM =====
  // Company se kitne me mil raha hai, yahi asli daam hai
  basePrice: { type: Number, required: true },
  // Dabbe par kya chhapa hai
  mrp: { type: Number, default: 0 },
  // PM ki raay: customer ko kitne me milna chahiye
  suggestedPrice: { type: Number },
  // Executive pakka karega
  finalPrice: { type: Number },
  // Dukaan ko kitne me jayega, executive tay karega
  shopPrice: { type: Number },

  // ===== STOCK AUR ORDER =====
  stock: { type: Number, required: true, default: 1 },
  companyStock: { type: Number, default: 0 },
  kamSeKamOrder: { type: Number, default: 1 },
  expiryDate: { type: Date },

  // Kis dukaan ke kaam ka hai: kirana, dawai, kapda...
  shopType: { type: String, default: '', trim: true, index: true },
  areaTags: [{ type: String, trim: true, index: true }],

  // ===== SEEDHI =====
  status: {
    type: String,
    enum: ['pending', 'approved', 'area_set', 'assigned',
           'rejected', 'sold_out'],
    default: 'pending', index: true
  },
  executiveNote: { type: String, trim: true },
  rejectionReason: { type: String },

  assignedTo: {
    areaManagerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Area' },
    areaName: { type: String, trim: true },
    shopType: { type: String, trim: true }
  },
  commission: {
    pmPercent: { type: Number, default: 70 },
    executivePercent: { type: Number, default: 5 },
    adminPercent: { type: Number, default: 5 },
    shopPercent: { type: Number, default: 20 }
  },
  worldProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorldProduct' }
}, { timestamps: true });

ProductPoolSchema.index({ status: 1, category: 1 });
ProductPoolSchema.index({ areaTags: 1 });

module.exports = mongoose.models.ProductPool ||
  mongoose.model('ProductPool', ProductPoolSchema);