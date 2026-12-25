// LOCATION: server/models/hotel/FoodOrder.js - V7 HOTEL SYSTEM - ROOM SERVICE + AUTO COMPLETE + AUTO MY BILLS - FULL CODE
// V7: Room service ka khana guest ke checkout bill me automatic judega
// V7: Room bill me juda khana alag se My Bills me duplicate nahi jayega
// Payment done + Served = Order automatic complete
// Payment baki + Served = Automatic bill-bana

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
    enum: ['table', 'parcel', 'online', 'delivery', 'room'],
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

  // Room Service
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HotelRoom',
    default: null,
    index: true
  },

  roomNo: {
    type: String,
    default: '',
    trim: true,
    uppercase: true
  },

  roomBookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RoomBooking',
    default: null,
    index: true
  },

  // True = khana ka paisa checkout bill me judega
  // False = guest khana ka paisa alag se dega
  roomBillMeJudega: {
    type: Boolean,
    default: false
  },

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

  customerUniversalId: {
    type: String,
    default: '',
    trim: true,
    uppercase: true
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

function roomBillWala(order) {
  return order.orderType === 'room' &&
    order.roomBillMeJudega &&
    order.roomBookingId;
}

function billBannaChahiye(order) {
  if (!order.totalAmount || order.totalAmount <= 0) return false;
  if (['rejected', 'cancel'].includes(order.status)) return false;

  // Room bill me juda khana checkout bill me jayega
  // Iska alag bill number aur alag My Bills copy nahi banegi
  if (roomBillWala(order) && !paymentPoora(order)) {
    return false;
  }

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

  if (this.roomNo) {
    this.roomNo = String(this.roomNo).trim().toUpperCase();
  }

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

  // Room service: khana room me pahuch gaya
  // Paisa checkout par milega, isliye order complete
  // lekin payment udhaar rahega
  if (
    this.status === 'served' &&
    roomBillWala(this) &&
    !paymentPoora(this)
  ) {
    this.paymentMode = 'udhaar';
    this.paymentStatus = 'udhaar';
    this.status = 'complete';
  }

  // Khana served + payment done = automatic complete
  if (
    ['served', 'bill-bana'].includes(this.status) &&
    paymentPoora(this)
  ) {
    this.status = 'complete';
  }

  // Khana served + payment baki = automatic bill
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

async function roomBillSync(order) {
  if (!roomBillWala(order)) return;

  const RoomBooking = mongoose.models.RoomBooking;
  if (!RoomBooking) return;

  const FoodOrder = mongoose.model('FoodOrder');

  const roomOrders = await FoodOrder.find({
    roomBookingId: order.roomBookingId,
    orderType: 'room',
    roomBillMeJudega: true,
    status: { $nin: ['rejected', 'cancel'] }
  }).lean();

  // Guest ne khana ka kuch paisa alag diya hai
  // to sirf baki paisa checkout bill me judega
  const foodAmount = roomOrders.reduce((sum, foodOrder) => {
    return sum + Math.max(
      0,
      Number(foodOrder.totalAmount || 0) -
      Number(foodOrder.paidAmount || 0)
    );
  }, 0);

  const booking = await RoomBooking.findById(order.roomBookingId);
  if (!booking) return;

  // Checkout ho chuke guest ka purana bill nahi badalna
  if (booking.status === 'check-out') return;

  booking.foodAmount = foodAmount;

  const orderIds = roomOrders.map(foodOrder => foodOrder._id);
  booking.foodOrderIds = orderIds;

  await booking.save();
}

foodOrderSchema.post('save', async function (order) {
  try {
    // Room service ka khana guest bill me jodo
    await roomBillSync(order);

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
      tableNo: order.orderType === 'room'
        ? 'Room ' + (order.roomNo || '')
        : order.tableNo || '',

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
        roomId: order.roomId ? String(order.roomId) : '',
        roomNo: order.roomNo || '',
        roomBookingId: order.roomBookingId
          ? String(order.roomBookingId)
          : '',
        roomBillMeJudega: !!order.roomBillMeJudega,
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
foodOrderSchema.index({
  roomBookingId: 1,
  status: 1,
  createdAt: -1
});

module.exports =
  mongoose.models.FoodOrder ||
  mongoose.model('FoodOrder', foodOrderSchema);