// LOCATION: server/models/hotel/HotelRoom.js - V1 HOTEL SYSTEM - ROOM MAP - FULL CODE
// Sirf Hotel mode ke liye
// Room status: khali, bhara, safai, booked, band

const mongoose = require('mongoose');

const hotelRoomSchema = new mongoose.Schema({
  hotelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hotel',
    required: true,
    index: true
  },

  roomNo: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },

  floor: {
    type: String,
    default: 'Ground Floor',
    trim: true
  },

  roomType: {
    type: String,
    enum: [
      'single',
      'double',
      'family',
      'deluxe',
      'suite',
      'dormitory',
      'other'
    ],
    default: 'double'
  },

  bedType: {
    type: String,
    enum: [
      'single-bed',
      'double-bed',
      'twin-bed',
      'family-bed',
      'bunk-bed',
      'other'
    ],
    default: 'double-bed'
  },

  capacity: {
    type: Number,
    default: 2,
    min: 1,
    max: 20
  },

  pricePerNight: {
    type: Number,
    default: 0,
    min: 0
  },

  extraPersonCharge: {
    type: Number,
    default: 0,
    min: 0
  },

  ac: {
    type: Boolean,
    default: false
  },

  amenities: [{
    type: String,
    trim: true
  }],

  photos: [{
    type: String,
    trim: true
  }],

  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: 500
  },

  status: {
    type: String,
    enum: [
      'khali',
      'bhara',
      'safai',
      'booked',
      'band'
    ],
    default: 'khali',
    index: true
  },

  isLive: {
    type: Boolean,
    default: true
  },

  currentBookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RoomBooking',
    default: null
  },

  // Dashboard par turant dikhane ke liye guest ka chhota snapshot
  currentGuest: {
    name: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    checkInAt: { type: Date, default: null },
    checkOutAt: { type: Date, default: null }
  },

  housekeepingNote: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },

  lastCleanedAt: {
    type: Date,
    default: null
  },

  sortOrder: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

// Ek hotel me ek room number ek hi baar hoga
hotelRoomSchema.index(
  { hotelId: 1, roomNo: 1 },
  { unique: true }
);

hotelRoomSchema.index({
  hotelId: 1,
  status: 1,
  floor: 1,
  sortOrder: 1
});

hotelRoomSchema.pre('save', function () {
  this.roomNo = String(this.roomNo || '')
    .trim()
    .toUpperCase();

  if (this.currentGuest?.phone) {
    this.currentGuest.phone = String(this.currentGuest.phone)
      .replace(/\D/g, '')
      .slice(-10);
  }

  // Guest checkout ho gaya aur room khali mark hua
  // to purana guest snapshot saaf kar do
  if (['khali', 'safai', 'band'].includes(this.status)) {
    this.currentBookingId = null;
    this.currentGuest = {
      name: '',
      phone: '',
      checkInAt: null,
      checkOutAt: null
    };
  }
});

module.exports =
  mongoose.models.HotelRoom ||
  mongoose.model('HotelRoom', hotelRoomSchema);