// LOCATION: server/models/hotel/FoodOrder.js - V4 HOTEL SYSTEM - DIRECT UPI PAYMENT - FULL CODE
// FLOW: Customer Order -> Owner Accept -> Direct UPI QR -> Customer Payment
//       -> Owner Soundbox/Bank Alert Dekhkar Confirm -> Kitchen KOT
//       -> Ready -> Served -> Bill -> Complete

const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    default: null
  },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  qty: { type: Number, default: 1, min: 1 },
  size: {
    type: String,
    enum: ['half', 'full'],
    default: 'full'
  },
  note: { type: String, default: '' },
  kotStatus: {
    type: String,
    enum: ['pending', 'bann-raha', 'ready', 'served', 'cancel'],
    default: 'pending'
  }
}, { _id: true });

const foodOrderSchema = new mongoose.Schema({
  hotelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hotel',
    required: true,
    index: true
  },

  orderNo: {
    type: String,
    unique: true,
    index: true,
    default: function () {
      return 'FO-' + Date.now() + '-' +
        Math.random().toString(36).substr(2, 4).toUpperCase();
    }
  },

  billNo: { type: Number, default: 0 },

  orderType: {
    type: String,
    enum: ['table', 'parcel', 'online', 'delivery'],
    default: 'table',
    index: true
  },

  orderSource: {
    type: String,
    enum: ['customer', 'owner'],
    default: 'owner',
    index: true
  },

  tableId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HotelTable',
    default: null
  },

  tableNo: { type: String, default: '' },

  customer: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' }
  },

  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  items: [orderItemSchema],

  subTotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  gstPercent: { type: Number, default: 5 },
  gstAmount: { type: Number, default: 0 },
  deliveryCharge: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },

  paymentTiming: {
    type: String,
    enum: ['pay-first', 'pay-later'],
    default: 'pay-later'
  },

  paymentMode: {
    type: String,
    enum: ['cash', 'upi', 'card', 'udhaar', 'online', ''],
    default: ''
  },

  paymentStatus: {
    type: String,
    enum: [
      'pending',
      'partial',
      'paid',
      'udhaar',
      'cancel',
      'refund-pending',
      'refunded'
    ],
    default: 'pending',
    index: true
  },

  paidAmount: { type: Number, default: 0 },
  paymentAt: { type: Date, default: null },
  paymentReference: { type: String, default: '' },

  // Direct UPI payment ki jaankari
  paymentMethodDetail: {
    type: String,
    enum: ['direct-upi', 'cash', 'card', 'gateway', ''],
    default: ''
  },

  // Customer ne kaha ki payment kar diya hai
  // Ye final proof nahi hai, owner confirm karega tab Paid hoga
  paymentClaimStatus: {
    type: String,
    enum: ['none', 'claimed', 'confirmed', 'rejected'],
    default: 'none',
    index: true
  },

  paymentClaimedAt: { type: Date, default: null },
  paymentClaimAmount: { type: Number, default: 0 },

  // UTR/reference number ek hi order me use hoga
  paymentUtr: {
    type: String,
    trim: true,
    uppercase: true,
    default: undefined,
    unique: true,
    sparse: true,
    index: true
  },

  // Har order ka QR kab expire hoga
  paymentQrExpiresAt: { type: Date, default: null },

  // Owner ne soundbox/bank alert dekhkar kab confirm kiya
  paymentConfirmedAt: { type: Date, default: null },
  paymentConfirmedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  paymentRejectReason: { type: String, default: '' },

  status: {
    type: String,
    enum: [
      'pending-approval',
      'payment-pending',
      'khula',
      'kot-gaya',
      'ready',
      'served',
      'bill-bana',
      'complete',
      'rejected',
      'cancel'
    ],
    default: 'khula',
    index: true
  },

  acceptedAt: { type: Date, default: null },
  rejectedAt: { type: Date, default: null },
  rejectReason: { type: String, default: '' },

  kotAt: { type: Date, default: null },
  readyAt: { type: Date, default: null },
  servedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },

  waiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HotelStaff',
    default: null
  },

  cashierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  note: { type: String, default: '' }
}, { timestamps: true });

// Bill calculation automatic rahega
foodOrderSchema.pre('save', function () {
  this.subTotal = this.items
    .filter(item => item.kotStatus !== 'cancel')
    .reduce((sum, item) => sum + (item.price * item.qty), 0);

  const taxable = Math.max(0, this.subTotal - this.discount);

  this.gstAmount = Math.round(taxable * this.gstPercent / 100);
  this.totalAmount = taxable + this.gstAmount + this.deliveryCharge;

  // UTR saaf karke rakho
  if (this.paymentUtr) {
    this.paymentUtr = String(this.paymentUtr)
      .replace(/\s+/g, '')
      .trim()
      .toUpperCase();

    if (!this.paymentUtr) {
      this.paymentUtr = undefined;
    }
  }

  if (
    this.paidAmount > 0 &&
    this.paidAmount < this.totalAmount &&
    !['udhaar', 'cancel'].includes(this.paymentStatus)
  ) {
    this.paymentStatus = 'partial';
  }

  if (
    this.totalAmount > 0 &&
    this.paidAmount >= this.totalAmount &&
    this.paymentStatus !== 'cancel'
  ) {
    this.paymentStatus = 'paid';
    if (!this.paymentAt) this.paymentAt = new Date();
  }

  if (this.status === 'kot-gaya' && !this.kotAt) {
    this.kotAt = new Date();
  }

  if (this.status === 'ready' && !this.readyAt) {
    this.readyAt = new Date();
  }

  if (this.status === 'served' && !this.servedAt) {
    this.servedAt = new Date();
  }

  if (this.status === 'complete' && !this.completedAt) {
    this.completedAt = new Date();
  }
});

foodOrderSchema.virtual('bakiAmount').get(function () {
  return Math.max(0, this.totalAmount - this.paidAmount);
});

foodOrderSchema.index({ hotelId: 1, createdAt: -1 });
foodOrderSchema.index({ hotelId: 1, status: 1, createdAt: 1 });
foodOrderSchema.index({
  hotelId: 1,
  paymentClaimStatus: 1,
  paymentClaimedAt: -1
});

module.exports =
  mongoose.models.FoodOrder ||
  mongoose.model('FoodOrder', foodOrderSchema);