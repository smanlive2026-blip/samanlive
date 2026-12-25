// LOCATION: server/models/hotel/FoodOrder.js - V5 HOTEL SYSTEM - AUTOMATIC MY BILLS - FULL CODE
// V5: Payment confirm / Served / Bill / Final payment par automatic bill banega
// Bill customer ke profile wale My Bills me save hoga
// FLOW: Customer Order -> Owner Accept -> Direct UPI QR -> Customer Payment Claim
//       -> Owner Confirm -> Automatic Bill + Kitchen KOT
//       -> Ready -> Served -> Automatic Bill -> Payment -> Complete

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
  billGeneratedAt: { type: Date, default: null },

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

  paymentMethodDetail: {
    type: String,
    enum: ['direct-upi', 'cash', 'card', 'gateway', ''],
    default: ''
  },

  paymentClaimStatus: {
    type: String,
    enum: ['none', 'claimed', 'confirmed', 'rejected'],
    default: 'none',
    index: true
  },

  paymentClaimedAt: { type: Date, default: null },
  paymentClaimAmount: { type: Number, default: 0 },

  paymentUtr: {
    type: String,
    trim: true,
    uppercase: true,
    default: undefined,
    unique: true,
    sparse: true,
    index: true
  },

  paymentQrExpiresAt: { type: Date, default: null },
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

function billBannaChahiye(order) {
  if (!order.totalAmount || order.totalAmount <= 0) return false;
  if (['rejected', 'cancel'].includes(order.status)) return false;

  // Payment poora mil gaya
  if (order.paidAmount >= order.totalAmount) return true;

  // Khana serve ho gaya, ab automatic bill
  if (order.status === 'served') return true;

  // Bill manga gaya ya order complete ho gaya
  if (['bill-bana', 'complete'].includes(order.status)) return true;

  // Udhaar par bill turant banna chahiye
  if (order.paymentStatus === 'udhaar') return true;

  return false;
}

// Bill calculation aur automatic bill number
foodOrderSchema.pre('save', async function () {
  this.subTotal = this.items
    .filter(item => item.kotStatus !== 'cancel')
    .reduce((sum, item) => sum + (item.price * item.qty), 0);

  const taxable = Math.max(0, this.subTotal - this.discount);

  this.gstAmount = Math.round(taxable * this.gstPercent / 100);
  this.totalAmount = taxable + this.gstAmount + this.deliveryCharge;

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

  // Automatic bill number
  if (billBannaChahiye(this) && !this.billNo) {
    const aaj = new Date();
    aaj.setHours(0, 0, 0, 0);

    const FoodOrder = mongoose.model('FoodOrder');

    this.billNo = await FoodOrder.countDocuments({
      hotelId: this.hotelId,
      createdAt: { $gte: aaj },
      billNo: { $gt: 0 },
      _id: { $ne: this._id }
    }) + 1;

    this.billGeneratedAt = new Date();
  }

  if (this.billNo && !this.billGeneratedAt) {
    this.billGeneratedAt = new Date();
  }
});

// Order save hote hi bill ki copy customer ke My Bills me
foodOrderSchema.post('save', async function (order) {
  try {
    if (!order.billNo) return;
    if (['rejected', 'cancel'].includes(order.status)) return;

    const phone = String(order.customer?.phone || '')
      .replace(/\D/g, '')
      .slice(-10);

    // Customer ka mobile nahi hai to bill account se jud nahi payega
    if (phone.length !== 10) return;

    const Hotel = mongoose.model('Hotel');
    const hotel = await Hotel.findById(order.hotelId).lean();
    if (!hotel) return;

    const { saveCustomerBill } = require('../../utils/customerBill');

    const address = [
      hotel.address?.line1,
      hotel.address?.city,
      hotel.address?.pincode
    ].filter(Boolean).join(', ');

    const paid = order.paidAmount >= order.totalAmount;

    await saveCustomerBill({
      userId: order.customerId || null,
      customerName: order.customer?.name || '',
      customerPhone: phone,

      sourceType: 'hotel',
      sourceId: String(order._id),
      sourceLabel: hotel.mode || 'Hotel',

      businessId: String(hotel._id),
      businessName: hotel.hotelName,
      businessPhone: hotel.phone || '',
      businessAddress: address,
      businessLogo: hotel.logo || hotel.banner || '',
      gstNo: hotel.gstNo || '',
      fssaiNo: hotel.fssaiNo || '',

      billNo: String(order.billNo),
      orderNo: order.orderNo,
      tableNo: order.tableNo || '',

      items: order.items
        .filter(item => item.kotStatus !== 'cancel')
        .map(item => ({
          name: item.name + (item.size === 'half' ? ' (Half)' : ''),
          qty: item.qty,
          rate: item.price,
          amount: item.price * item.qty,
          note: item.note || ''
        })),

      subTotal: order.subTotal,
      discount: order.discount,
      gstPercent: order.gstPercent,
      gstAmount: order.gstAmount,
      deliveryCharge: order.deliveryCharge,
      totalAmount: order.totalAmount,
      paidAmount: order.paidAmount,

      paymentMode: order.paymentMode || '',
      paymentStatus:
        order.paymentStatus === 'udhaar'
          ? 'udhaar'
          : paid
            ? 'paid'
            : order.paidAmount > 0
              ? 'partial'
              : 'pending',

      paymentReference:
        order.paymentReference || order.paymentUtr || '',
      paymentAt: order.paymentAt || null,

      billStatus:
        order.paymentStatus === 'udhaar'
          ? 'generated'
          : paid
            ? 'paid'
            : order.paidAmount > 0
              ? 'partial'
              : 'generated',

      issuedAt: order.billGeneratedAt || new Date(),
      completedAt: order.completedAt || null,
      note: order.note || '',

      meta: {
        hotelId: String(order.hotelId),
        orderType: order.orderType,
        orderStatus: order.status,
        paymentTiming: order.paymentTiming,
        customerAddress: order.customer?.address || ''
      }
    });
  } catch (error) {
    // My Bills me save fail ho to order/payment nahi rukna chahiye
    console.error('Hotel bill My Bills me save nahi hua:', error.message);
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