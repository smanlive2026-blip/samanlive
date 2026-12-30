// LOCATION: server/models/delivery/DeliveryBoy.js - V2 - WALLET JODA - FULL CODE
// Naya common delivery system. Ek hi delivery system rahega.
// Account bante hi pending rahega, admin approve karega tabhi kaam milega.
// V2: walletBalance joda, warna wallet ka paisa save hi nahi hota tha.

const mongoose = require('mongoose');

const deliveryBoySchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },

  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, index: true },
  photo: { type: String, default: '' },

  // Kahan kaam karega. Request sirf usi sheher ki aayegi.
  city: { type: String, required: true, trim: true, index: true },
  area: { type: String, default: '', trim: true },
  address: { type: String, default: '', trim: true },

  vehicle: {
    type: String,
    enum: ['cycle', 'bike', 'scooty', 'auto', 'car'],
    default: 'bike'
  },
  vehicleNumber: { type: String, default: '', trim: true, uppercase: true },

  // pending = admin approve karega, active = kaam milega
  // band = admin ne roka, block = hamesha ke liye band
  status: {
    type: String,
    enum: ['pending', 'active', 'band', 'block'],
    default: 'pending',
    index: true
  },
  rejectWajah: { type: String, default: '' },

  // Online hai tabhi nayi request dikhegi
  online: { type: Boolean, default: false, index: true },
  lastSeenAt: { type: Date, default: null },

  // Abhi kahan hai, paas wale ko pehle request dene ke liye
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }
  },

  rating: { type: Number, default: 0 },
  totalRating: { type: Number, default: 0 },
  totalDelivery: { type: Number, default: 0 },
  totalEarning: { type: Number, default: 0 },
  // Wallet wali file yahin balance likhti hai
  walletBalance: { type: Number, default: 0 }
}, { timestamps: true });

deliveryBoySchema.index({ location: '2dsphere' });
deliveryBoySchema.index({ city: 1, status: 1, online: 1 });

// Sheher ke online delivery boy, jinhe nayi request dikhani hai
deliveryBoySchema.statics.onlineWale = async function (city) {
  return this.find({
    city: new RegExp('^' + String(city || '').trim() + '$', 'i'),
    status: 'active',
    online: true
  }).select('_id ownerId name phone vehicle').lean();
};

module.exports = mongoose.models.DeliveryPartner ||
  mongoose.model('DeliveryPartner', deliveryBoySchema);