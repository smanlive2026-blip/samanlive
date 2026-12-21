// LOCATION: server/models/myhome/Booking.js - MY HOME BOOKING - V3
// V2: Kaunsa room book hua ye bhi likha jayega, taaki baaki room bik sakein
// V3 FIX: pre('save') me next wala purana tareeka naye Mongoose me band hai,
//         usi se "next is not function" aata tha aur booking banti hi nahi thi.
const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  bookingCode: { type: String, unique: true, index: true },
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'MyHomeProperty', required: true, index: true },
  propertyTitle: { type: String, default: '' },
  propertyImage: { type: String, default: '' },
  city: { type: String, default: '' },
  area: { type: String, default: '' },

  // ===== KAUNSA ROOM =====
  roomId: { type: String, default: '', index: true },   // Ghar ke andar wale room ki id
  roomName: { type: String, default: '' },              // Room 2 - malik ko dikhane ko

  ownerName: { type: String, default: '' },
  ownerPhone: { type: String, required: true, index: true },
  guestName: { type: String, required: true },
  guestPhone: { type: String, required: true, index: true },
  guests: { type: Number, default: 1 },
  note: { type: String, default: '' },

  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  nights: { type: Number, required: true },

  pricePerNight: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  commissionPercent: { type: Number, default: 10 },
  commissionAmount: { type: Number, default: 0 },
  ownerAmount: { type: Number, default: 0 },
  payMode: { type: String, enum: ['advance','at_property'], default: 'advance' },
  advanceAmount: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },
  refundAmount: { type: Number, default: 0 },

  status: { type: String, enum: ['pending','confirmed','rejected','cancelled','completed'], default: 'pending', index: true },
  decidedAt: { type: Date },
  cancelledAt: { type: Date }
}, { timestamps: true });

// Booking ka number yahin banega. next nahi hai, kaam khatam matlab aage badho.
BookingSchema.pre('save', function(){
  if(!this.bookingCode){
    this.bookingCode = 'MH' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);
  }
});

module.exports = mongoose.models.MyHomeBooking || mongoose.model('MyHomeBooking', BookingSchema);