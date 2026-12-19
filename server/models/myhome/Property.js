// LOCATION: server/models/myhome/Property.js - MY HOME ROOM - V1
const mongoose = require('mongoose');

const PropertySchema = new mongoose.Schema({
  ownerName: { type: String, required: true, trim: true },
  ownerPhone: { type: String, required: true, index: true },
  ownerVerified: { type: Boolean, default: false },

  type: { type: String, enum: ['room','flat','pg','hotel'], default: 'room' },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  city: { type: String, required: true, trim: true, index: true },
  area: { type: String, default: '', trim: true },
  address: { type: String, default: '', trim: true },

  images: [{ type: String }],
  amenities: [{ type: String }],

  pricePerNight: { type: Number, required: true },
  maxGuests: { type: Number, default: 2 },
  rooms: { type: Number, default: 1 },
  beds: { type: Number, default: 1 },
  bathrooms: { type: Number, default: 1 },
  checkInTime: { type: String, default: '12:00 PM' },
  checkOutTime: { type: String, default: '11:00 AM' },

  blockedDates: [{ type: String }],
  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },

  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending', index: true },
  isActive: { type: Boolean, default: true },
  approvedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.models.MyHomeProperty || mongoose.model('MyHomeProperty', PropertySchema);