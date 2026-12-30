// LOCATION: server/models/wallet/Wallet.js - V1 - EK WALLET SABKE LIYE - FULL CODE
// Customer, Shop, Hotel, Service, Delivery, Manager - sabka wallet yahi.
// Balance yahi rahega. Hold wala paisa alag, kaam pura hone par chhutega.

const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
  // Kiska wallet hai
  ownerType: {
    type: String,
    required: true,
    enum: ['customer', 'shop', 'hotel', 'service', 'delivery', 'manager'],
    index: true
  },
  // Customer hai to User._id, service hai to ServiceShop._id,
  // delivery hai to DeliveryPartner._id, aise hi sab
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  ownerName: { type: String, default: '', trim: true },
  phone: { type: String, default: '', trim: true, index: true },

  // Nikal sakne wala paisa
  balance: { type: Number, default: 0 },
  // Ruka hua paisa, kaam pura hone par balance me aayega
  holdBalance: { type: Number, default: 0 },

  totalAaya: { type: Number, default: 0 },
  totalGaya: { type: Number, default: 0 },
  totalPayout: { type: Number, default: 0 },

  // Payout kahan bhejna hai
  upiId: { type: String, default: '', trim: true },
  upiName: { type: String, default: '', trim: true },

  band: { type: Boolean, default: false },
  bandWajah: { type: String, default: '' }
}, { timestamps: true });

// Ek bande ka ek hi wallet
walletSchema.index({ ownerType: 1, ownerId: 1 }, { unique: true });

// Wallet hai to do, nahi hai to bana do
walletSchema.statics.laao = async function (ownerType, ownerId, extra) {
  extra = extra || {};
  let w = await this.findOne({ ownerType, ownerId });
  if (!w) {
    w = await this.create({
      ownerType, ownerId,
      ownerName: extra.ownerName || '',
      phone: extra.phone || '',
      upiId: extra.upiId || '',
      upiName: extra.upiName || ''
    });
  }
  return w;
};

module.exports = mongoose.models.Wallet ||
  mongoose.model('Wallet', walletSchema);