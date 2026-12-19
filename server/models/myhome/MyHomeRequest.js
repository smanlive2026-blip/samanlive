// LOCATION: server/models/myhome/MyHomeRequest.js - MY HOME REQUEST - V1
const mongoose = require('mongoose');

const MyHomeRequestSchema = new mongoose.Schema({
  ownerName: { type: String, required: true, trim: true },
  ownerPhone: { type: String, required: true, index: true },
  type: { type: String, enum: ['room','flat','pg','hotel'], default: 'room' },
  title: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  area: { type: String, default: '', trim: true },
  address: { type: String, default: '', trim: true },
  pricePerNight: { type: Number, required: true },
  maxGuests: { type: Number, default: 2 },
  message: { type: String, default: '' },
  documents: [{
    label: { type: String, default: 'Document' },
    name: { type: String, default: '' },
    url: { type: String, default: '' }
  }],
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending', index: true },
  adminNote: { type: String, default: '' },
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'MyHomeProperty' },
  decidedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.models.MyHomeRequest || mongoose.model('MyHomeRequest', MyHomeRequestSchema);