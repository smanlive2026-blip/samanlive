// LOCATION: server/models/hotel/RoomBooking.js - V2 HOTEL SYSTEM - ADVANCE PAYMENT + EARLY CHECKOUT - FULL CODE
// Guest booking, advance demand, customer UPI payment claim, room charge, khana charge aur final bill
// V2: Owner advance mangega, customer UPI pay karega, owner confirm karega
// V2: Customer beech me kabhi bhi early checkout request bhej sakega
// Customer ki asli pehchan customerUserId hogi, mobile sirf contact hoga

const mongoose = require('mongoose');

function phoneSaaf(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

const roomBookingSchema = new mongoose.Schema({
  hotelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hotel',
    required: true,
    index: true
  },

  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HotelRoom',
    required: true,
    index: true
  },

  roomNo: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },

  bookingNo: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    index: true
  },

  // Universal Account ID system
  customerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },

  customerUniversalId: {
    type: String,
    default: '',
    trim: true,
    uppercase: true,
    index: true
  },

  guest: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      set: phoneSaaf
    },
    email: {
      type: String,
      default: '',
      trim: true,
      lowercase: true
    },
    address: {
      type: String,
      default: '',
      trim: true
    },
    city: {
      type: String,
      default: '',
      trim: true
    },

    // Poora ID number save nahi karna hai
    // Sirf ID type aur last 4 digit
    idProofType: {
      type: String,
      enum: [
        'aadhaar',
        'driving-licence',
        'voter-id',
        'passport',
        'other',
        ''
      ],
      default: ''
    },
    idProofLast4: {
      type: String,
      default: '',
      trim: true,
      maxlength: 4
    }
  },

  totalGuests: {
    type: Number,
    default: 1,
    min: 1,
    max: 20
  },

  children: {
    type: Number,
    default: 0,
    min: 0,
    max: 10
  },

  checkInDate: {
    type: Date,
    required: true,
    index: true
  },

  checkOutDate: {
    type: Date,
    required: true,
    index: true
  },

  // Customer ne pehle kab tak booking ki thi
  // Early checkout par asli checkOutDate badal sakti hai,
  // lekin purani date yahan safe rahegi
  originalCheckOutDate: {
    type: Date,
    default: null
  },

  actualCheckInAt: {
    type: Date,
    default: null
  },

  actualCheckOutAt: {
    type: Date,
    default: null
  },

  nights: {
    type: Number,
    default: 1,
    min: 1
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

  roomAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  foodAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  otherCharge: {
    type: Number,
    default: 0,
    min: 0
  },

  discount: {
    type: Number,
    default: 0,
    min: 0
  },

  gstPercent: {
    type: Number,
    default: 0,
    min: 0
  },

  gstAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  totalAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  // Owner ne customer se kitna advance manga hai
  // Ye paid nahi hai, sirf demand hai
  advanceDemandAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  advanceDemandAt: {
    type: Date,
    default: null
  },

  advanceDemandNote: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },

  // Customer ka advance payment owner ne confirm kar diya,
  // tabhi ye amount yahan aayega
  advanceAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  paidAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  dueAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  paymentMode: {
    type: String,
    enum: ['cash', 'upi', 'card', 'online', 'udhaar', ''],
    default: ''
  },

  paymentStatus: {
    type: String,
    enum: [
      'pending',
      'advance-pending',
      'advance-claimed',
      'partial',
      'paid',
      'udhaar',
      'refund-pending',
      'refunded',
      'cancel'
    ],
    default: 'pending',
    index: true
  },

  paymentReference: {
    type: String,
    default: '',
    trim: true
  },

  // Customer UPI payment karke bolega: Maine payment kar diya
  paymentClaimStatus: {
    type: String,
    enum: ['none', 'claimed', 'confirmed', 'rejected'],
    default: 'none',
    index: true
  },

  paymentClaimAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  paymentClaimedAt: {
    type: Date,
    default: null
  },

  paymentUtr: {
    type: String,
    default: '',
    trim: true,
    maxlength: 50
  },

  paymentRejectReason: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },

  paymentQrExpiresAt: {
    type: Date,
    default: null
  },

  // Customer beech me kabhi bhi checkout mang sakta hai
  earlyCheckoutStatus: {
    type: String,
    enum: ['none', 'requested', 'approved', 'rejected', 'completed'],
    default: 'none',
    index: true
  },

  earlyCheckoutRequestedAt: {
    type: Date,
    default: null
  },

  // Customer kab room chhodna chahta hai
  earlyCheckoutAt: {
    type: Date,
    default: null
  },

  earlyCheckoutReason: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },

  earlyCheckoutOwnerNote: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },

  // Request ke samay bill kitna ban raha tha
  earlyCheckoutBillAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  earlyCheckoutDueAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  status: {
    type: String,
    enum: [
      'pending',
      'confirm',
      'check-in',
      'check-out',
      'cancel',
      'no-show'
    ],
    default: 'confirm',
    index: true
  },

  source: {
    type: String,
    enum: [
      'owner',
      'customer',
      'walk-in',
      'phone',
      'online'
    ],
    default: 'owner'
  },

  // Room service ke food order yahan judenge
  foodOrderIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodOrder'
  }],

  billNo: {
    type: Number,
    default: 0
  },

  billGeneratedAt: {
    type: Date,
    default: null
  },

  note: {
    type: String,
    default: '',
    trim: true,
    maxlength: 500
  },

  cancelReason: {
    type: String,
    default: '',
    trim: true,
    maxlength: 300
  },

  createdByUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  checkInByUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  checkOutByUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, { timestamps: true });

