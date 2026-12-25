// LOCATION: server/models/hotel/FoodOrder.js - V6 HOTEL SYSTEM - AUTO COMPLETE + AUTO MY BILLS - FULL CODE
// V6: Payment done + Served = Order automatic complete + Table automatic khali
// V6: Payment baki + Served = Automatic bill-bana, customer ko payment QR milega
// V6: Owner bill edit kare to customer ke My Bills me wahi bill update hoga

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
  billUpdatedAt: { type: Date, default: null },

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

function paymentPoora(order) {
  return order.totalAmount > 0 &&
    order.paidAmount >= order.totalAmount;
}

function billBannaChahiye(order) {
  if (!order.totalAmount || order.totalAmount <= 0) return false;
  if (['rejected', 'cancel'].includes(order.status)) return false;

  if (paymentPoora(order)) return true;
  if (['served', 'bill-bana', 'complete'].includes(order.status)) return true;
  if (order.paymentStatus === 'udhaar') return true;

  return false;
}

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

    if (!this.paymentUtr) this.paymentUtr = undefined;
  }

  if (
    this.paidAmount > 0 &&
    this.paidAmount < this.totalAmount &&
    !['udhaar', 'cancel'].includes(this.paymentStatus)
  ) {
    this.paymentStatus = 'partial';
  }

  if (paymentPoora(this) && this.paymentStatus !== 'cancel') {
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

  // Khana served + payment done = automatic complete
  // Manual bill ya manual complete dabane ki zarurat nahi
  if (
    ['served', 'bill-bana'].includes(this.status) &&
    paymentPoora(this)
  ) {
    this.status = 'complete';
  }

  // Khana served + payment baki = automatic bill
  // Customer ko bill ke saath payment QR milega
  if (
    this.status === 'served' &&
    !paymentPoora(this) &&
    this.paymentStatus !== 'udhaar'
  ) {
    this.status = 'bill-bana';
  }

  if (this.status === 'complete' && !this.completedAt) {
    this.completedAt = new Date();
  }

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

  if (this.billNo) {
    if (!this.billGeneratedAt) this.billGeneratedAt = new Date();
    this.billUpdatedAt = new Date();
  }
});

foodOrderSchema.post('save', async function (order) {
  try {
    // Order complete hote hi table automatic khali
    if (order.status === 'complete' && order.tableId) {
      const HotelTable = mongoose.model('HotelTable');

      await HotelTable.findOneAndUpdate(
        {
          _id: order.tableId,
          currentOrderId: order._id
        },
        {
          status: 'khali',
          currentOrderId: null,
          waiterId: null,
          bookedFor: { name: '', phone: '', time: null }
        }
      );
    }

    if (!order.billNo) return;

    const phone = String(order.customer?.phone || '')
      .replace(/\D/g, '')
      .slice(-10);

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

    const paid = paymentPoora(order);
    const cancel = ['rejected', 'cancel'].includes(order.status);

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
      paymentStatus: cancel
        ? 'cancel'
        : order.paymentStatus === 'udhaar'
          ? 'udhaar'
          : paid
            ? 'paid'
            : order.paidAmount > 0
              ? 'partial'
              : 'pending',

      paymentReference:
        order.paymentReference || order.paymentUtr || '',
      paymentAt: order.paymentAt || null,

      billStatus: cancel
        ? 'cancel'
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
        customerAddress: order.customer?.address || '',
        billUpdatedAt: order.billUpdatedAt || new Date()
      }
    });
  } catch (error) {
    console.error('Hotel bill update error:', error.message);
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