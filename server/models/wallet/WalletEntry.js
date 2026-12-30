// LOCATION: server/models/wallet/WalletEntry.js - V1 - PAISE KA RECORD - FULL CODE
// Har paise ka record yahan. Bina record ke paisa kabhi nahi hilega.
// Ek hi kaam ka paisa do baar na jude, iski rok chabi se hai.

const mongoose = require('mongoose');

const walletEntrySchema = new mongoose.Schema({
  walletId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wallet',
    required: true,
    index: true
  },
  ownerType: { type: String, required: true, index: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },

  // paisa aaya, gaya, ruka, ya chhuta
  type: {
    type: String,
    required: true,
    enum: ['credit', 'debit', 'hold', 'release'],
    index: true
  },
  amount: { type: Number, required: true, min: 0.01 },

  // Kyun aaya gaya
  reason: {
    type: String,
    required: true,
    enum: [
      'advance',           // Service ka advance
      'baki',              // Kaam ke baad wala paisa
      'kaam_earning',      // Service / hotel / shop ki kamai
      'delivery_earning',  // Delivery boy ki kamai
      'commission',        // Manager ya platform ka hissa
      'refund',            // Customer ko wapas
      'cashback',          // Offer wala
      'recharge',          // Customer ne wallet me dala
      'wallet_payment',    // Customer ne wallet se diya
      'payout',            // Bank/UPI me nikala
      'adjust'             // Admin ne theek kiya
    ],
    index: true
  },
  title: { type: String, default: '', trim: true },
  note: { type: String, default: '', trim: true },

  // Kahan se aaya, booking ya order
  sourceType: {
    type: String,
    enum: ['service', 'hotel', 'shop', 'delivery', 'customer', 'admin', ''],
    default: '',
    index: true
  },
  sourceId: { type: String, default: '', trim: true, index: true },
  sourceNo: { type: String, default: '', trim: true },

  // Is record ke baad balance kitna raha
  balanceAfter: { type: Number, default: 0 },
  holdAfter: { type: Number, default: 0 },

  status: {
    type: String,
    enum: ['pakka', 'pending', 'cancel'],
    default: 'pakka',
    index: true
  },

  // Ek hi kaam do baar na jude. Jaise: service:SRV1234:advance
  chabi: { type: String, default: '', trim: true, index: true }
}, { timestamps: true });

// Chabi hai to ek hi baar banegi, khali chabi par rok nahi
walletEntrySchema.index(
  { chabi: 1 },
  { unique: true, partialFilterExpression: { chabi: { $gt: '' } } }
);

module.exports = mongoose.models.WalletEntry ||
  mongoose.model('WalletEntry', walletEntrySchema);