// Ek hotel me booking number dobara nahi hoga
roomBookingSchema.index(
  { hotelId: 1, bookingNo: 1 },
  { unique: true }
);

roomBookingSchema.index({
  hotelId: 1,
  status: 1,
  checkInDate: 1
});

roomBookingSchema.index({
  roomId: 1,
  checkInDate: 1,
  checkOutDate: 1
});

roomBookingSchema.index({
  'guest.phone': 1,
  createdAt: -1
});

roomBookingSchema.index({
  hotelId: 1,
  paymentClaimStatus: 1,
  createdAt: -1
});

roomBookingSchema.index({
  hotelId: 1,
  earlyCheckoutStatus: 1,
  createdAt: -1
});

roomBookingSchema.pre('save', function () {
  this.roomNo = String(this.roomNo || '')
    .trim()
    .toUpperCase();

  this.bookingNo = String(this.bookingNo || '')
    .trim()
    .toUpperCase();

  if (this.guest?.phone) {
    this.guest.phone = phoneSaaf(this.guest.phone);
  }

  if (this.guest?.idProofLast4) {
    this.guest.idProofLast4 = String(this.guest.idProofLast4)
      .replace(/\D/g, '')
      .slice(-4);
  }

  if (!this.originalCheckOutDate && this.checkOutDate) {
    this.originalCheckOutDate = this.checkOutDate;
  }

  const checkIn = new Date(this.checkInDate);
  const checkOut = new Date(this.checkOutDate);

  if (checkOut <= checkIn) {
    throw new Error('Check-out date check-in ke baad honi chahiye');
  }

  const ekDin = 24 * 60 * 60 * 1000;

  this.nights = Math.max(
    1,
    Math.ceil((checkOut - checkIn) / ekDin)
  );

  this.roomAmount =
    (Number(this.pricePerNight || 0) * this.nights) +
    Number(this.extraPersonCharge || 0);

  const taxable = Math.max(
    0,
    this.roomAmount +
    Number(this.foodAmount || 0) +
    Number(this.otherCharge || 0) -
    Number(this.discount || 0)
  );

  this.gstAmount = Math.round(
    taxable * Number(this.gstPercent || 0) / 100
  );

  this.totalAmount = taxable + this.gstAmount;

  // Advance demand kul bill se jyada nahi hogi
  this.advanceDemandAmount = Math.min(
    Math.max(0, Number(this.advanceDemandAmount || 0)),
    this.totalAmount
  );

  // Confirm hua advance bhi paid amount ka hissa hai
  if (this.paidAmount < this.advanceAmount) {
    this.paidAmount = this.advanceAmount;
  }

  this.dueAmount = Math.max(
    0,
    this.totalAmount - this.paidAmount
  );

  if (![
    'cancel',
    'refund-pending',
    'refunded',
    'udhaar',
    'advance-pending',
    'advance-claimed'
  ].includes(this.paymentStatus)) {
    if (this.totalAmount > 0 && this.dueAmount <= 0) {
      this.paymentStatus = 'paid';
    } else if (this.paidAmount > 0) {
      this.paymentStatus = 'partial';
    } else {
      this.paymentStatus = 'pending';
    }
  }

  if (this.status === 'check-in' && !this.actualCheckInAt) {
    this.actualCheckInAt = new Date();
  }

  if (this.status === 'check-out' && !this.actualCheckOutAt) {
    this.actualCheckOutAt = new Date();
  }
});

module.exports =
  mongoose.models.RoomBooking ||
  mongoose.model('RoomBooking', roomBookingSchema);