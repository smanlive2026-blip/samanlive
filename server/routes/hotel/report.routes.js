// LOCATION: server/routes/hotel/report.routes.js - V2 HOTEL SYSTEM - KHANA + ROOM + BANQUET HISAB - FULL CODE
// MOUNT: app.use('/api/hotel/report', require('./routes/hotel/report.routes'))
// RULE: Room bill me khana pehle se hai, isliye room bikri me khana dobara nahi gina jayega
// RULE: Room service ka paisa alag udhaar nahi hai, wo checkout bill me hai

const express = require('express');
const router = express.Router();

const FoodOrder = require('../../models/hotel/FoodOrder');
const Expense = require('../../models/hotel/Expense');
const Hotel = require('../../models/hotel/Hotel');
const RoomBooking = require('../../models/hotel/RoomBooking');
const TableBooking = require('../../models/hotel/TableBooking');
const HotelRoom = require('../../models/hotel/HotelRoom');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId) {
  return Hotel.findOne({
    _id: hotelId,
    ownerId: userId
  }).select('_id hotelName mode gstNo features');
}

function dateRange(req) {
  if (req.query.month) {
    const [y, m] = req.query.month.split('-').map(Number);
    return {
      $gte: new Date(y, m - 1, 1),
      $lt: new Date(y, m, 1)
    };
  }

  const din = req.query.date
    ? new Date(req.query.date + 'T00:00:00')
    : new Date();

  const shuru = new Date(din);
  shuru.setHours(0, 0, 0, 0);

  const khatam = new Date(shuru);
  khatam.setDate(khatam.getDate() + 1);

  return { $gte: shuru, $lt: khatam };
}

function roomBillWala(order) {
  return order.orderType === 'room' &&
    order.roomBillMeJudega &&
    order.roomBookingId;
}

async function periodHisab(hotelId, range) {
  const [
    foodOrders,
    roomBookings,
    banquetBookings,
    kharche
  ] = await Promise.all([
    FoodOrder.find({
      hotelId,
      createdAt: range,
      status: 'complete'
    }).lean(),

    RoomBooking.find({
      hotelId,
      status: 'check-out',
      $or: [
        { actualCheckOutAt: range },
        {
          actualCheckOutAt: null,
          checkOutDate: range
        }
      ]
    }).lean(),

    TableBooking.find({
      hotelId,
      type: 'banquet',
      status: { $in: ['aaya', 'complete'] },
      $or: [
        { startAt: range },
        {
          startAt: null,
          bookingDate: range
        }
      ]
    }).lean(),

    Expense.find({
      hotelId,
      date: range
    }).lean()
  ]);

  // Khana bikri
  const khanaBikri = foodOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  // Room bill me khana pehle se juda hai
  // Isliye room bikri = guest bill - khana charge
  const roomBikri = roomBookings.reduce((sum, booking) => {
    const roomOnly = Math.max(
      0,
      Number(booking.totalAmount || 0) -
      Number(booking.foodAmount || 0)
    );
    return sum + roomOnly;
  }, 0);

  const roomGuestBill = roomBookings.reduce(
    (sum, booking) => sum + Number(booking.totalAmount || 0),
    0
  );

  const roomKhana = roomBookings.reduce(
    (sum, booking) => sum + Number(booking.foodAmount || 0),
    0
  );

  const banquetBikri = banquetBookings.reduce(
    (sum, booking) => sum + Number(booking.totalAmount || 0),
    0
  );

  const bikri = khanaBikri + roomBikri + banquetBikri;

  // Cash/UPI: khana + room
  // Banquet ka payment mode abhi save nahi hota,
  // isliye uska advance alag dikhayenge
  const foodCash = foodOrders
    .filter(order => order.paymentMode === 'cash')
    .reduce((sum, order) => sum + Number(order.paidAmount || 0), 0);

  const foodUpi = foodOrders
    .filter(order =>
      ['upi', 'online', 'card'].includes(order.paymentMode)
    )
    .reduce((sum, order) => sum + Number(order.paidAmount || 0), 0);

  const roomCash = roomBookings
    .filter(booking => booking.paymentMode === 'cash')
    .reduce((sum, booking) => sum + Number(booking.paidAmount || 0), 0);

  const roomUpi = roomBookings
    .filter(booking =>
      ['upi', 'online', 'card'].includes(booking.paymentMode)
    )
    .reduce((sum, booking) => sum + Number(booking.paidAmount || 0), 0);

  const cashAaya = foodCash + roomCash;
  const upiAaya = foodUpi + roomUpi;

  const banquetAdvance = banquetBookings.reduce(
    (sum, booking) => sum + Number(booking.advanceAmount || 0),
    0
  );

  // Asli udhaar
  // Room service ka khana alag udhaar nahi hai
  const khanaUdhaar = foodOrders
    .filter(order =>
      order.paymentStatus === 'udhaar' &&
      !roomBillWala(order)
    )
    .reduce(
      (sum, order) =>
        sum + Math.max(
          0,
          Number(order.totalAmount || 0) -
          Number(order.paidAmount || 0)
        ),
      0
    );

  const roomUdhaar = roomBookings.reduce(
    (sum, booking) => sum + Number(booking.dueAmount || 0),
    0
  );

  const banquetUdhaar = banquetBookings.reduce(
    (sum, booking) =>
      sum + Math.max(
        0,
        Number(booking.totalAmount || 0) -
        Number(booking.advanceAmount || 0)
      ),
    0
  );

  const grahakUdhaar =
    khanaUdhaar + roomUdhaar + banquetUdhaar;

  const khanaGst = foodOrders.reduce(
    (sum, order) => sum + Number(order.gstAmount || 0),
    0
  );

  const roomGst = roomBookings.reduce(
    (sum, booking) => sum + Number(booking.gstAmount || 0),
    0
  );

  const gst = khanaGst + roomGst;

  const totalKharcha = kharche.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const kharchaPaid = kharche.reduce(
    (sum, expense) => sum + Number(expense.paidAmount || 0),
    0
  );

  const supplierUdhaar = kharche.reduce(
    (sum, expense) =>
      sum + Math.max(
        0,
        Number(expense.amount || 0) -
        Number(expense.paidAmount || 0)
      ),
    0
  );

  return {
    foodOrders,
    roomBookings,
    banquetBookings,
    kharche,

    khanaBikri,
    roomBikri,
    roomGuestBill,
    roomKhana,
    banquetBikri,
    bikri,

    foodCash,
    foodUpi,
    roomCash,
    roomUpi,
    cashAaya,
    upiAaya,
    banquetAdvance,

    khanaUdhaar,
    roomUdhaar,
    banquetUdhaar,
    grahakUdhaar,

    khanaGst,
    roomGst,
    gst,

    totalKharcha,
    kharchaPaid,
    supplierUdhaar,
    munafa: bikri - totalKharcha,
    haathMeAaya:
      cashAaya + upiAaya + banquetAdvance - kharchaPaid
  };
}

