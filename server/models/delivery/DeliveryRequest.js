// LOCATION: server/models/delivery/DeliveryRequest.js - V2 - CUSTOMER TRACKING - FULL CODE
// Nearby Shop, Hotel, Service, My Home - sabki delivery request yahin aayegi.
// Request sheher ke online delivery boy ko dikhegi,
// jo pehle accept karega kaam uska ho jayega.
// V2: customerId joda, taaki customer ko apna order Delivery page par dikhe.

const mongoose = require('mongoose');

const deliveryRequestSchema = new mongoose.Schema({
  requestNo: { type: String, unique: true, index: true },

  // Kis business ne bheja
  businessType: {
    type: String,
    enum: ['shop', 'hotel', 'service', 'myhome', 'other'],
    required: true,
    index: true
  },
  businessId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  businessName: { type: String, default: '', trim: true },
  orderId: { type: String, default: '', trim: true, index: true },

  city: { type: String, required: true, trim: true, index: true },

  // Kahan se uthana hai
  pickup: {
    address: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },

  // Kahan dena hai, aur kis customer ka hai
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  customer: { type: String, required: true, trim: true },
  customerPhone: { type: String, required: true, trim: true, index: true },
  drop: {
    address: { type: String, default: '', trim: true },
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },

  items: { type: String, default: '', trim: true },
  note: { type: String, default: '', trim: true },
  distanceKm: { type: Number, default: 0 },

  // Paisa
  deliveryCharge: { type: Number, default: 0 },
  boyEarning: { type: Number, default: 0 },
  collectAmount: { type: Number, default: 0 },
  paymentMode: {
    type: String,
    enum: ['cod', 'online', 'paid'],
    default: 'cod'
  },

  // new = kisi ne nahi liya, accepted = boy ne liya
  // picked = saman utha liya, delivered = de diya, cancel = radd
  status: {
    type: String,
    enum: ['new', 'accepted', 'picked', 'delivered', 'cancel'],
    default: 'new',
    index: true
  },

  assignedBoy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryPartner',
    default: null,
    index: true
  },
  acceptedAt: { type: Date, default: null },
  pickedAt: { type: Date, default: null },
  deliveredAt: { type: Date, default: null },
  cancelWajah: { type: String, default: '' },

  // Customer ko diya gaya OTP, delivery pakki karne ke liye
  otp: { type: String, default: '', select: false }
}, { timestamps: true });

deliveryRequestSchema.index({ city: 1, status: 1, createdAt: -1 });

// Request number apne aap banega, jaise DEL482913
deliveryRequestSchema.pre('save', function (next) {
  if (!this.requestNo) {
    this.requestNo = 'DEL' + Date.now().toString().slice(-6) +
      Math.floor(10 + Math.random() * 90);
  }
  if (!this.otp) {
    this.otp = String(Math.floor(1000 + Math.random() * 9000));
  }
  next();
});

// Sheher ki nayi request, jo online delivery boy ko dikhengi
deliveryRequestSchema.statics.sheherKiNayi = async function (city) {
  return this.find({
    city: new RegExp('^' + String(city || '').trim() + '$', 'i'),
    status: 'new'
  }).sort({ createdAt: -1 }).limit(50).lean();
};

// Ek delivery boy ke apne kaam
deliveryRequestSchema.statics.mereKaam = async function (boyId, status) {
  const q = { assignedBoy: boyId };
  if (status) q.status = status;
  return this.find(q).sort({ createdAt: -1 }).limit(100).lean();
};

// Customer ke apne order, Delivery page par flow dikhane ke liye
deliveryRequestSchema.statics.customerKeOrder = async function (customerId, phone) {
  const or = [];
  if (customerId) or.push({ customerId });
  if (phone) or.push({ customerPhone: phone });
  if (!or.length) return [];
  return this.find({ $or: or })
    .populate('assignedBoy', 'name phone vehicle vehicleNumber photo')
    .sort({ createdAt: -1 })
    .limit(50)
    .select('+otp')
    .lean();
};

module.exports = mongoose.models.DeliveryRequest ||
  mongoose.model('DeliveryRequest', deliveryRequestSchema);