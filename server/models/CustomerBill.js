// LOCATION: server/models/CustomerBill.js - V1 COMMON MY BILLS - FULL CODE
// Hotel, Shop, My Home, Hospital sabke bill ki ek copy yahan save hogi
// Customer profile ke "My Bills" me yahi bill kagaj jaisa dikhega
// Bill ka snapshot save hoga, taaki baad me hotel/shop ka naam ya price
// badal jaye to purana bill na badle

const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  qty: { type: Number, default: 1 },
  unit: { type: String, default: '' },
  rate: { type: Number, default: 0 },
  amount: { type: Number, default: 0 },
  note: { type: String, default: '' }
}, { _id: false });

const customerBillSchema = new mongoose.Schema({
  // Customer ki pehchan
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },

  customerName: { type: String, default: '', trim: true },

  customerPhone: {
    type: String,
    required: true,
    trim: true,
    index: true,
    set: value => String(value || '').replace(/\D/g, '').slice(-10)
  },

  // Bill kahan se aaya
  sourceType: {
    type: String,
    enum: [
      'hotel',
      'shop',
      'myhome',
      'hospital',
      'clinic',
      'medical',
      'lab',
      'ambulance',
      'doctor',
      'other'
    ],
    required: true,
    index: true
  },

  sourceId: {
    type: String,
    required: true,
    trim: true,
    index: true
  },

  sourceLabel: { type: String, default: '' },

  // Business ki us samay ki jaankari
  businessId: { type: String, default: '' },
  businessName: { type: String, required: true, trim: true },
  businessPhone: { type: String, default: '' },
  businessAddress: { type: String, default: '' },
  businessLogo: { type: String, default: '' },
  gstNo: { type: String, default: '' },
  fssaiNo: { type: String, default: '' },

  // Bill ki pehchan
  billNo: { type: String, required: true, trim: true },
  orderNo: { type: String, default: '' },
  tableNo: { type: String, default: '' },
  roomNo: { type: String, default: '' },

  items: [billItemSchema],

  subTotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  gstPercent: { type: Number, default: 0 },
  gstAmount: { type: Number, default: 0 },
  deliveryCharge: { type: Number, default: 0 },
  otherCharge: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  dueAmount: { type: Number, default: 0 },

  paymentMode: {
    type: String,
    enum: ['cash', 'upi', 'card', 'udhaar', 'online', 'wallet', ''],
    default: ''
  },

  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'udhaar', 'cancel', 'refunded'],
    default: 'pending',
    index: true
  },

  paymentReference: { type: String, default: '' },
  paymentAt: { type: Date, default: null },

  billStatus: {
    type: String,
    enum: ['generated', 'paid', 'partial', 'cancel'],
    default: 'generated',
    index: true
  },

  issuedAt: { type: Date, default: Date.now, index: true },
  completedAt: { type: Date, default: null },

  note: { type: String, default: '' },

  // Source ke hisaab se extra jaankari
  // Hotel: table, order type
  // My Home: check-in, check-out, nights
  // Hospital: patient, doctor, token
  meta: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { timestamps: true });

// Ek hi order ka bill dobara save nahi hoga, purana wala update hoga
customerBillSchema.index(
  { sourceType: 1, sourceId: 1 },
  { unique: true }
);

customerBillSchema.index({
  customerPhone: 1,
  issuedAt: -1
});

customerBillSchema.index({
  userId: 1,
  issuedAt: -1
});

customerBillSchema.pre('save', function () {
  this.customerPhone =
    String(this.customerPhone || '').replace(/\D/g, '').slice(-10);

  this.dueAmount = Math.max(
    0,
    Number(this.totalAmount || 0) - Number(this.paidAmount || 0)
  );

  if (this.billStatus !== 'cancel') {
    if (this.dueAmount <= 0 && this.totalAmount > 0) {
      this.billStatus = 'paid';
      this.paymentStatus = 'paid';
      if (!this.paymentAt) this.paymentAt = new Date();
    } else if (this.paidAmount > 0) {
      this.billStatus = 'partial';
      this.paymentStatus = 'partial';
    }
  }
});

module.exports =
  mongoose.models.CustomerBill ||
  mongoose.model('CustomerBill', customerBillSchema);