// 1. MAIN REPORT
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const range = dateRange(req);
    const hisab = await periodHisab(req.params.hotelId, range);

    const [
      rooms,
      andarGuest,
      aaneWaliBanquet,
      activeRoomDue,
      activeBanquetDue
    ] = await Promise.all([
      HotelRoom.find({
        hotelId: req.params.hotelId,
        isLive: true
      }).lean(),

      RoomBooking.countDocuments({
        hotelId: req.params.hotelId,
        status: 'check-in'
      }),

      TableBooking.countDocuments({
        hotelId: req.params.hotelId,
        type: 'banquet',
        status: { $in: ['pending', 'confirm', 'aaya'] },
        endAt: { $gte: new Date() }
      }),

      RoomBooking.find({
        hotelId: req.params.hotelId,
        status: { $in: ['confirm', 'check-in', 'check-out'] },
        dueAmount: { $gt: 0 }
      }).lean(),

      TableBooking.find({
        hotelId: req.params.hotelId,
        type: 'banquet',
        status: { $in: ['pending', 'confirm', 'aaya'] }
      }).lean()
    ]);

    const roomGinati = {
      total: rooms.length,
      khali: rooms.filter(room => room.status === 'khali').length,
      bhara: rooms.filter(room => room.status === 'bhara').length,
      safai: rooms.filter(room => room.status === 'safai').length,
      booked: rooms.filter(room => room.status === 'booked').length,
      band: rooms.filter(room => room.status === 'band').length,
      andarGuest
    };

    const abhiRoomBaki = activeRoomDue.reduce(
      (sum, booking) => sum + Number(booking.dueAmount || 0),
      0
    );

    const abhiBanquetBaki = activeBanquetDue.reduce(
      (sum, booking) =>
        sum + Math.max(
          0,
          Number(booking.totalAmount || 0) -
          Number(booking.advanceAmount || 0)
        ),
      0
    );

    res.json({
      success: true,
      hotelName: hotel.hotelName,
      mode: hotel.mode,
      period: req.query.month || req.query.date || 'aaj',

      // Purane dashboard ke liye same naam
      totalOrder: hisab.foodOrders.length,
      bikri: hisab.bikri,
      cashAaya: hisab.cashAaya,
      upiAaya: hisab.upiAaya,
      grahakUdhaar: hisab.grahakUdhaar,
      gst: hisab.gst,
      totalKharcha: hisab.totalKharcha,
      supplierUdhaar: hisab.supplierUdhaar,
      munafa: hisab.munafa,
      haathMeAaya: hisab.haathMeAaya,

      // Naya alag-alag hisaab
      khana: {
        order: hisab.foodOrders.length,
        bikri: hisab.khanaBikri,
        cash: hisab.foodCash,
        upi: hisab.foodUpi,
        udhaar: hisab.khanaUdhaar,
        gst: hisab.khanaGst
      },

      room: {
        checkoutGuest: hisab.roomBookings.length,
        bikri: hisab.roomBikri,
        guestBill: hisab.roomGuestBill,
        khanaCharge: hisab.roomKhana,
        cash: hisab.roomCash,
        upi: hisab.roomUpi,
        udhaar: hisab.roomUdhaar,
        gst: hisab.roomGst,
        ginati: roomGinati,
        abhiBaki: abhiRoomBaki
      },

      banquet: {
        party: hisab.banquetBookings.length,
        bikri: hisab.banquetBikri,
        advanceMila: hisab.banquetAdvance,
        udhaar: hisab.banquetUdhaar,
        aaneWali: aaneWaliBanquet,
        abhiBaki: abhiBanquetBaki
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// 2. KAUNSA ITEM SABSE JYADA BIKA
router.get('/:hotelId/top-items', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      createdAt: dateRange(req),
      status: 'complete'
    }).lean();

    const ginati = {};

    orders.forEach(order => {
      order.items.forEach(item => {
        if (item.kotStatus === 'cancel') return;

        if (!ginati[item.name]) {
          ginati[item.name] = {
            name: item.name,
            qty: 0,
            paisa: 0
          };
        }

        ginati[item.name].qty += item.qty;
        ginati[item.name].paisa += item.price * item.qty;
      });
    });

    const list = Object.values(ginati)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 20);

    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// 3. TABLE / ROOM / PARCEL / DELIVERY / BANQUET
router.get('/:hotelId/order-type', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const range = dateRange(req);
    const hisab = await periodHisab(req.params.hotelId, range);

    const naam = {
      table: '🪑 Table',
      room: '🛏️ Room Service',
      parcel: '📦 Parcel',
      delivery: '🛵 Delivery',
      online: '📱 Online'
    };

    const map = {};

    hisab.foodOrders.forEach(order => {
      if (!map[order.orderType]) {
        map[order.orderType] = {
          type: order.orderType,
          naam: naam[order.orderType] || order.orderType,
          order: 0,
          bikri: 0
        };
      }

      map[order.orderType].order++;
      map[order.orderType].bikri +=
        Number(order.totalAmount || 0);
    });

    const data = Object.values(map);

    if (hotel.mode === 'hotel') {
      data.push({
        type: 'room-booking',
        naam: '🏨 Room Booking',
        order: hisab.roomBookings.length,
        bikri: hisab.roomBikri
      });

      data.push({
        type: 'banquet',
        naam: '🎉 Banquet / Party',
        order: hisab.banquetBookings.length,
        bikri: hisab.banquetBikri
      });
    }

    res.json({
      success: true,
      data: data.sort((a, b) => b.bikri - a.bikri)
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// 4. PICHLE 7 DIN KA GRAPH
router.get('/:hotelId/last7days', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const data = [];

    for (let i = 6; i >= 0; i--) {
      const din = new Date();
      din.setDate(din.getDate() - i);
      din.setHours(0, 0, 0, 0);

      const agla = new Date(din);
      agla.setDate(agla.getDate() + 1);

      const hisab = await periodHisab(
        req.params.hotelId,
        { $gte: din, $lt: agla }
      );

      data.push({
        date: din.toISOString().slice(0, 10),
        bikri: hisab.bikri,
        khanaBikri: hisab.khanaBikri,
        roomBikri: hisab.roomBikri,
        banquetBikri: hisab.banquetBikri,
        kharcha: hisab.totalKharcha,
        order: hisab.foodOrders.length,
        roomGuest: hisab.roomBookings.length,
        party: hisab.banquetBookings.length
      });
    }

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

module.exports = router;