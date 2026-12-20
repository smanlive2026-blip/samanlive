// LOCATION: server/models/myhome/Property.js - MY HOME GHAR + ROOM - V2
// V2: Ghar ke andar jitne room chahe utne. Har room ka apna daam, photo, nakse par jagah.
// RULE: Purana ek-room wala ghar bhi chalega, rooms khaali ho toh ghar hi room hai.
const mongoose = require('mongoose');

// ===== EK ROOM =====
const RoomSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },        // Room 1, Room 2
  size: { type: String, default: '', trim: true },           // 10x12
  floor: { type: Number, default: 0 },                        // 0 neeche, 1 pehli manzil
  pricePerNight: { type: Number, required: true },
  maxGuests: { type: Number, default: 2 },
  beds: { type: Number, default: 1 },
  bedType: { type: String, default: '', trim: true },        // Double, Single, 2 Single

  bathroom: { type: String, enum: ['attached','common','none'], default: 'common' },
  latrine: { type: String, enum: ['attached','common','with_bathroom','none'], default: 'common' },
  kitchen: { type: String, enum: ['own','common','none'], default: 'none' },

  amenities: [{ type: String }],                              // AC, Pankha, Cooler, TV, Geyser, Almari
  images: [{ type: String }],
  description: { type: String, default: '' },

  // NAKSE PAR JAGAH - 100 ke hisaab se, taaki har phone par sahi dikhe
  mapX: { type: Number, default: 5 },
  mapY: { type: Number, default: 5 },
  mapW: { type: Number, default: 42 },
  mapH: { type: Number, default: 30 },

  blockedDates: [{ type: String }],                          // Malik ne band ki hui date
  isActive: { type: Boolean, default: true }
}, { _id: true });

// ===== NAKSE KE BAAKI DABBE - Rasoi, Bathroom, Seedhi, Gate =====
const MapBoxSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },        // Rasoi, Bathroom, Seedhi, Gate, Aangan
  icon: { type: String, default: '⬜' },
  floor: { type: Number, default: 0 },
  mapX: { type: Number, default: 5 },
  mapY: { type: Number, default: 40 },
  mapW: { type: Number, default: 42 },
  mapH: { type: Number, default: 22 }
}, { _id: true });

// ===== GHAR =====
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

  images: [{ type: String }],                                 // Ghar ki photo, bahar se
  amenities: [{ type: String }],

  pricePerNight: { type: Number, required: true },            // Sabse saste room ka daam, list me dikhane ko
  maxGuests: { type: Number, default: 2 },
  rooms: { type: Number, default: 1 },                        // Purana wala, ginti ke liye
  beds: { type: Number, default: 1 },
  bathrooms: { type: Number, default: 1 },
  checkInTime: { type: String, default: '12:00 PM' },
  checkOutTime: { type: String, default: '11:00 AM' },

  // ===== NAYA V2 =====
  roomUnits: [RoomSchema],                                    // Asli room, jitne chahe
  mapBoxes: [MapBoxSchema],                                   // Rasoi, bathroom, seedhi, gate
  floors: { type: Number, default: 1 },                       // Kitni manzil
  ownerLivesHere: { type: Boolean, default: false },          // Malik ghar par rehta hai
  waterTiming: { type: String, default: '', trim: true },
  powerBackup: { type: Boolean, default: false },
  parking: { type: Boolean, default: false },
  gateCloseTime: { type: String, default: '', trim: true },

  blockedDates: [{ type: String }],
  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },

  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending', index: true },
  isActive: { type: Boolean, default: true },
  approvedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.models.MyHomeProperty || mongoose.model('MyHomeProperty', PropertySchema);