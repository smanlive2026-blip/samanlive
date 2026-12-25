// LOCATION: server/routes/hotel/room.routes.js - V3 HOTEL SYSTEM - ADVANCE UPI PAYMENT + EARLY CHECKOUT - FULL CODE
// MOUNT: app.use('/api/hotel/room', require('./routes/hotel/room.routes'))
// Owner advance mangega -> Customer UPI pay karega -> Owner confirm karega -> Booking confirm
// Customer check-in ke baad beech me kabhi bhi early checkout request bhej sakega

const express = require('express');
const router = express.Router();

const Hotel = require('../../models/hotel/Hotel');
const HotelRoom = require('../../models/hotel/HotelRoom');
const RoomBooking = require('../../models/hotel/RoomBooking');
const { authenticateToken } = require('../../middleware/authenticateToken');
const { directUpiPaymentInfo } = require('../../utils/directUpi');

async function apnaHotel(hotelId, userId) {
  const hotel = await Hotel.findOne({ _id: hotelId, ownerId: userId });
  if (!hotel || hotel.mode !== 'hotel') return null;
  return hotel;
}

function phoneSaaf(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function regexSaaf(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function socketBhejo(req, event, data) {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
}

async function bookingNoBanao(hotelId) {
  const aaj = new Date();
  const dateText =
    String(aaj.getFullYear()).slice(-2) +
    String(aaj.getMonth() + 1).padStart(2, '0') +
    String(aaj.getDate()).padStart(2, '0');
  const count = await RoomBooking.countDocuments({ hotelId });
  return 'RB' + dateText + '-' + String(count + 1).padStart(4, '0');
}

async function roomTakraav(roomId, checkIn, checkOut, ignoreBookingId) {
  const filter = {
    roomId,
    status: { $in: ['pending', 'confirm', 'check-in'] },
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn }
  };
  if (ignoreBookingId) filter._id = { $ne: ignoreBookingId };
  return RoomBooking.findOne(filter);
}

function guestTaiyaar(body) {
  const guest = body.guest || {};
  return {
    name: String(guest.name || body.guestName || '').trim(),
    phone: phoneSaaf(guest.phone || body.guestPhone),
    email: String(guest.email || '').trim().toLowerCase(),
    address: String(guest.address || '').trim(),
    city: String(guest.city || '').trim(),
    idProofType: guest.idProofType || '',
    idProofLast4: String(guest.idProofLast4 || '').replace(/\D/g, '').slice(-4)
  };
}

async function roomGuestSnapshot(room, booking) {
  room.currentBookingId = booking._id;
  room.currentGuest = {
    name: booking.guest.name,
    phone: booking.guest.phone,
    checkInAt: booking.actualCheckInAt || booking.checkInDate,
    checkOutAt: booking.checkOutDate
  };
  await room.save();
}

function advanceBaki(booking) {
  return Math.max(
    0,
    Number(booking.advanceDemandAmount || 0) -
    Number(booking.advanceAmount || 0)
  );
}

function bookingPaymentInfo(hotel, booking) {
  if (!hotel || !booking) return null;

  const amount = advanceBaki(booking);

  if (
    !amount ||
    !['advance-pending', 'advance-claimed'].includes(booking.paymentStatus) ||
    !['pending', 'confirm', 'check-in'].includes(booking.status)
  ) {
    return null;
  }

  try {
    const payment = directUpiPaymentInfo({
      paymentSettings: hotel.paymentSettings,
      businessName: hotel.hotelName,
      amount,
      reference: booking.bookingNo,
      note: 'Room ' + booking.roomNo + ' Advance ' + booking.bookingNo,
      expiryMin: hotel.paymentSettings?.qrExpiryMin || 10
    });

    if (booking.paymentQrExpiresAt) {
      payment.expiresAt = booking.paymentQrExpiresAt;
    }

    payment.claimStatus = booking.paymentClaimStatus || 'none';
    payment.claimedAt = booking.paymentClaimedAt || null;
    payment.utr = booking.paymentUtr || '';
    payment.advancePayment = true;
    return payment;
  } catch (e) {
    return { enabled: false, amount, message: e.message };
  }
}

function customerBookingData(hotel, booking) {
  const data = booking.toObject ? booking.toObject() : { ...booking };
  data.hotel = hotel ? {
    _id: hotel._id,
    hotelName: hotel.hotelName,
    phone: hotel.phone,
    mode: hotel.mode,
    address: hotel.address
  } : null;
  data.hotelName = hotel?.hotelName || 'Hotel';
  data.advanceBaki = advanceBaki(booking);
  data.payment = bookingPaymentInfo(hotel, booking);
  return data;
}

function publicRoomData(room, available, nights) {
  return {
    _id: room._id,
    roomNo: room.roomNo,
    floor: room.floor,
    roomType: room.roomType,
    bedType: room.bedType,
    capacity: room.capacity,
    pricePerNight: room.pricePerNight,
    extraPersonCharge: room.extraPersonCharge,
    ac: room.ac,
    amenities: room.amenities || [],
    photos: room.photos || [],
    description: room.description || '',
    available,
    nights,
    totalAmount: room.pricePerNight * nights
  };
}

function earlyBillHisab(booking, checkoutAt) {
  const checkIn = new Date(booking.checkInDate);
  const checkOut = new Date(checkoutAt);
  const nights = Math.max(
    1,
    Math.ceil((checkOut - checkIn) / 86400000)
  );

  const roomAmount =
    Number(booking.pricePerNight || 0) * nights +
    Number(booking.extraPersonCharge || 0);

  const taxable = Math.max(
    0,
    roomAmount +
    Number(booking.foodAmount || 0) +
    Number(booking.otherCharge || 0) -
    Number(booking.discount || 0)
  );

  const gstAmount = Math.round(
    taxable * Number(booking.gstPercent || 0) / 100
  );

  const totalAmount = taxable + gstAmount;

  return {
    nights,
    roomAmount,
    gstAmount,
    totalAmount,
    dueAmount: Math.max(
      0,
      totalAmount - Number(booking.paidAmount || 0)
    )
  };
}

// ============================================================
// CUSTOMER API
// ============================================================

// 1. CUSTOMER: Date ke hisaab se available room aur rent
router.get('/public/:hotelId', async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.hotelId);

    if (!hotel || !hotel.isLive) {
      return res.status(404).json({
        success: false,
        error: 'Hotel abhi live nahi hai'
      });
    }

    if (hotel.mode !== 'hotel') {
      return res.status(400).json({
        success: false,
        error: 'Is hotel me room booking available nahi hai'
      });
    }

    const checkInText = String(req.query.checkIn || '').trim();
    const checkOutText = String(req.query.checkOut || '').trim();
    const guests = Math.min(Math.max(Number(req.query.guests) || 1, 1), 20);

    let checkIn = null;
    let checkOut = null;
    let nights = 1;

    if (checkInText || checkOutText) {
      checkIn = new Date(checkInText + 'T12:00:00');
      checkOut = new Date(checkOutText + 'T11:00:00');

      if (isNaN(checkIn) || isNaN(checkOut) || checkOut <= checkIn) {
        return res.status(400).json({
          success: false,
          error: 'Check-in aur checkout date sahi select karein'
        });
      }

      const aaj = new Date();
      aaj.setHours(0, 0, 0, 0);

      if (checkIn < aaj) {
        return res.status(400).json({
          success: false,
          error: 'Purani date par room book nahi hoga'
        });
      }

      nights = Math.max(1, Math.ceil((checkOut - checkIn) / 86400000));
    }

    const rooms = await HotelRoom.find({
      hotelId: req.params.hotelId,
      isLive: true,
      status: { $ne: 'band' },
      capacity: { $gte: guests }
    }).sort({ pricePerNight: 1, floor: 1, roomNo: 1 });

    const data = [];

    for (const room of rooms) {
      let available = true;

      if (checkIn && checkOut) {
        available = !(await roomTakraav(room._id, checkIn, checkOut));
      }

      data.push(publicRoomData(room, available, nights));
    }

    res.json({
      success: true,
      hotel: {
        _id: hotel._id,
        hotelName: hotel.hotelName,
        phone: hotel.phone,
        mode: hotel.mode,
        isOpen: hotel.isOpen
      },
      checkIn: checkInText,
      checkOut: checkOutText,
      nights,
      guests,
      availableCount: data.filter(room => room.available).length,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. CUSTOMER: Room booking request
router.post('/public/book', async (req, res) => {
  try {
    const {
      hotelId,
      roomId,
      checkInDate,
      checkOutDate,
      totalGuests,
      children,
      note
    } = req.body;

    const guest = guestTaiyaar(req.body);

    if (!hotelId || !roomId) {
      return res.status(400).json({
        success: false,
        error: 'Hotel aur room select karein'
      });
    }

    if (!guest.name || guest.phone.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Naam aur 10 digit mobile number zaroori hai'
      });
    }

    const hotel = await Hotel.findById(hotelId);

    if (!hotel || !hotel.isLive) {
      return res.status(404).json({
        success: false,
        error: 'Hotel abhi live nahi hai'
      });
    }

    if (hotel.mode !== 'hotel') {
      return res.status(400).json({
        success: false,
        error: 'Is hotel me room booking available nahi hai'
      });
    }

    const room = await HotelRoom.findOne({
      _id: roomId,
      hotelId,
      isLive: true
    });

    if (!room || room.status === 'band') {
      return res.status(404).json({
        success: false,
        error: 'Ye room available nahi hai'
      });
    }

    const checkIn = new Date(
      String(checkInDate || '').includes('T')
        ? checkInDate
        : String(checkInDate || '') + 'T12:00:00'
    );

    const checkOut = new Date(
      String(checkOutDate || '').includes('T')
        ? checkOutDate
        : String(checkOutDate || '') + 'T11:00:00'
    );

    if (isNaN(checkIn) || isNaN(checkOut) || checkOut <= checkIn) {
      return res.status(400).json({
        success: false,
        error: 'Check-in aur checkout date sahi select karein'
      });
    }

    const aaj = new Date();
    aaj.setHours(0, 0, 0, 0);

    if (checkIn < aaj) {
      return res.status(400).json({
        success: false,
        error: 'Purani date par room book nahi hoga'
      });
    }

    const guests = Math.min(Math.max(Number(totalGuests) || 1, 1), 20);

    if (guests > room.capacity) {
      return res.status(400).json({
        success: false,
        error: 'Is room me sirf ' + room.capacity +
          ' guest ruk sakte hain. Bada room select karein'
      });
    }

    if (await roomTakraav(room._id, checkIn, checkOut)) {
      return res.status(400).json({
        success: false,
        error: 'Ye room is date par pehle se booked hai. Dusra room ya dusri date select karein'
      });
    }

    const booking = new RoomBooking({
      hotelId,
      roomId: room._id,
      roomNo: room.roomNo,
      bookingNo: await bookingNoBanao(hotelId),
      customerUserId: req.body.customerUserId || null,
      customerUniversalId: String(req.body.customerUniversalId || '')
        .trim().toUpperCase(),
      guest,
      totalGuests: guests,
      children: Math.min(Math.max(Number(children) || 0, 0), 10),
      checkInDate: checkIn,
      checkOutDate: checkOut,
      originalCheckOutDate: checkOut,
      pricePerNight: room.pricePerNight,
      extraPersonCharge: 0,
      gstPercent: Number(hotel.gstPercent || 0),
      advanceDemandAmount: 0,
      advanceAmount: 0,
      paidAmount: 0,
      paymentStatus: 'pending',
      paymentClaimStatus: 'none',
      status: 'pending',
      source: 'customer',
      note: String(note || '').trim()
    });

    await booking.save();

    socketBhejo(req, 'hotel-room-booking-new', {
      hotelId,
      roomId: room._id,
      roomNo: room.roomNo,
      bookingId: booking._id,
      bookingNo: booking.bookingNo,
      guestName: guest.name
    });

    socketBhejo(req, 'hotel-room-changed', {
      hotelId,
      roomId: room._id,
      bookingId: booking._id,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      data: customerBookingData(hotel, booking),
      message: 'Room booking request hotel ko bhej di gayi hai. Hotel confirm karega tab booking pakki hogi'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 3. CUSTOMER: Meri room booking
router.get('/public/my/:phone', async (req, res) => {
  try {
    const phone = phoneSaaf(req.params.phone);

    if (phone.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Mobile 10 digit ka bhejo'
      });
    }

    const bookings = await RoomBooking.find({
      'guest.phone': phone
    }).sort({ checkInDate: -1 }).limit(50);

    const hotelIds = [
      ...new Set(bookings.map(booking => String(booking.hotelId)))
    ];

    const hotels = await Hotel.find({ _id: { $in: hotelIds } });
    const hotelMap = new Map(
      hotels.map(hotel => [String(hotel._id), hotel])
    );

    const data = bookings.map(booking =>
      customerBookingData(
        hotelMap.get(String(booking.hotelId)),
        booking
      )
    );

    const aaneWali = data.filter(booking =>
      ['pending', 'confirm', 'check-in'].includes(booking.status) &&
      new Date(booking.checkOutDate) >= new Date()
    );

    res.json({
      success: true,
      count: data.length,
      pendingCount: aaneWali.filter(
        booking => booking.status === 'pending'
      ).length,
      advancePendingCount: aaneWali.filter(
        booking => booking.advanceBaki > 0 &&
          booking.paymentClaimStatus !== 'claimed'
      ).length,
      aaneWali,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. CUSTOMER: Booking status + advance payment QR
router.get('/public/status/:bookingId', async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    if (phoneSaaf(req.query.phone) !== phoneSaaf(booking.guest?.phone)) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    const hotel = await Hotel.findById(booking.hotelId);
    const bakiAdvance = advanceBaki(booking);

    let message = {
      pending: 'Booking request hotel ko gayi hai. Confirm hone ka wait karein',
      confirm: '✅ Room booking confirm ho gayi hai',
      'check-in': '🧳 Aapka check-in ho gaya hai',
      'check-out': '✔️ Checkout ho gaya hai',
      cancel: '❌ Booking cancel ho gayi hai',
      'no-show': 'Guest hotel nahi pahuncha'
    }[booking.status] || 'Booking mil gayi hai';

    if (
      bakiAdvance > 0 &&
      booking.paymentClaimStatus === 'claimed'
    ) {
      message = '🔔 Advance payment hotel confirm kar raha hai';
    } else if (bakiAdvance > 0) {
      message = '💳 Hotel ne ₹' +
        bakiAdvance.toLocaleString('en-IN') +
        ' advance manga hai. UPI se payment karein';
    } else if (booking.earlyCheckoutStatus === 'requested') {
      message = '🧳 Early checkout request hotel ko gayi hai';
    } else if (booking.earlyCheckoutStatus === 'approved') {
      message = '✅ Early checkout approve ho gaya hai. Bill check karke payment karein';
    }

    res.json({
      success: true,
      data: customerBookingData(hotel, booking),
      message
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. CUSTOMER: Advance payment kar diya
router.post('/public/:bookingId/payment-claim', async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    if (
      phoneSaaf(req.body.customerPhone) !==
      phoneSaaf(booking.guest?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    const amount = advanceBaki(booking);

    if (!amount) {
      return res.status(400).json({
        success: false,
        error: 'Abhi koi advance payment baki nahi hai'
      });
    }

    if (booking.paymentClaimStatus === 'claimed') {
      return res.status(400).json({
        success: false,
        error: 'Payment pehle se hotel ko bata diya hai. Confirm hone ka wait karein'
      });
    }

    booking.paymentClaimStatus = 'claimed';
    booking.paymentClaimAmount = amount;
    booking.paymentClaimedAt = new Date();
    booking.paymentUtr = String(req.body.utr || '').trim();
    booking.paymentRejectReason = '';
    booking.paymentStatus = 'advance-claimed';

    await booking.save();

    const hotel = await Hotel.findById(booking.hotelId);

    socketBhejo(req, 'hotel-room-payment-claim', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      roomNo: booking.roomNo,
      bookingId: booking._id,
      bookingNo: booking.bookingNo,
      guestName: booking.guest.name,
      amount
    });

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: 'advance-claimed'
    });

    res.json({
      success: true,
      data: customerBookingData(hotel, booking),
      message: '🔔 Hotel ko bata diya hai ki advance payment ho gaya hai. Owner confirm karega'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. CUSTOMER: Beech me kabhi bhi early checkout request
router.post('/public/:bookingId/early-checkout', async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    if (
      phoneSaaf(req.body.customerPhone) !==
      phoneSaaf(booking.guest?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    if (booking.status !== 'check-in') {
      return res.status(400).json({
        success: false,
        error: 'Early checkout sirf room me rukne ke baad hoga'
      });
    }

    if (booking.earlyCheckoutStatus === 'requested') {
      return res.status(400).json({
        success: false,
        error: 'Early checkout request pehle se hotel ko gayi hai'
      });
    }

    const checkoutAt = req.body.checkoutAt
      ? new Date(req.body.checkoutAt)
      : new Date();

    if (isNaN(checkoutAt)) {
      return res.status(400).json({
        success: false,
        error: 'Checkout date-time sahi select karein'
      });
    }

    if (checkoutAt < new Date(Date.now() - 5 * 60000)) {
      return res.status(400).json({
        success: false,
        error: 'Purana samay select nahi hoga. Abhi ya aane wala samay select karein'
      });
    }

    if (!booking.originalCheckOutDate) {
      booking.originalCheckOutDate = booking.checkOutDate;
    }

    const hisab = earlyBillHisab(booking, checkoutAt);

    booking.earlyCheckoutStatus = 'requested';
    booking.earlyCheckoutRequestedAt = new Date();
    booking.earlyCheckoutAt = checkoutAt;
    booking.earlyCheckoutReason =
      String(req.body.reason || 'Customer beech me checkout karna chahta hai').trim();
    booking.earlyCheckoutOwnerNote = '';
    booking.earlyCheckoutBillAmount = hisab.totalAmount;
    booking.earlyCheckoutDueAmount = hisab.dueAmount;

    await booking.save();

    const hotel = await Hotel.findById(booking.hotelId);

    socketBhejo(req, 'hotel-room-early-checkout', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      roomNo: booking.roomNo,
      bookingId: booking._id,
      bookingNo: booking.bookingNo,
      guestName: booking.guest.name,
      checkoutAt,
      dueAmount: hisab.dueAmount
    });

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: 'early-checkout-requested'
    });

    res.json({
      success: true,
      data: customerBookingData(hotel, booking),
      earlyBill: hisab,
      message: '🧳 Early checkout request hotel ko bhej di gayi hai. Hotel bill confirm karega'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7. CUSTOMER: Apni booking cancel
router.patch('/public/:bookingId/cancel', async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    if (
      phoneSaaf(req.body.customerPhone) !==
      phoneSaaf(booking.guest?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    if (!['pending', 'confirm'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: 'Check-in ke baad booking yahan se cancel nahi hogi. Early checkout request bhejein'
      });
    }

    booking.status = 'cancel';
    booking.cancelReason =
      String(req.body.reason || 'Customer ne cancel kiya').trim();
    booking.paymentStatus =
      booking.paidAmount > 0 ? 'refund-pending' : 'cancel';
    booking.paymentClaimStatus = 'none';
    booking.paymentClaimAmount = 0;

    await booking.save();

    const room = await HotelRoom.findById(booking.roomId);

    if (
      room &&
      String(room.currentBookingId || '') === String(booking._id)
    ) {
      room.status = 'khali';
      await room.save();
    }

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: 'cancel'
    });

    const hotel = await Hotel.findById(booking.hotelId);

    res.json({
      success: true,
      data: customerBookingData(hotel, booking),
      message: 'Room booking cancel ho gayi hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================
// OWNER API
// ============================================================

// 8. OWNER: Saare room + summary + booking
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai ya Hotel mode me nahi hai'
      });
    }

    const rooms = await HotelRoom.find({
      hotelId: req.params.hotelId,
      isLive: true
    }).sort({ floor: 1, sortOrder: 1, roomNo: 1 });

    const ginati = {
      total: rooms.length,
      khali: rooms.filter(r => r.status === 'khali').length,
      bhara: rooms.filter(r => r.status === 'bhara').length,
      safai: rooms.filter(r => r.status === 'safai').length,
      booked: rooms.filter(r => r.status === 'booked').length,
      band: rooms.filter(r => r.status === 'band').length
    };

    const aaj = new Date();
    aaj.setHours(0, 0, 0, 0);

    const upcoming = await RoomBooking.find({
      hotelId: req.params.hotelId,
      status: { $in: ['pending', 'confirm'] },
      checkOutDate: { $gte: aaj }
    }).sort({ checkInDate: 1 }).limit(50);

    const andarGuest = await RoomBooking.find({
      hotelId: req.params.hotelId,
      status: 'check-in'
    }).sort({ checkOutDate: 1 });

    const sabBooking = [...upcoming, ...andarGuest];

    res.json({
      success: true,
      hotel: {
        _id: hotel._id,
        hotelName: hotel.hotelName,
        mode: hotel.mode
      },
      ginati,
      pendingCount: upcoming.filter(
        booking => booking.status === 'pending'
      ).length,
      paymentClaimCount: sabBooking.filter(
        booking => booking.paymentClaimStatus === 'claimed'
      ).length,
      earlyCheckoutCount: andarGuest.filter(
        booking => booking.earlyCheckoutStatus === 'requested'
      ).length,
      data: rooms,
      upcoming,
      andarGuest
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. OWNER: Naya room
router.post('/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai ya Hotel mode me nahi hai'
      });
    }

    const roomNo = String(req.body.roomNo || '').trim().toUpperCase();

    if (!roomNo) {
      return res.status(400).json({
        success: false,
        error: 'Room number likhein'
      });
    }

    if (await HotelRoom.findOne({
      hotelId: req.params.hotelId,
      roomNo
    })) {
      return res.status(400).json({
        success: false,
        error: 'Room ' + roomNo + ' pehle se bana hai'
      });
    }

    const room = await HotelRoom.create({
      hotelId: req.params.hotelId,
      roomNo,
      floor: String(req.body.floor || 'Ground Floor').trim(),
      roomType: req.body.roomType || 'double',
      bedType: req.body.bedType || 'double-bed',
      capacity: Math.min(Math.max(Number(req.body.capacity) || 2, 1), 20),
      pricePerNight: Math.max(0, Number(req.body.pricePerNight) || 0),
      extraPersonCharge: Math.max(0, Number(req.body.extraPersonCharge) || 0),
      ac: !!req.body.ac,
      amenities: Array.isArray(req.body.amenities)
        ? req.body.amenities.map(x => String(x).trim()).filter(Boolean)
        : [],
      description: String(req.body.description || '').trim(),
      status: 'khali',
      sortOrder: Number(req.body.sortOrder) || 0
    });

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: req.params.hotelId,
      roomId: room._id,
      status: room.status
    });

    res.status(201).json({
      success: true,
      data: room,
      message: 'Room ' + room.roomNo + ' ban gaya hai'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 10. OWNER: Room edit
router.patch('/:hotelId/:roomId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const room = await HotelRoom.findOne({
      _id: req.params.roomId,
      hotelId: req.params.hotelId
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room nahi mila'
      });
    }

    ['floor', 'roomType', 'bedType', 'description'].forEach(field => {
      if (req.body[field] !== undefined) room[field] = req.body[field];
    });

    if (req.body.capacity !== undefined) {
      room.capacity = Math.min(
        Math.max(Number(req.body.capacity) || 1, 1),
        20
      );
    }

    if (req.body.pricePerNight !== undefined) {
      room.pricePerNight = Math.max(0, Number(req.body.pricePerNight) || 0);
    }

    if (req.body.extraPersonCharge !== undefined) {
      room.extraPersonCharge =
        Math.max(0, Number(req.body.extraPersonCharge) || 0);
    }

    if (req.body.ac !== undefined) room.ac = !!req.body.ac;

    if (Array.isArray(req.body.amenities)) {
      room.amenities = req.body.amenities
        .map(x => String(x).trim())
        .filter(Boolean);
    }

    if (req.body.sortOrder !== undefined) {
      room.sortOrder = Number(req.body.sortOrder) || 0;
    }

    await room.save();

    res.json({
      success: true,
      data: room,
      message: 'Room ' + room.roomNo + ' update ho gaya hai'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 11. OWNER: Room status
router.post('/:hotelId/:roomId/status', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const room = await HotelRoom.findOne({
      _id: req.params.roomId,
      hotelId: req.params.hotelId
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room nahi mila'
      });
    }

    const status = String(req.body.status || '').trim();

    if (!['khali', 'safai', 'band'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Room sirf Khali, Safai ya Band mark ho sakta hai'
      });
    }

    if (room.status === 'bhara') {
      return res.status(400).json({
        success: false,
        error: 'Room me guest hai. Pehle checkout karein'
      });
    }

    room.status = status;
    room.housekeepingNote =
      String(req.body.note || room.housekeepingNote || '').trim();

    if (status === 'khali') {
      room.lastCleanedAt = new Date();
      room.housekeepingNote = '';
    }

    await room.save();

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: req.params.hotelId,
      roomId: room._id,
      status: room.status
    });

    const message = {
      khali: 'Room ' + room.roomNo + ' khali aur saaf hai',
      safai: 'Room ' + room.roomNo + ' safai ke liye bhej diya',
      band: 'Room ' + room.roomNo + ' band kar diya'
    }[status];

    res.json({ success: true, data: room, message });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 12. OWNER: Room delete
router.delete('/:hotelId/:roomId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const room = await HotelRoom.findOne({
      _id: req.params.roomId,
      hotelId: req.params.hotelId
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room nahi mila'
      });
    }

    if (room.status === 'bhara') {
      return res.status(400).json({
        success: false,
        error: 'Room me guest hai. Pehle checkout karein'
      });
    }

    room.isLive = false;
    room.status = 'band';
    await room.save();

    res.json({
      success: true,
      message: 'Room ' + room.roomNo + ' hata diya gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 13. OWNER: Guest booking / direct check-in
router.post('/:hotelId/:roomId/book', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const room = await HotelRoom.findOne({
      _id: req.params.roomId,
      hotelId: req.params.hotelId,
      isLive: true
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room nahi mila'
      });
    }

    if (room.status === 'band') {
      return res.status(400).json({
        success: false,
        error: 'Ye room band hai'
      });
    }

    const guest = guestTaiyaar(req.body);

    if (!guest.name || guest.phone.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Guest ka naam aur 10 digit mobile number zaroori hai'
      });
    }

    const checkInNow = req.body.checkInNow === true;
    const checkInDate = checkInNow
      ? new Date()
      : new Date(req.body.checkInDate);
    const checkOutDate = new Date(req.body.checkOutDate);

    if (
      isNaN(checkInDate) ||
      isNaN(checkOutDate) ||
      checkOutDate <= checkInDate
    ) {
      return res.status(400).json({
        success: false,
        error: 'Check-in aur check-out date sahi select karein'
      });
    }

    if (checkInNow && room.status === 'bhara') {
      return res.status(400).json({
        success: false,
        error: 'Room me pehle se guest hai'
      });
    }

    if (checkInNow && room.status === 'safai') {
      return res.status(400).json({
        success: false,
        error: 'Room ki safai chal rahi hai. Pehle room khali mark karein'
      });
    }

    const takraav = await roomTakraav(
      room._id,
      checkInDate,
      checkOutDate
    );

    if (takraav) {
      return res.status(400).json({
        success: false,
        error: 'Is samay room pehle se booked hai. Booking No: ' +
          takraav.bookingNo
      });
    }

    const advanceAmount =
      Math.max(0, Number(req.body.advanceAmount) || 0);
    const paidAmount =
      Math.max(advanceAmount, Number(req.body.paidAmount) || 0);

    const booking = new RoomBooking({
      hotelId: req.params.hotelId,
      roomId: room._id,
      roomNo: room.roomNo,
      bookingNo: await bookingNoBanao(req.params.hotelId),
      customerUserId: req.body.customerUserId || null,
      customerUniversalId:
        String(req.body.customerUniversalId || '').trim().toUpperCase(),
      guest,
      totalGuests: Math.min(
        Math.max(Number(req.body.totalGuests) || 1, 1),
        20
      ),
      children: Math.min(
        Math.max(Number(req.body.children) || 0, 0),
        10
      ),
      checkInDate,
      checkOutDate,
      originalCheckOutDate: checkOutDate,
      actualCheckInAt: checkInNow ? new Date() : null,
      pricePerNight: req.body.pricePerNight !== undefined
        ? Math.max(0, Number(req.body.pricePerNight) || 0)
        : room.pricePerNight,
      extraPersonCharge:
        Math.max(0, Number(req.body.extraPersonCharge) || 0),
      otherCharge: Math.max(0, Number(req.body.otherCharge) || 0),
      discount: Math.max(0, Number(req.body.discount) || 0),
      gstPercent: req.body.gstPercent !== undefined
        ? Math.max(0, Number(req.body.gstPercent) || 0)
        : Number(hotel.gstPercent || 0),
      advanceDemandAmount: advanceAmount,
      advanceAmount,
      paidAmount,
      paymentMode: req.body.paymentMode || '',
      paymentReference: String(req.body.paymentReference || '').trim(),
      paymentClaimStatus: advanceAmount ? 'confirmed' : 'none',
      status: checkInNow ? 'check-in' : 'confirm',
      source: req.body.source || (checkInNow ? 'walk-in' : 'phone'),
      note: String(req.body.note || '').trim(),
      createdByUserId: req.userId,
      checkInByUserId: checkInNow ? req.userId : null
    });

    await booking.save();

    if (checkInNow) {
      room.status = 'bhara';
      await roomGuestSnapshot(room, booking);
    } else {
      const aaj = new Date();
      aaj.setHours(0, 0, 0, 0);
      const kal = new Date(aaj);
      kal.setDate(kal.getDate() + 1);

      if (
        room.status === 'khali' &&
        checkInDate >= aaj &&
        checkInDate < kal
      ) {
        room.status = 'booked';
        await roomGuestSnapshot(room, booking);
      }
    }

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: req.params.hotelId,
      roomId: room._id,
      bookingId: booking._id,
      status: room.status
    });

    res.status(201).json({
      success: true,
      data: booking,
      room,
      message: checkInNow
        ? 'Guest ka check-in ho gaya hai. Room ' +
          room.roomNo + ' bhara mark ho gaya'
        : 'Room booking confirm ho gayi hai. Booking No: ' +
          booking.bookingNo
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 14. OWNER: Customer se advance mango
router.post(
  '/booking/:bookingId/advance-demand',
  authenticateToken,
  async (req, res) => {
    try {
      const booking = await RoomBooking.findById(req.params.bookingId);

      if (!booking) {
        return res.status(404).json({
          success: false,
          error: 'Booking nahi mili'
        });
      }

      const hotel = await apnaHotel(booking.hotelId, req.userId);
      if (!hotel) {
        return res.status(403).json({
          success: false,
          error: 'Ye booking aapki nahi hai'
        });
      }

      if (!['pending', 'confirm', 'check-in'].includes(booking.status)) {
        return res.status(400).json({
          success: false,
          error: 'Is booking me advance nahi manga ja sakta'
        });
      }

      const amount = Math.max(0, Number(req.body.amount) || 0);

      if (!amount) {
        return res.status(400).json({
          success: false,
          error: 'Advance amount likhein'
        });
      }

      const demand =
        Number(booking.advanceAmount || 0) + amount;

      if (demand > booking.totalAmount) {
        return res.status(400).json({
          success: false,
          error: 'Advance kul bill ₹' +
            booking.totalAmount.toLocaleString('en-IN') +
            ' se jyada nahi ho sakta'
        });
      }

      booking.advanceDemandAmount = demand;
      booking.advanceDemandAt = new Date();
      booking.advanceDemandNote =
        String(req.body.note || 'Booking confirm karne ke liye advance').trim();
      booking.paymentClaimStatus = 'none';
      booking.paymentClaimAmount = 0;
      booking.paymentClaimedAt = null;
      booking.paymentUtr = '';
      booking.paymentRejectReason = '';
      booking.paymentStatus = 'advance-pending';

      const minute = hotel.paymentSettings?.qrExpiryMin || 10;
      booking.paymentQrExpiresAt =
        new Date(Date.now() + minute * 60000);

      await booking.save();

      socketBhejo(req, 'hotel-room-advance-demand', {
        hotelId: booking.hotelId,
        roomId: booking.roomId,
        roomNo: booking.roomNo,
        bookingId: booking._id,
        bookingNo: booking.bookingNo,
        amount
      });

      socketBhejo(req, 'hotel-room-changed', {
        hotelId: booking.hotelId,
        roomId: booking.roomId,
        bookingId: booking._id,
        status: 'advance-pending'
      });

      res.json({
        success: true,
        data: booking,
        message: 'Customer ko ₹' +
          amount.toLocaleString('en-IN') +
          ' advance pay karne ka UPI option bhej diya hai'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// 15. OWNER: Customer advance payment confirm / reject
router.post(
  '/booking/:bookingId/payment-confirm',
  authenticateToken,
  async (req, res) => {
    try {
      const booking = await RoomBooking.findById(req.params.bookingId);

      if (!booking) {
        return res.status(404).json({
          success: false,
          error: 'Booking nahi mili'
        });
      }

      const hotel = await apnaHotel(booking.hotelId, req.userId);
      if (!hotel) {
        return res.status(403).json({
          success: false,
          error: 'Ye booking aapki nahi hai'
        });
      }

      if (booking.paymentClaimStatus !== 'claimed') {
        return res.status(400).json({
          success: false,
          error: 'Customer ne abhi payment claim nahi kiya hai'
        });
      }

      const amount = Math.min(
        Number(booking.paymentClaimAmount || 0),
        advanceBaki(booking)
      );

      if (!amount) {
        return res.status(400).json({
          success: false,
          error: 'Advance amount sahi nahi hai'
        });
      }

      booking.advanceAmount += amount;
      booking.paidAmount += amount;
      booking.paymentMode = req.body.paymentMode || 'upi';
      booking.paymentReference =
        booking.paymentUtr || booking.paymentReference;
      booking.paymentClaimStatus = 'confirmed';
      booking.paymentClaimAmount = 0;
      booking.paymentRejectReason = '';
      booking.paymentStatus =
        booking.paidAmount >= booking.totalAmount
          ? 'paid'
          : 'partial';

      let bookingConfirmHui = false;

      if (booking.status === 'pending') {
        booking.status = 'confirm';
        bookingConfirmHui = true;
      }

      await booking.save();

      const room = await HotelRoom.findById(booking.roomId);
      const aaj = new Date();
      aaj.setHours(0, 0, 0, 0);
      const kal = new Date(aaj);
      kal.setDate(kal.getDate() + 1);

      if (
        room &&
        room.status === 'khali' &&
        booking.status === 'confirm' &&
        booking.checkInDate >= aaj &&
        booking.checkInDate < kal
      ) {
        room.status = 'booked';
        await roomGuestSnapshot(room, booking);
      }

      socketBhejo(req, 'hotel-room-changed', {
        hotelId: booking.hotelId,
        roomId: booking.roomId,
        bookingId: booking._id,
        status: booking.status
      });

      res.json({
        success: true,
        data: booking,
        message: bookingConfirmHui
          ? '✅ Advance payment mil gaya, room booking confirm ho gayi hai'
          : '✅ Advance payment mil gaya hai'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

router.post(
  '/booking/:bookingId/payment-reject',
  authenticateToken,
  async (req, res) => {
    try {
      const booking = await RoomBooking.findById(req.params.bookingId);

      if (!booking) {
        return res.status(404).json({
          success: false,
          error: 'Booking nahi mili'
        });
      }

      const hotel = await apnaHotel(booking.hotelId, req.userId);
      if (!hotel) {
        return res.status(403).json({
          success: false,
          error: 'Ye booking aapki nahi hai'
        });
      }

      if (booking.paymentClaimStatus !== 'claimed') {
        return res.status(400).json({
          success: false,
          error: 'Customer ne abhi payment claim nahi kiya hai'
        });
      }

      booking.paymentClaimStatus = 'rejected';
      booking.paymentClaimAmount = 0;
      booking.paymentClaimedAt = null;
      booking.paymentRejectReason = String(
        req.body.reason ||
        'Hotel ko abhi advance payment nahi mila hai. Sahi UTR daalkar dobara batayein'
      ).trim();
      booking.paymentStatus = 'advance-pending';

      const minute = hotel.paymentSettings?.qrExpiryMin || 10;
      booking.paymentQrExpiresAt =
        new Date(Date.now() + minute * 60000);

      await booking.save();

      socketBhejo(req, 'hotel-room-changed', {
        hotelId: booking.hotelId,
        roomId: booking.roomId,
        bookingId: booking._id,
        status: 'advance-pending'
      });

      res.json({
        success: true,
        data: booking,
        message: 'Customer ko bata diya hai ki payment abhi nahi mila'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// 16. OWNER: Customer booking bina advance confirm
router.post('/booking/:bookingId/confirm', authenticateToken, async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    const hotel = await apnaHotel(booking.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye booking aapki nahi hai'
      });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Ye booking confirm karne ke liye pending nahi hai'
      });
    }

    if (
      advanceBaki(booking) > 0 &&
      req.body.binaAdvanceConfirm !== true
    ) {
      return res.status(400).json({
        success: false,
        error: 'Customer ka advance baki hai. Pehle payment confirm karein ya Bina Advance Confirm select karein'
      });
    }

    const takraav = await roomTakraav(
      booking.roomId,
      booking.checkInDate,
      booking.checkOutDate,
      booking._id
    );

    if (takraav && takraav.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Room is date par pehle se booked hai'
      });
    }

    booking.status = 'confirm';

    if (req.body.binaAdvanceConfirm === true) {
      booking.advanceDemandAmount = booking.advanceAmount;
      booking.paymentClaimStatus = 'none';
      booking.paymentClaimAmount = 0;
      booking.paymentStatus =
        booking.paidAmount > 0 ? 'partial' : 'pending';
    }

    await booking.save();

    const room = await HotelRoom.findById(booking.roomId);
    const aaj = new Date();
    aaj.setHours(0, 0, 0, 0);
    const kal = new Date(aaj);
    kal.setDate(kal.getDate() + 1);

    if (
      room &&
      room.status === 'khali' &&
      booking.checkInDate >= aaj &&
      booking.checkInDate < kal
    ) {
      room.status = 'booked';
      await roomGuestSnapshot(room, booking);
    }

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: 'confirm'
    });

    res.json({
      success: true,
      data: booking,
      message: '✅ Room booking confirm ho gayi hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 17. OWNER: Booking wale guest ka check-in
router.post('/booking/:bookingId/check-in', authenticateToken, async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    const hotel = await apnaHotel(booking.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye booking aapki nahi hai'
      });
    }

    if (!['pending', 'confirm'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: 'Is booking ka check-in nahi ho sakta'
      });
    }

    const room = await HotelRoom.findById(booking.roomId);

    if (!room || room.status === 'band') {
      return res.status(400).json({
        success: false,
        error: 'Room available nahi hai'
      });
    }

    if (room.status === 'bhara') {
      return res.status(400).json({
        success: false,
        error: 'Room me pehle se guest hai'
      });
    }

    if (room.status === 'safai') {
      return res.status(400).json({
        success: false,
        error: 'Room ki safai chal rahi hai'
      });
    }

    booking.status = 'check-in';
    booking.actualCheckInAt = new Date();
    booking.checkInByUserId = req.userId;

    if (req.body.guest) {
      const guest = guestTaiyaar(req.body);
      if (guest.name) booking.guest.name = guest.name;
      if (guest.phone.length === 10) booking.guest.phone = guest.phone;
      if (guest.idProofType) booking.guest.idProofType = guest.idProofType;
      if (guest.idProofLast4) booking.guest.idProofLast4 = guest.idProofLast4;
    }

    await booking.save();

    room.status = 'bhara';
    await roomGuestSnapshot(room, booking);

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: room._id,
      bookingId: booking._id,
      status: room.status
    });

    res.json({
      success: true,
      data: booking,
      room,
      message: 'Guest ka check-in ho gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 18. OWNER: Counter par guest payment
router.post('/booking/:bookingId/payment', authenticateToken, async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    const hotel = await apnaHotel(booking.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye booking aapki nahi hai'
      });
    }

    if (['cancel', 'no-show'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: 'Cancel booking me payment nahi lagega'
      });
    }

    const amount = Math.max(0, Number(req.body.amount) || 0);

    if (!amount) {
      return res.status(400).json({
        success: false,
        error: 'Payment amount likhein'
      });
    }

    booking.paidAmount += amount;

    if (req.body.advance === true) {
      booking.advanceAmount += amount;
      booking.advanceDemandAmount = Math.max(
        booking.advanceDemandAmount,
        booking.advanceAmount
      );
      booking.paymentClaimStatus = 'confirmed';
      booking.paymentClaimAmount = 0;
    }

    booking.paymentMode =
      req.body.paymentMode || booking.paymentMode || 'cash';

    if (req.body.paymentReference) {
      booking.paymentReference =
        String(req.body.paymentReference).trim();
    }

    if (
      ['udhaar', 'advance-pending', 'advance-claimed']
        .includes(booking.paymentStatus)
    ) {
      booking.paymentStatus =
        booking.paidAmount >= booking.totalAmount
          ? 'paid'
          : 'partial';
    }

    await booking.save();

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: booking.status
    });

    res.json({
      success: true,
      data: booking,
      message: booking.dueAmount <= 0
        ? 'Payment Done. Guest ka poora bill clear hai'
        : 'Payment jud gaya hai. Abhi ₹' +
          booking.dueAmount.toLocaleString('en-IN') + ' baki hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 19. OWNER: Early checkout approve / reject
router.post(
  '/booking/:bookingId/early-checkout/approve',
  authenticateToken,
  async (req, res) => {
    try {
      const booking = await RoomBooking.findById(req.params.bookingId);

      if (!booking) {
        return res.status(404).json({
          success: false,
          error: 'Booking nahi mili'
        });
      }

      const hotel = await apnaHotel(booking.hotelId, req.userId);
      if (!hotel) {
        return res.status(403).json({
          success: false,
          error: 'Ye booking aapki nahi hai'
        });
      }

      if (
        booking.status !== 'check-in' ||
        booking.earlyCheckoutStatus !== 'requested'
      ) {
        return res.status(400).json({
          success: false,
          error: 'Early checkout request pending nahi hai'
        });
      }

      let checkoutAt = req.body.checkoutAt
        ? new Date(req.body.checkoutAt)
        : new Date(booking.earlyCheckoutAt || Date.now());

      if (isNaN(checkoutAt)) {
        return res.status(400).json({
          success: false,
          error: 'Checkout date-time sahi select karein'
        });
      }

      if (checkoutAt <= new Date(booking.checkInDate)) {
        checkoutAt = new Date(
          new Date(booking.checkInDate).getTime() + 60 * 60000
        );
      }

      if (!booking.originalCheckOutDate) {
        booking.originalCheckOutDate = booking.checkOutDate;
      }

      booking.checkOutDate = checkoutAt;
      booking.earlyCheckoutAt = checkoutAt;
      booking.earlyCheckoutStatus = 'approved';
      booking.earlyCheckoutOwnerNote =
        String(req.body.note || 'Early checkout approve ho gaya hai').trim();

      await booking.save();

      booking.earlyCheckoutBillAmount = booking.totalAmount;
      booking.earlyCheckoutDueAmount = booking.dueAmount;
      await booking.save();

      socketBhejo(req, 'hotel-room-changed', {
        hotelId: booking.hotelId,
        roomId: booking.roomId,
        bookingId: booking._id,
        status: 'early-checkout-approved'
      });

      res.json({
        success: true,
        data: booking,
        message: booking.dueAmount > 0
          ? 'Early checkout approve ho gaya hai. Guest ka ₹' +
            booking.dueAmount.toLocaleString('en-IN') +
            ' baki hai'
          : 'Early checkout approve ho gaya hai. Payment Done hai'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

router.post(
  '/booking/:bookingId/early-checkout/reject',
  authenticateToken,
  async (req, res) => {
    try {
      const booking = await RoomBooking.findById(req.params.bookingId);

      if (!booking) {
        return res.status(404).json({
          success: false,
          error: 'Booking nahi mili'
        });
      }

      const hotel = await apnaHotel(booking.hotelId, req.userId);
      if (!hotel) {
        return res.status(403).json({
          success: false,
          error: 'Ye booking aapki nahi hai'
        });
      }

      if (booking.earlyCheckoutStatus !== 'requested') {
        return res.status(400).json({
          success: false,
          error: 'Early checkout request pending nahi hai'
        });
      }

      booking.earlyCheckoutStatus = 'rejected';
      booking.earlyCheckoutOwnerNote = String(
        req.body.reason ||
        'Abhi checkout nahi ho payega, hotel se baat karein'
      ).trim();

      await booking.save();

      socketBhejo(req, 'hotel-room-changed', {
        hotelId: booking.hotelId,
        roomId: booking.roomId,
        bookingId: booking._id,
        status: 'early-checkout-rejected'
      });

      res.json({
        success: true,
        data: booking,
        message: 'Customer ko bata diya hai ki early checkout abhi approve nahi hua'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// 20. OWNER: Final checkout
router.post('/booking/:bookingId/check-out', authenticateToken, async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    const hotel = await apnaHotel(booking.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye booking aapki nahi hai'
      });
    }

    if (booking.status !== 'check-in') {
      return res.status(400).json({
        success: false,
        error: 'Guest room me hai hi nahi, checkout kaise hoga'
      });
    }

    if (req.body.foodAmount !== undefined) {
      booking.foodAmount =
        Math.max(0, Number(req.body.foodAmount) || 0);
    }

    if (req.body.otherCharge !== undefined) {
      booking.otherCharge =
        Math.max(0, Number(req.body.otherCharge) || 0);
    }

    if (req.body.discount !== undefined) {
      booking.discount =
        Math.max(0, Number(req.body.discount) || 0);
    }

    const abhiPayment =
      Math.max(0, Number(req.body.paidAmount) || 0);

    if (abhiPayment) {
      booking.paidAmount += abhiPayment;
      booking.paymentMode =
        req.body.paymentMode || booking.paymentMode || 'cash';
    }

    await booking.save();

    const udhaarParCheckout = req.body.udhaar === true;

    if (booking.dueAmount > 0 && !udhaarParCheckout) {
      return res.status(400).json({
        success: false,
        error: 'Guest ka ₹' +
          booking.dueAmount.toLocaleString('en-IN') +
          ' baki hai. Pehle payment lein ya Udhaar select karein',
        data: booking
      });
    }

    if (booking.dueAmount > 0 && udhaarParCheckout) {
      booking.paymentStatus = 'udhaar';
      booking.paymentMode = 'udhaar';
    }

    booking.status = 'check-out';
    booking.actualCheckOutAt = new Date();
    booking.checkOutByUserId = req.userId;

    if (
      ['requested', 'approved'].includes(booking.earlyCheckoutStatus)
    ) {
      booking.earlyCheckoutStatus = 'completed';
      if (!booking.earlyCheckoutAt) {
        booking.earlyCheckoutAt = booking.actualCheckOutAt;
      }
    }

    if (!booking.billNo) {
      const aaj = new Date();
      aaj.setHours(0, 0, 0, 0);

      booking.billNo = await RoomBooking.countDocuments({
        hotelId: booking.hotelId,
        billGeneratedAt: { $gte: aaj },
        billNo: { $gt: 0 },
        _id: { $ne: booking._id }
      }) + 1;

      booking.billGeneratedAt = new Date();
    }

    await booking.save();

    const room = await HotelRoom.findById(booking.roomId);

    if (room) {
      room.status = 'safai';
      room.housekeepingNote = 'Guest checkout ke baad safai baki hai';
      await room.save();
    }

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: 'safai'
    });

    res.json({
      success: true,
      data: booking,
      room,
      message: booking.paymentStatus === 'udhaar'
        ? 'Guest checkout ho gaya hai. ₹' +
          booking.dueAmount.toLocaleString('en-IN') +
          ' udhaar baki hai. Room safai me bhej diya'
        : 'Payment Done. Guest checkout ho gaya hai. Room safai me bhej diya'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 21. OWNER: Booking cancel / reject / no-show
router.post('/booking/:bookingId/cancel', authenticateToken, async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking nahi mili'
      });
    }

    const hotel = await apnaHotel(booking.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye booking aapki nahi hai'
      });
    }

    if (!['pending', 'confirm'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: 'Check-in ke baad booking cancel nahi hogi'
      });
    }

    booking.status = req.body.noShow === true ? 'no-show' : 'cancel';
    booking.cancelReason = String(req.body.reason || '').trim();
    booking.paymentStatus =
      booking.paidAmount > 0 ? 'refund-pending' : 'cancel';
    booking.paymentClaimStatus = 'none';
    booking.paymentClaimAmount = 0;

    await booking.save();

    const room = await HotelRoom.findById(booking.roomId);

    if (
      room &&
      String(room.currentBookingId || '') === String(booking._id)
    ) {
      room.status = 'khali';
      await room.save();
    }

    socketBhejo(req, 'hotel-room-changed', {
      hotelId: booking.hotelId,
      roomId: booking.roomId,
      bookingId: booking._id,
      status: room?.status || 'khali'
    });

    res.json({
      success: true,
      data: booking,
      message: booking.status === 'no-show'
        ? 'Guest nahi aaya, booking No-Show mark ho gayi'
        : 'Booking cancel ho gayi hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 22. OWNER: Guest history
router.get('/bookings/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);
    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 20)
    );
    const filter = { hotelId: req.params.hotelId };
    const status = String(req.query.status || 'all').trim();

    if (status && status !== 'all') filter.status = status;

    const date = String(req.query.date || '').trim();
    const month = String(req.query.month || '').trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const start = new Date(date + 'T00:00:00');
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      filter.checkInDate = { $gte: start, $lt: end };
    } else if (/^\d{4}-\d{2}$/.test(month)) {
      const start = new Date(month + '-01T00:00:00');
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      filter.checkInDate = { $gte: start, $lt: end };
    }

    const search = String(req.query.search || '').trim();

    if (search) {
      const safeSearch = regexSaaf(search);
      filter.$or = [
        { bookingNo: { $regex: safeSearch, $options: 'i' } },
        { roomNo: { $regex: safeSearch, $options: 'i' } },
        { 'guest.name': { $regex: safeSearch, $options: 'i' } },
        { 'guest.phone': { $regex: safeSearch, $options: 'i' } },
        { customerUniversalId: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const [bookings, total, summary] = await Promise.all([
      RoomBooking.find(filter)
        .sort({ checkInDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      RoomBooking.countDocuments(filter),

      RoomBooking.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            totalAmount: { $sum: '$totalAmount' },
            paidAmount: { $sum: '$paidAmount' },
            dueAmount: { $sum: '$dueAmount' }
          }
        }
      ])
    ]);

    res.json({
      success: true,
      data: bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      summary: summary[0] || {
        totalBookings: 0,
        totalAmount: 0,
        paidAmount: 0,
        dueAmount: 0
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;