// LOCATION: server/routes/hotel/order.routes.js - V7 HOTEL SYSTEM - ROOM SERVICE + AUTO BILL + OWNER PURANE BILL - FULL CODE
// MOUNT: app.use('/api/hotel/order', require('./routes/hotel/order.routes'))
// V7: Room guest ka khana order kitchen me jayega aur checkout bill me judega

const express = require('express');
const router = express.Router();

const FoodOrder = require('../../models/hotel/FoodOrder');
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const MenuItem = require('../../models/hotel/MenuItem');
const HotelRoom = require('../../models/hotel/HotelRoom');
const RoomBooking = require('../../models/hotel/RoomBooking');
const { authenticateToken } = require('../../middleware/authenticateToken');
const { directUpiPaymentInfo } = require('../../utils/directUpi');

async function apnaHotel(hotelId, userId) {
  return Hotel.findOne({ _id: hotelId, ownerId: userId });
}

function socketBhejo(req, event, data) {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
}

function phoneSaaf(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function regexSaaf(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function paymentTimingSelect(hotel, customerChoice) {
  const setting = hotel.orderSettings?.paymentTiming || 'both';
  if (setting === 'pay-first') return 'pay-first';
  if (setting === 'pay-later') return 'pay-later';
  return customerChoice === 'pay-first' ? 'pay-first' : 'pay-later';
}

function shuruaatiStatus(hotel, paymentTiming) {
  if (hotel.orderSettings?.approvalRequired !== false) return 'pending-approval';
  return paymentTiming === 'pay-first' ? 'payment-pending' : 'kot-gaya';
}

function paymentQrSamaySet(order, hotel) {
  const minute = hotel.paymentSettings?.qrExpiryMin || 10;
  order.paymentQrExpiresAt = new Date(Date.now() + minute * 60000);
}

function orderPaymentInfo(hotel, order) {
  if (!hotel || !order) return null;
  if (!['payment-pending', 'bill-bana'].includes(order.status)) return null;

  const baki = Math.max(0, order.totalAmount - order.paidAmount);
  if (!baki) return null;

  try {
    const payment = directUpiPaymentInfo({
      paymentSettings: hotel.paymentSettings,
      businessName: hotel.hotelName,
      amount: baki,
      reference: order.orderNo,
      note: 'Hotel Bill ' + (order.billNo || order.orderNo) +
        (order.tableNo ? ' Table ' + order.tableNo : '') +
        (order.roomNo ? ' Room ' + order.roomNo : ''),
      expiryMin: hotel.paymentSettings?.qrExpiryMin || 10
    });

    if (order.paymentQrExpiresAt) payment.expiresAt = order.paymentQrExpiresAt;
    payment.claimStatus = order.paymentClaimStatus || 'none';
    payment.claimedAt = order.paymentClaimedAt || null;
    payment.utr = order.paymentUtr || '';
    payment.billNo = order.billNo || 0;
    payment.finalPayment = order.status === 'bill-bana';
    return payment;
  } catch (e) {
    return { enabled: false, message: e.message };
  }
}

async function orderResponseData(hotel, order) {
  const data = order.toObject ? order.toObject() : order;
  data.payment = orderPaymentInfo(hotel, order);

  const baki = Math.max(0, data.totalAmount - data.paidAmount);
  const phone = phoneSaaf(data.customer?.phone);
  const roomBillWala =
    data.orderType === 'room' &&
    data.roomBillMeJudega &&
    data.roomBookingId;

  data.bill = data.billNo ? {
    billNo: data.billNo,
    totalAmount: data.totalAmount,
    paidAmount: data.paidAmount,
    dueAmount: baki,
    paymentDone: baki <= 0,
    paymentStatus: data.paymentStatus,
    paymentMode: data.paymentMode || '',
    sentToProfile: phone.length === 10,
    profileText: phone.length === 10
      ? 'Bill customer ke Profile ke My Bills me bhej diya gaya hai'
      : 'Bill ban gaya hai',
    generatedAt: data.billGeneratedAt || null,
    updatedAt: data.billUpdatedAt || null
  } : roomBillWala ? {
    billNo: 0,
    totalAmount: data.totalAmount,
    paidAmount: data.paidAmount,
    dueAmount: baki,
    paymentDone: false,
    paymentStatus: data.paymentStatus,
    paymentMode: 'udhaar',
    sentToProfile: false,
    profileText: 'Khana ka paisa guest ke checkout bill me jud gaya hai',
    generatedAt: null,
    updatedAt: data.updatedAt || null
  } : null;

  return data;
}

async function itemsTaiyaar(hotelId, bhejeHueItems) {
  if (!Array.isArray(bhejeHueItems) || !bhejeHueItems.length) {
    throw new Error('Pehle menu se item select karein');
  }

  const ids = bhejeHueItems.map(i => i.menuItemId).filter(Boolean);
  const menuItems = await MenuItem.find({
    _id: { $in: ids },
    hotelId,
    isAvailable: true
  });

  const menuMap = new Map(menuItems.map(i => [String(i._id), i]));
  const finalItems = [];

  for (const item of bhejeHueItems) {
    const menuItem = menuMap.get(String(item.menuItemId));

    if (!menuItem) {
      throw new Error('Kuch items ab available nahi hain. Menu refresh karke dobara try karein');
    }

    const size =
      item.size === 'half' && menuItem.halfPrice > 0
        ? 'half'
        : 'full';

    finalItems.push({
      menuItemId: menuItem._id,
      name: menuItem.name,
      price: size === 'half' ? menuItem.halfPrice : menuItem.price,
      qty: Math.min(Math.max(Number(item.qty) || 1, 1), 50),
      size,
      note: String(item.note || '').trim(),
      kotStatus: 'pending'
    });
  }

  return finalItems;
}

async function tableOrderChalu(req, order) {
  if (!order.tableId) return;

  await HotelTable.findByIdAndUpdate(order.tableId, {
    status: 'bhara',
    currentOrderId: order._id
  });

  socketBhejo(req, 'hotel-table-changed', {
    hotelId: order.hotelId,
    tableId: order.tableId,
    status: 'bhara'
  });
}

async function kotBhejo(req, order) {
  order.status = 'kot-gaya';
  order.kotAt = new Date();
  await order.save();
  await tableOrderChalu(req, order);

  socketBhejo(req, 'hotel-kot-new', {
    hotelId: order.hotelId,
    orderId: order._id,
    tableNo: order.tableNo,
    roomNo: order.roomNo || '',
    orderType: order.orderType
  });

  socketBhejo(req, 'hotel-order-updated', {
    hotelId: order.hotelId,
    orderId: order._id,
    status: order.status,
    billNo: order.billNo || 0,
    paymentStatus: order.paymentStatus,
    roomNo: order.roomNo || ''
  });

  return order;
}

async function puranePendingOrderBand(hotel) {
  const minute = hotel.orderSettings?.approvalTimeoutMin || 10;
  const samay = new Date(Date.now() - minute * 60000);

  await FoodOrder.updateMany(
    {
      hotelId: hotel._id,
      status: 'pending-approval',
      createdAt: { $lte: samay }
    },
    {
      status: 'rejected',
      rejectedAt: new Date(),
      rejectReason: 'Hotel ne samay par order accept nahi kiya',
      paymentStatus: 'cancel'
    }
  );
}

function orderMessage(order) {
  if (order.orderType === 'room') {
    if (order.status === 'kot-gaya') {
      return 'Room ' + order.roomNo +
        ' ka khana kitchen me ban raha hai. Paisa checkout bill me judega';
    }
    if (order.status === 'ready') {
      return 'Room ' + order.roomNo + ' ka khana ready hai';
    }
    if (order.status === 'complete') {
      return order.roomBillMeJudega
        ? 'Khana Room ' + order.roomNo +
          ' me pahuch gaya hai. Paisa checkout bill me jud gaya hai'
        : 'Room ' + order.roomNo + ' ka order complete ho gaya hai';
    }
  }

  if (order.status === 'pending-approval') {
    return 'Order hotel ko bhej diya gaya hai. Owner accept karega tab order aage badhega';
  }

  if (order.status === 'payment-pending') {
    if (order.paymentClaimStatus === 'claimed') {
      return 'Payment ki jaankari hotel ko bhej di gayi hai. Owner confirm karega tab order kitchen me jayega';
    }
    return 'Order accept ho gaya hai. UPI payment complete karein, owner confirm karega tab order kitchen me jayega';
  }

  if (order.status === 'kot-gaya') {
    return order.paymentStatus === 'paid'
      ? 'Payment Done. Bill aapke Profile ke My Bills me bhej diya gaya hai. Khana kitchen me ban raha hai'
      : 'Order kitchen me bhej diya gaya hai';
  }

  if (order.status === 'ready') return 'Khana ready hai';

  if (order.status === 'served') {
    return order.paidAmount >= order.totalAmount
      ? 'Payment Done. Order complete ho gaya hai. Bill aapke Profile ke My Bills me bhej diya gaya hai'
      : 'Khana serve ho gaya hai';
  }

  if (order.status === 'bill-bana') {
    if (order.paymentClaimStatus === 'claimed') {
      return 'Bill ' + order.billNo +
        ' ban gaya hai. Payment confirm hone ka wait karein. Bill Profile ke My Bills me bhej diya gaya hai';
    }
    return 'Bill ' + order.billNo +
      ' ban gaya hai. Payment karein, owner approve karte hi order complete ho jayega. Bill Profile ke My Bills me bhej diya gaya hai';
  }

  if (order.status === 'complete') {
    return order.paymentStatus === 'paid'
      ? 'Payment Done. Order complete ho gaya hai. Bill aapke Profile ke My Bills me bhej diya gaya hai'
      : 'Order complete ho gaya hai. Bill aapke Profile ke My Bills me bhej diya gaya hai';
  }

  if (order.status === 'rejected') {
    return order.rejectReason || 'Hotel ne order accept nahi kiya';
  }

  return 'Order mil gaya hai';
}

// 1. OWNER: Table par direct order kholna
router.post('/table/open', authenticateToken, async (req, res) => {
  try {
    const { hotelId, tableId, items, customer } = req.body;
    const hotel = await apnaHotel(hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
    }

    const table = await HotelTable.findOne({ _id: tableId, hotelId });
    if (!table) {
      return res.status(404).json({ success: false, error: 'Table nahi mili' });
    }

    if (table.currentOrderId) {
      const purana = await FoodOrder.findById(table.currentOrderId);

      if (purana && !['complete', 'cancel', 'rejected'].includes(purana.status)) {
        return res.json({
          success: true,
          data: await orderResponseData(hotel, purana),
          message: 'Is table par order pehle se khula hai'
        });
      }
    }

    const order = new FoodOrder({
      hotelId,
      orderType: 'table',
      orderSource: 'owner',
      tableId,
      tableNo: table.tableNo,
      items: items || [],
      customer: customer || {},
      gstPercent: hotel.gstPercent,
      paymentTiming: 'pay-later',
      status: 'khula'
    });

    await order.save();

    table.status = 'bhara';
    table.currentOrderId = order._id;
    await table.save();

    socketBhejo(req, 'hotel-table-changed', {
      hotelId,
      tableId,
      status: 'bhara'
    });

    res.status(201).json({
      success: true,
      data: await orderResponseData(hotel, order)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 2. OWNER: Room Service order
// Body: hotelId, roomBookingId, items, note, roomBillMeJudega
router.post('/room-service', authenticateToken, async (req, res) => {
  try {
    const {
      hotelId,
      roomBookingId,
      items,
      note
    } = req.body;

    const roomBillMeJudega =
      req.body.roomBillMeJudega !== false;

    const hotel = await apnaHotel(hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    if (hotel.mode !== 'hotel') {
      return res.status(400).json({
        success: false,
        error: 'Room Service sirf Hotel mode me chalegi'
      });
    }

    const booking = await RoomBooking.findOne({
      _id: roomBookingId,
      hotelId
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Guest booking nahi mili'
      });
    }

    if (booking.status !== 'check-in') {
      return res.status(400).json({
        success: false,
        error: 'Guest room me hai hi nahi. Pehle check-in karein'
      });
    }

    const room = await HotelRoom.findOne({
      _id: booking.roomId,
      hotelId,
      isLive: true
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room nahi mila'
      });
    }

    const finalItems = await itemsTaiyaar(hotelId, items);

    const order = new FoodOrder({
      hotelId,
      orderType: 'room',
      orderSource: 'owner',

      roomId: room._id,
      roomNo: room.roomNo,
      roomBookingId: booking._id,
      roomBillMeJudega,

      customer: {
        name: booking.guest.name,
        phone: booking.guest.phone,
        address: 'Room ' + room.roomNo
      },

      customerId: booking.customerUserId || null,
      customerUniversalId: booking.customerUniversalId || '',

      items: finalItems,
      gstPercent: hotel.gstPercent,
      paymentTiming: 'pay-later',

      paymentMode: roomBillMeJudega ? 'udhaar' : '',
      paymentStatus: roomBillMeJudega ? 'udhaar' : 'pending',

      status: 'kot-gaya',
      kotAt: new Date(),
      note: String(note || '').trim()
    });

    await order.save();

    socketBhejo(req, 'hotel-kot-new', {
      hotelId,
      orderId: order._id,
      roomNo: room.roomNo,
      orderType: 'room'
    });

    socketBhejo(req, 'hotel-order-updated', {
      hotelId,
      orderId: order._id,
      roomNo: room.roomNo,
      status: order.status,
      paymentStatus: order.paymentStatus
    });

    const updatedBooking =
      await RoomBooking.findById(booking._id).lean();

    res.status(201).json({
      success: true,
      data: await orderResponseData(hotel, order),
      booking: updatedBooking,
      message: roomBillMeJudega
        ? 'Room ' + room.roomNo +
          ' ka khana kitchen me chala gaya hai. Paisa checkout bill me judega'
        : 'Room ' + room.roomNo +
          ' ka khana kitchen me chala gaya hai. Paisa alag se lena hai'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 3. OWNER: Ek guest ke saare room service order
router.get('/room-service/:roomBookingId', authenticateToken, async (req, res) => {
  try {
    const booking = await RoomBooking.findById(req.params.roomBookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Guest booking nahi mili'
      });
    }

    const hotel = await apnaHotel(booking.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye booking aapki nahi hai'
      });
    }

    const orders = await FoodOrder.find({
      roomBookingId: booking._id,
      orderType: 'room'
    }).sort({ createdAt: -1 });

    const data = [];
    for (const order of orders) {
      data.push(await orderResponseData(hotel, order));
    }

    const kulKhana = orders
      .filter(order => !['cancel', 'rejected'].includes(order.status))
      .reduce((sum, order) => sum + order.totalAmount, 0);

    const checkoutMeJuda = orders
      .filter(order =>
        order.roomBillMeJudega &&
        !['cancel', 'rejected'].includes(order.status)
      )
      .reduce((sum, order) =>
        sum + Math.max(0, order.totalAmount - order.paidAmount), 0);

    res.json({
      success: true,
      count: data.length,
      kulKhana,
      checkoutMeJuda,
      booking,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. CUSTOMER: Dine-In order
router.post('/dine-in', async (req, res) => {
  try {
    const { hotelId, tableId, items, customer, note, paymentTiming } = req.body;
    const customerPhone = phoneSaaf(customer?.phone);
    const customerName = String(customer?.name || '').trim();

    if (!hotelId || !tableId) {
      return res.status(400).json({ success: false, error: 'Hotel aur table select karein' });
    }

    if (!customerName || customerPhone.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Naam aur 10 digit mobile number zaroori hai'
      });
    }

    const hotel = await Hotel.findById(hotelId);

    if (!hotel || !hotel.isLive) {
      return res.status(404).json({ success: false, error: 'Hotel abhi live nahi hai' });
    }

    if (!hotel.isOpen) {
      return res.status(400).json({ success: false, error: 'Hotel abhi band hai' });
    }

    await puranePendingOrderBand(hotel);

    const table = await HotelTable.findOne({
      _id: tableId,
      hotelId,
      isActive: true
    });

    if (!table) {
      return res.status(404).json({ success: false, error: 'Table nahi mili' });
    }

    if (table.isLive === false || table.status === 'band') {
      return res.status(400).json({
        success: false,
        error: 'Ye table abhi band hai. Dusri table select karein'
      });
    }

    if (
      table.status === 'booked' &&
      table.bookedFor?.phone &&
      phoneSaaf(table.bookedFor.phone) !== customerPhone
    ) {
      return res.status(400).json({
        success: false,
        error: 'Ye table kisi aur customer ke liye booked hai'
      });
    }

    const finalItems = await itemsTaiyaar(hotelId, items);

    if (table.currentOrderId) {
      const puranaOrder = await FoodOrder.findById(table.currentOrderId);

      if (
        puranaOrder &&
        !['complete', 'cancel', 'rejected'].includes(puranaOrder.status)
      ) {
        if (phoneSaaf(puranaOrder.customer?.phone) !== customerPhone) {
          return res.status(400).json({
            success: false,
            error: 'Is table par pehle se koi aur customer baitha hai'
          });
        }

        if (puranaOrder.status === 'payment-pending') {
          return res.status(400).json({
            success: false,
            error: 'Pehle pending payment complete karein, phir aur items jodein'
          });
        }

        finalItems.forEach(item => puranaOrder.items.push(item));

        if (['ready', 'served', 'bill-bana'].includes(puranaOrder.status)) {
          puranaOrder.status = 'kot-gaya';
          puranaOrder.kotAt = new Date();
          puranaOrder.paymentClaimStatus = 'none';
          puranaOrder.paymentClaimAmount = 0;
        }

        if (note) puranaOrder.note = String(note).trim();

        await puranaOrder.save();
        await tableOrderChalu(req, puranaOrder);

        socketBhejo(req, 'hotel-kot-new', {
          hotelId,
          orderId: puranaOrder._id,
          tableNo: table.tableNo,
          orderType: 'table'
        });

        return res.json({
          success: true,
          data: await orderResponseData(hotel, puranaOrder),
          message: orderMessage(puranaOrder)
        });
      }
    }

    if (table.status === 'bill') {
      return res.status(400).json({
        success: false,
        error: 'Is table ka bill ban raha hai. Kuch der baad try karein'
      });
    }

    const pendingOrder = await FoodOrder.findOne({
      hotelId,
      tableId,
      status: { $in: ['pending-approval', 'payment-pending'] }
    });

    if (
      pendingOrder &&
      phoneSaaf(pendingOrder.customer?.phone) !== customerPhone
    ) {
      return res.status(400).json({
        success: false,
        error: 'Is table ka ek order pehle se pending hai'
      });
    }

    if (pendingOrder) {
      if (pendingOrder.status === 'payment-pending') {
        return res.status(400).json({
          success: false,
          error: 'Pehle pending payment complete karein'
        });
      }

      finalItems.forEach(item => pendingOrder.items.push(item));
      await pendingOrder.save();

      socketBhejo(req, 'hotel-order-new', {
        hotelId,
        orderId: pendingOrder._id,
        tableNo: table.tableNo,
        orderType: 'table'
      });

      return res.json({
        success: true,
        data: await orderResponseData(hotel, pendingOrder),
        message: orderMessage(pendingOrder)
      });
    }

    const finalPaymentTiming =
      paymentTimingSelect(hotel, paymentTiming);

    const status =
      shuruaatiStatus(hotel, finalPaymentTiming);

    const order = new FoodOrder({
      hotelId,
      orderType: 'table',
      orderSource: 'customer',
      tableId: table._id,
      tableNo: table.tableNo,
      items: finalItems,
      customer: {
        name: customerName,
        phone: customerPhone,
        address: ''
      },
      gstPercent: hotel.gstPercent,
      paymentTiming: finalPaymentTiming,
      paymentMethodDetail:
        finalPaymentTiming === 'pay-first' ? 'direct-upi' : '',
      status,
      note: String(note || '').trim()
    });

    if (status === 'payment-pending') {
      paymentQrSamaySet(order, hotel);
    }

    await order.save();

    if (status === 'kot-gaya') {
      await kotBhejo(req, order);
    } else {
      socketBhejo(req, 'hotel-order-new', {
        hotelId,
        orderId: order._id,
        tableNo: table.tableNo,
        orderType: 'table',
        status: order.status
      });
    }

    res.status(201).json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 5. CUSTOMER: Parcel / Delivery order
router.post('/parcel', async (req, res) => {
  try {
    const { hotelId, items, customer, orderType, paymentTiming } = req.body;
    const finalOrderType =
      orderType === 'delivery' ? 'delivery' : 'parcel';

    const customerPhone = phoneSaaf(customer?.phone);
    const customerName = String(customer?.name || '').trim();

    if (!customerName || customerPhone.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Naam aur 10 digit mobile number zaroori hai'
      });
    }

    if (
      finalOrderType === 'delivery' &&
      !String(customer?.address || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        error: 'Delivery ke liye address zaroori hai'
      });
    }

    const hotel = await Hotel.findById(hotelId);

    if (!hotel || !hotel.isLive) {
      return res.status(404).json({
        success: false,
        error: 'Hotel abhi live nahi hai'
      });
    }

    if (!hotel.isOpen) {
      return res.status(400).json({
        success: false,
        error: 'Hotel abhi band hai'
      });
    }

    if (
      finalOrderType === 'delivery' &&
      !hotel.features?.delivery
    ) {
      return res.status(400).json({
        success: false,
        error: 'Is hotel par delivery available nahi hai'
      });
    }

    await puranePendingOrderBand(hotel);

    const finalItems = await itemsTaiyaar(hotelId, items);
    const finalPaymentTiming =
      paymentTimingSelect(hotel, paymentTiming);
    const status =
      shuruaatiStatus(hotel, finalPaymentTiming);

    const order = new FoodOrder({
      hotelId,
      orderType: finalOrderType,
      orderSource: 'customer',
      items: finalItems,
      customer: {
        name: customerName,
        phone: customerPhone,
        address: String(customer?.address || '').trim()
      },
      gstPercent: hotel.gstPercent,
      deliveryCharge:
        finalOrderType === 'delivery'
          ? hotel.deliveryCharge
          : 0,
      paymentTiming: finalPaymentTiming,
      paymentMethodDetail:
        finalPaymentTiming === 'pay-first' ? 'direct-upi' : '',
      status
    });

    if (status === 'payment-pending') {
      paymentQrSamaySet(order, hotel);
    }

    await order.save();

    if (status === 'kot-gaya') {
      await kotBhejo(req, order);
    } else {
      socketBhejo(req, 'hotel-order-new', {
        hotelId,
        orderId: order._id,
        tableNo:
          finalOrderType === 'delivery' ? 'DELIVERY' : 'PARCEL',
        orderType: finalOrderType,
        status: order.status
      });
    }

    res.status(201).json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 6. OWNER: Pending approval/payment orders
router.get('/pending/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    await puranePendingOrderBand(hotel);

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      $or: [
        {
          status: {
            $in: ['pending-approval', 'payment-pending']
          }
        },
        {
          status: 'bill-bana',
          paymentClaimStatus: 'claimed'
        }
      ]
    }).sort({ createdAt: 1 });

    const data = [];
    for (const order of orders) {
      data.push(await orderResponseData(hotel, order));
    }

    res.json({
      success: true,
      count: orders.length,
      approvalCount: orders.filter(
        o => o.status === 'pending-approval'
      ).length,
      paymentCount: orders.filter(
        o => ['payment-pending', 'bill-bana'].includes(o.status)
      ).length,
      paymentClaimCount: orders.filter(
        o => o.paymentClaimStatus === 'claimed'
      ).length,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7. OWNER: Order Accept
router.post('/:id/accept', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (order.status !== 'pending-approval') {
      return res.status(400).json({
        success: false,
        error: 'Ye order approval ke liye pending nahi hai'
      });
    }

    order.acceptedAt = new Date();
    order.rejectReason = '';

    if (
      order.paymentTiming === 'pay-first' &&
      order.paidAmount < order.totalAmount
    ) {
      order.status = 'payment-pending';
      order.paymentMethodDetail = 'direct-upi';
      order.paymentClaimStatus = 'none';
      order.paymentClaimedAt = null;
      order.paymentClaimAmount = 0;
      paymentQrSamaySet(order, hotel);
      await order.save();

      socketBhejo(req, 'hotel-order-updated', {
        hotelId: order.hotelId,
        orderId: order._id,
        status: order.status
      });

      return res.json({
        success: true,
        data: await orderResponseData(hotel, order),
        message: 'Order accept ho gaya hai. Customer ko UPI QR mil gaya hai. Payment confirm hone par KOT kitchen me jayega'
      });
    }

    await kotBhejo(req, order);

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: 'Order accept ho gaya hai aur KOT kitchen me bhej diya gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8. OWNER: Order Reject
router.post('/:id/reject', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (!['pending-approval', 'payment-pending'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Kitchen me gaya hua order yahan se reject nahi hoga'
      });
    }

    order.status = 'rejected';
    order.rejectedAt = new Date();
    order.rejectReason =
      String(req.body.reason || '').trim() ||
      'Hotel ne order accept nahi kiya';
    order.paymentStatus =
      order.paidAmount > 0 ? 'refund-pending' : 'cancel';
    order.items.forEach(item => item.kotStatus = 'cancel');
    await order.save();

    if (order.tableId) {
      await HotelTable.updateOne(
        {
          _id: order.tableId,
          currentOrderId: order._id
        },
        {
          status: 'khali',
          currentOrderId: null,
          bookedFor: { name: '', phone: '', time: null }
        }
      );
    }

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      reason: order.rejectReason
    });

    res.json({
      success: true,
      data: order,
      message: 'Order reject kar diya gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. CUSTOMER: Maine payment kar diya
router.post('/:id/payment-claim', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    if (
      phoneSaaf(req.body.customerPhone) !==
      phoneSaaf(order.customer?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    if (!['payment-pending', 'bill-bana'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Is order ka payment pending nahi hai'
      });
    }

    const hotel = await Hotel.findById(order.hotelId);
    const utr = String(req.body.utr || '')
      .replace(/\s+/g, '')
      .trim()
      .toUpperCase();

    if (hotel?.paymentSettings?.utrRequired && utr.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Payment ka UTR/reference number likhein'
      });
    }

    if (utr) {
      const puranaOrder = await FoodOrder.findOne({
        paymentUtr: utr,
        _id: { $ne: order._id }
      });

      if (puranaOrder) {
        return res.status(400).json({
          success: false,
          error: 'Ye UTR/reference number pehle kisi order me use ho chuka hai'
        });
      }

      order.paymentUtr = utr;
      order.paymentReference = utr;
    }

    order.paymentClaimStatus = 'claimed';
    order.paymentClaimedAt = new Date();
    order.paymentClaimAmount =
      Math.max(0, order.totalAmount - order.paidAmount);
    order.paymentMethodDetail = 'direct-upi';
    order.paymentMode = 'upi';
    order.paymentRejectReason = '';
    await order.save();

    socketBhejo(req, 'hotel-payment-claimed', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      roomNo: order.roomNo || '',
      amount: order.paymentClaimAmount,
      utr: order.paymentUtr || '',
      billNo: order.billNo || 0,
      finalPayment: order.status === 'bill-bana'
    });

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      paymentClaimStatus: order.paymentClaimStatus
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: 'Payment ki jaankari hotel ko bhej di gayi hai. Owner soundbox/bank alert dekhkar confirm karega'
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'Ye UTR/reference number pehle use ho chuka hai'
      });
    }

    res.status(500).json({ success: false, error: err.message });
  }
});

// 10. OWNER: Payment approve
router.post('/:id/confirm-payment', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (!['payment-pending', 'bill-bana'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Is order ka payment pending nahi hai'
      });
    }

    const baki = Math.max(0, order.totalAmount - order.paidAmount);
    const bhejaAmount = Number(req.body.amount) || baki;
    const finalPaidAmount =
      bhejaAmount >= order.totalAmount
        ? bhejaAmount
        : order.paidAmount + bhejaAmount;

    if (finalPaidAmount < order.totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'Poora payment lena hoga. Baki ₹' + baki + ' hai'
      });
    }

    const finalBillPayment = order.status === 'bill-bana';

    order.paidAmount = finalPaidAmount;
    order.paymentMode = req.body.paymentMode || 'upi';
    order.paymentMethodDetail =
      order.paymentMode === 'upi'
        ? 'direct-upi'
        : order.paymentMode;
    order.paymentStatus = 'paid';
    order.paymentAt = new Date();
    order.paymentClaimStatus = 'confirmed';
    order.paymentConfirmedAt = new Date();
    order.paymentConfirmedBy = req.userId;
    order.paymentReference =
      String(req.body.paymentReference || order.paymentUtr || '').trim();

    if (finalBillPayment) {
      order.status = 'complete';
      order.completedAt = new Date();
      await order.save();

      socketBhejo(req, 'hotel-order-updated', {
        hotelId: order.hotelId,
        orderId: order._id,
        tableNo: order.tableNo,
        roomNo: order.roomNo || '',
        status: order.status,
        paymentStatus: order.paymentStatus,
        billNo: order.billNo
      });

      socketBhejo(req, 'hotel-table-changed', {
        hotelId: order.hotelId,
        tableId: order.tableId,
        status: 'khali'
      });
    } else {
      await kotBhejo(req, order);
    }

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: finalBillPayment
        ? 'Payment Done. Order complete ho gaya hai. Bill customer ke Profile ke My Bills me bhej diya gaya hai'
        : 'Payment Done. Bill customer ke Profile ke My Bills me bhej diya gaya hai aur KOT kitchen me chala gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 11. OWNER: Payment nahi aaya
router.post('/:id/payment-not-received', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (!['payment-pending', 'bill-bana'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Is order ka payment pending nahi hai'
      });
    }

    order.paymentClaimStatus = 'rejected';
    order.paymentRejectReason =
      String(req.body.reason || '').trim() ||
      'Hotel ko abhi payment nahi mila hai';
    order.paymentUtr = undefined;
    order.paymentReference = '';
    paymentQrSamaySet(order, hotel);
    await order.save();

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      paymentClaimStatus: order.paymentClaimStatus,
      reason: order.paymentRejectReason
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: 'Customer ko bata diya gaya hai ki payment abhi nahi mila'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 12. CUSTOMER: Order status + bill + payment QR
router.get('/status/:id', async (req, res) => {
  try {
    let order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    if (
      phoneSaaf(req.query.phone) !==
      phoneSaaf(order.customer?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    const hotel = await Hotel.findById(order.hotelId);

    if (hotel) {
      await puranePendingOrderBand(hotel);
      order = await FoodOrder.findById(req.params.id);

      if (order.status === 'served') {
        await order.save();
      }

      if (
        ['payment-pending', 'bill-bana'].includes(order.status) &&
        order.paymentClaimStatus !== 'claimed' &&
        (
          !order.paymentQrExpiresAt ||
          new Date(order.paymentQrExpiresAt) <= new Date()
        )
      ) {
        paymentQrSamaySet(order, hotel);
        await order.save();
      }
    }

    const data = await orderResponseData(hotel, order);

    data.hotel = hotel ? {
      _id: hotel._id,
      hotelName: hotel.hotelName,
      phone: hotel.phone,
      mode: hotel.mode,
      orderSettings: hotel.orderSettings,
      paymentSettings: {
        directUpiEnabled:
          !!hotel.paymentSettings?.directUpiEnabled,
        soundboxAvailable:
          !!hotel.paymentSettings?.soundboxAvailable
      }
    } : null;

    res.json({
      success: true,
      data,
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 13. CUSTOMER: Aur items jodna
router.post('/:id/customer-add-items', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    if (
      phoneSaaf(req.body.customerPhone) !==
      phoneSaaf(order.customer?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    if (['complete', 'cancel', 'rejected'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Is order me ab items nahi judege'
      });
    }

    if (order.status === 'payment-pending') {
      return res.status(400).json({
        success: false,
        error: 'Pehle pending payment complete karein'
      });
    }

    const finalItems =
      await itemsTaiyaar(order.hotelId, req.body.items);

    finalItems.forEach(item => order.items.push(item));

    if (['ready', 'served', 'bill-bana'].includes(order.status)) {
      order.status = 'kot-gaya';
      order.kotAt = new Date();
      order.paymentClaimStatus = 'none';
      order.paymentClaimAmount = 0;
    }

    await order.save();
    await tableOrderChalu(req, order);

    socketBhejo(req, 'hotel-kot-new', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      roomNo: order.roomNo || '',
      orderType: order.orderType
    });

    const hotel = await Hotel.findById(order.hotelId);

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 14. CUSTOMER: Bill mangna
router.post('/:id/request-bill', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    if (
      phoneSaaf(req.body.customerPhone) !==
      phoneSaaf(order.customer?.phone)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Mobile number match nahi hua'
      });
    }

    if (
      order.orderType === 'room' &&
      order.roomBillMeJudega
    ) {
      const hotel = await Hotel.findById(order.hotelId);

      return res.json({
        success: true,
        data: await orderResponseData(hotel, order),
        message: 'Khana ka paisa checkout bill me judega. Alag bill nahi banega'
      });
    }

    if (
      !['kot-gaya', 'ready', 'served', 'bill-bana', 'complete']
        .includes(order.status)
    ) {
      return res.status(400).json({
        success: false,
        error: 'Order kitchen me jaane ke baad hi bill banega'
      });
    }

    const hotel = await Hotel.findById(order.hotelId);

    if (order.status !== 'complete') {
      order.status = 'bill-bana';
      if (hotel) paymentQrSamaySet(order, hotel);
      await order.save();
    }

    if (order.tableId && order.status === 'bill-bana') {
      await HotelTable.findByIdAndUpdate(order.tableId, {
        status: 'bill',
        currentOrderId: order._id
      });
    }

    socketBhejo(req, 'hotel-bill-requested', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      roomNo: order.roomNo || '',
      billNo: order.billNo,
      status: order.status
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 15. OWNER: Items jodna
router.post('/:id/add-items', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (['complete', 'cancel', 'rejected'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Order band ho chuka hai'
      });
    }

    (req.body.items || []).forEach(item => order.items.push(item));

    if (
      ['khula', 'ready', 'served', 'bill-bana']
        .includes(order.status)
    ) {
      order.status = 'kot-gaya';
      order.kotAt = new Date();
      order.paymentClaimStatus = 'none';
      order.paymentClaimAmount = 0;
    }

    await order.save();
    await tableOrderChalu(req, order);

    if (order.status === 'kot-gaya') {
      socketBhejo(req, 'hotel-kot-new', {
        hotelId: order.hotelId,
        orderId: order._id,
        tableNo: order.tableNo,
        roomNo: order.roomNo || '',
        orderType: order.orderType
      });
    }

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: order.orderType === 'room'
        ? 'Items jud gaye hain. Paisa checkout bill me judega'
        : 'Items jud gaye hain. Bill customer ke My Bills me update ho gaya hai'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 16. KITCHEN: Approved KOT
router.get('/kitchen/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      status: 'kot-gaya',
      'items.kotStatus': { $in: ['pending', 'bann-raha'] }
    }).sort({ kotAt: 1, createdAt: 1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 17. KITCHEN: Item status
router.patch('/:id/item/:itemId', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    const item = order.items.id(req.params.itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Item nahi mila'
      });
    }

    item.kotStatus = req.body.kotStatus || 'ready';

    const sabReady = order.items.every(
      i => ['ready', 'served', 'cancel'].includes(i.kotStatus)
    );

    const sabServed = order.items.every(
      i => ['served', 'cancel'].includes(i.kotStatus)
    );

    if (sabServed) {
      order.status = 'served';
      order.servedAt = new Date();
      paymentQrSamaySet(order, hotel);
    } else if (sabReady) {
      order.status = 'ready';
      order.readyAt = new Date();
    }

    await order.save();

    if (order.tableId && order.status === 'bill-bana') {
      await HotelTable.findByIdAndUpdate(order.tableId, {
        status: 'bill',
        currentOrderId: order._id
      });
    }

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      roomNo: order.roomNo || '',
      status: order.status,
      billNo: order.billNo || 0,
      paymentStatus: order.paymentStatus
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 18. OWNER/WAITER: Served
router.post('/:id/served', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (!['kot-gaya', 'ready'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Ye order served mark nahi ho sakta'
      });
    }

    order.items.forEach(item => {
      if (item.kotStatus !== 'cancel') {
        item.kotStatus = 'served';
      }
    });

    order.status = 'served';
    order.servedAt = new Date();
    paymentQrSamaySet(order, hotel);
    await order.save();

    if (order.tableId && order.status === 'bill-bana') {
      await HotelTable.findByIdAndUpdate(order.tableId, {
        status: 'bill',
        currentOrderId: order._id
      });
    }

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      roomNo: order.roomNo || '',
      status: order.status,
      billNo: order.billNo || 0,
      paymentStatus: order.paymentStatus
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 19. OWNER: Bill banana / discount edit
router.post('/:id/bill', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (
      order.orderType === 'room' &&
      order.roomBillMeJudega
    ) {
      return res.json({
        success: true,
        data: await orderResponseData(hotel, order),
        message: 'Khana ka paisa checkout bill me judega. Alag bill nahi banega'
      });
    }

    if (req.body.discount !== undefined) {
      order.discount =
        Math.max(0, Number(req.body.discount) || 0);
    }

    if (order.status !== 'complete') {
      order.status = 'bill-bana';
      paymentQrSamaySet(order, hotel);
    }

    await order.save();

    if (order.tableId && order.status === 'bill-bana') {
      await HotelTable.findByIdAndUpdate(order.tableId, {
        status: 'bill',
        currentOrderId: order._id
      });
    }

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      billNo: order.billNo,
      paymentStatus: order.paymentStatus
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 20. OWNER: Final payment
router.post('/:id/pay', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    const { paymentMode, paidAmount, customer } = req.body;

    if (customer) {
      order.customer = {
        ...order.customer.toObject(),
        ...customer,
        phone: phoneSaaf(
          customer.phone || order.customer.phone
        )
      };
    }

    if (paymentMode === 'udhaar') {
      if (!order.customer.name && !order.customer.phone) {
        return res.status(400).json({
          success: false,
          error: 'Udhaar ke liye naam ya mobile number zaroori hai'
        });
      }

      order.paymentMode = 'udhaar';
      order.paymentStatus = 'udhaar';
      order.paidAmount =
        Number(paidAmount) || order.paidAmount || 0;
    } else {
      const baki =
        Math.max(0, order.totalAmount - order.paidAmount);

      const abhiMila =
        paidAmount === undefined
          ? baki
          : Number(paidAmount) || 0;

      order.paidAmount += abhiMila;
      order.paymentMode =
        paymentMode || order.paymentMode || 'cash';
      order.paymentMethodDetail =
        order.paymentMode === 'upi'
          ? 'direct-upi'
          : order.paymentMode;
      order.paymentStatus =
        order.paidAmount >= order.totalAmount
          ? 'paid'
          : 'partial';
      order.paymentAt = new Date();
      order.paymentClaimStatus = 'confirmed';
      order.paymentConfirmedAt = new Date();
      order.paymentConfirmedBy = req.userId;
    }

    order.status = 'complete';
    order.completedAt = new Date();
    await order.save();

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      billNo: order.billNo,
      paymentStatus: order.paymentStatus,
      roomNo: order.roomNo || ''
    });

    socketBhejo(req, 'hotel-table-changed', {
      hotelId: order.hotelId,
      tableId: order.tableId,
      status: 'khali'
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      baki: Math.max(0, order.totalAmount - order.paidAmount),
      message:
        order.orderType === 'room' && order.roomBillMeJudega
          ? 'Payment jud gaya hai. Baki paisa checkout bill me rahega'
          : order.paymentStatus === 'paid'
            ? 'Payment Done. Bill customer ke Profile ke My Bills me bhej diya gaya hai'
            : 'Bill customer ke Profile ke My Bills me bhej diya gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 21. OWNER: Aaj ke orders
router.get('/today/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    await puranePendingOrderBand(hotel);

    const aaj = new Date();
    aaj.setHours(0, 0, 0, 0);

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      createdAt: { $gte: aaj }
    }).sort({ createdAt: -1 });

    const data = [];
    for (const order of orders) {
      data.push(await orderResponseData(hotel, order));
    }

    const bikri = orders
      .filter(o =>
        o.status === 'complete' &&
        o.paymentStatus === 'paid'
      )
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const udhaar = orders
      .filter(o =>
        o.paymentStatus === 'udhaar' &&
        !(o.orderType === 'room' && o.roomBillMeJudega)
      )
      .reduce(
        (sum, o) => sum + (o.totalAmount - o.paidAmount),
        0
      );

    res.json({
      success: true,
      count: orders.length,
      pendingCount: orders.filter(o =>
        ['pending-approval', 'payment-pending'].includes(o.status) ||
        (
          o.status === 'bill-bana' &&
          o.paymentClaimStatus === 'claimed'
        )
      ).length,
      paymentClaimCount: orders.filter(
        o => o.paymentClaimStatus === 'claimed'
      ).length,
      aajKiBikri: bikri,
      aajKaUdhaar: udhaar,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 22. OWNER: Purane bill history
router.get('/bills/:hotelId', authenticateToken, async (req, res) => {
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

    const filter = {
      hotelId: req.params.hotelId,
      billNo: { $gt: 0 },
      status: { $nin: ['rejected', 'cancel'] }
    };

    const date = String(req.query.date || '').trim();
    const month = String(req.query.month || '').trim();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const start = new Date(date + 'T00:00:00');
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      filter.createdAt = { $gte: start, $lt: end };
    } else if (/^\d{4}-\d{2}$/.test(month)) {
      const start = new Date(month + '-01T00:00:00');
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      filter.createdAt = { $gte: start, $lt: end };
    } else if (
      /^\d{4}-\d{2}-\d{2}$/.test(from) ||
      /^\d{4}-\d{2}-\d{2}$/.test(to)
    ) {
      filter.createdAt = {};

      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
        filter.createdAt.$gte =
          new Date(from + 'T00:00:00');
      }

      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        const end = new Date(to + 'T00:00:00');
        end.setDate(end.getDate() + 1);
        filter.createdAt.$lt = end;
      }
    }

    const status = String(req.query.status || 'all').trim();

    if (status === 'paid') {
      filter.paymentStatus = 'paid';
    } else if (status === 'udhaar') {
      filter.paymentStatus = 'udhaar';
    } else if (status === 'due') {
      filter.$expr = {
        $lt: ['$paidAmount', '$totalAmount']
      };
    }

    const search = String(req.query.search || '').trim();

    if (search) {
      const safeSearch = regexSaaf(search);

      const searchFilter = [
        { orderNo: { $regex: safeSearch, $options: 'i' } },
        { tableNo: { $regex: safeSearch, $options: 'i' } },
        { roomNo: { $regex: safeSearch, $options: 'i' } },
        {
          'customer.name': {
            $regex: safeSearch,
            $options: 'i'
          }
        },
        {
          'customer.phone': {
            $regex: safeSearch,
            $options: 'i'
          }
        }
      ];

      if (/^\d+$/.test(search)) {
        searchFilter.push({ billNo: Number(search) });
      }

      filter.$and = [{ $or: searchFilter }];
    }

    const [orders, total, summary] = await Promise.all([
      FoodOrder.find(filter)
        .sort({ billGeneratedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      FoodOrder.countDocuments(filter),

      FoodOrder.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalBills: { $sum: 1 },
            totalAmount: { $sum: '$totalAmount' },
            paidAmount: { $sum: '$paidAmount' },
            dueAmount: {
              $sum: {
                $max: [
                  0,
                  {
                    $subtract: [
                      '$totalAmount',
                      '$paidAmount'
                    ]
                  }
                ]
              }
            }
          }
        }
      ])
    ]);

    const data = [];
    for (const order of orders) {
      data.push(await orderResponseData(hotel, order));
    }

    res.json({
      success: true,
      count: data.length,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      summary: summary[0] || {
        totalBills: 0,
        totalAmount: 0,
        paidAmount: 0,
        dueAmount: 0
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 23. OWNER: Udhaar list
router.get('/udhaar/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye hotel aapka nahi hai'
      });
    }

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      paymentStatus: 'udhaar',
      $nor: [{
        orderType: 'room',
        roomBillMeJudega: true
      }]
    }).sort({ createdAt: -1 });

    const data = [];
    for (const order of orders) {
      data.push(await orderResponseData(hotel, order));
    }

    const total = orders.reduce(
      (sum, o) => sum + (o.totalAmount - o.paidAmount),
      0
    );

    res.json({
      success: true,
      count: orders.length,
      totalUdhaar: total,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 24. OWNER: Udhaar clear
router.post('/:id/udhaar-clear', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    order.paidAmount +=
      Number(req.body.amount) ||
      (order.totalAmount - order.paidAmount);

    if (order.paidAmount >= order.totalAmount) {
      order.paymentStatus = 'paid';
      order.paymentMode =
        req.body.paymentMode ||
        order.paymentMode ||
        'cash';
      order.paymentAt = new Date();
      order.paymentClaimStatus = 'confirmed';
      order.paymentConfirmedAt = new Date();
      order.paymentConfirmedBy = req.userId;
    }

    await order.save();

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      billNo: order.billNo,
      paymentStatus: order.paymentStatus,
      roomNo: order.roomNo || ''
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      baki: Math.max(0, order.totalAmount - order.paidAmount),
      message: order.paymentStatus === 'paid'
        ? 'Payment Done. Bill customer ke My Bills me update ho gaya hai'
        : 'Bill customer ke My Bills me update ho gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 25. OWNER: Bill edit
router.patch('/:id/bill-edit', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    if (['cancel', 'rejected'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Cancel order ka bill edit nahi hoga'
      });
    }

    if (req.body.discount !== undefined) {
      order.discount =
        Math.max(0, Number(req.body.discount) || 0);
    }

    if (req.body.deliveryCharge !== undefined) {
      order.deliveryCharge =
        Math.max(0, Number(req.body.deliveryCharge) || 0);
    }

    if (req.body.customer) {
      order.customer = {
        ...order.customer.toObject(),
        name: String(
          req.body.customer.name ?? order.customer.name
        ).trim(),
        phone: phoneSaaf(
          req.body.customer.phone ?? order.customer.phone
        ),
        address: String(
          req.body.customer.address ?? order.customer.address
        ).trim()
      };
    }

    if (Array.isArray(req.body.items)) {
      req.body.items.forEach(edit => {
        const item = order.items.id(edit._id || edit.itemId);
        if (!item) return;

        if (edit.name !== undefined) {
          item.name =
            String(edit.name).trim() || item.name;
        }

        if (edit.qty !== undefined) {
          item.qty = Math.min(
            Math.max(Number(edit.qty) || 1, 1),
            50
          );
        }

        if (edit.price !== undefined) {
          item.price =
            Math.max(0, Number(edit.price) || 0);
        }

        if (edit.note !== undefined) {
          item.note = String(edit.note).trim();
        }

        if (edit.cancel === true) {
          item.kotStatus = 'cancel';
        }
      });
    }

    if (req.body.note !== undefined) {
      order.note = String(req.body.note).trim();
    }

    await order.save();

    const baki =
      Math.max(0, order.totalAmount - order.paidAmount);

    if (
      order.status === 'complete' &&
      baki > 0 &&
      order.paymentStatus !== 'udhaar'
    ) {
      order.status = 'bill-bana';
      order.completedAt = null;
      order.paymentStatus =
        order.paidAmount > 0 ? 'partial' : 'pending';
      order.paymentClaimStatus = 'none';
      order.paymentClaimAmount = 0;
      paymentQrSamaySet(order, hotel);
      await order.save();

      if (order.tableId) {
        await HotelTable.findByIdAndUpdate(order.tableId, {
          status: 'bill',
          currentOrderId: order._id
        });
      }
    }

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      billNo: order.billNo,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount,
      paidAmount: order.paidAmount,
      roomNo: order.roomNo || ''
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message:
        order.orderType === 'room' &&
        order.roomBillMeJudega
          ? 'Khana edit ho gaya hai. Checkout bill bhi update ho gaya hai'
          : 'Bill edit ho gaya hai. Customer ke Profile ke My Bills me bhi update ho gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 26. OWNER: Order cancel
router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order nahi mila'
      });
    }

    const hotel = await apnaHotel(order.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({
        success: false,
        error: 'Ye order aapka nahi hai'
      });
    }

    order.status = 'cancel';
    order.paymentStatus =
      order.paidAmount > 0
        ? 'refund-pending'
        : 'cancel';

    order.items.forEach(item => {
      item.kotStatus = 'cancel';
    });

    await order.save();

    if (order.tableId) {
      await HotelTable.updateOne(
        {
          _id: order.tableId,
          currentOrderId: order._id
        },
        {
          status: 'khali',
          currentOrderId: null,
          bookedFor: { name: '', phone: '', time: null }
        }
      );
    }

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      status: order.status,
      billNo: order.billNo || 0,
      roomNo: order.roomNo || ''
    });

    socketBhejo(req, 'hotel-table-changed', {
      hotelId: order.hotelId,
      tableId: order.tableId,
      status: 'khali'
    });

    res.json({
      success: true,
      data: await orderResponseData(hotel, order),
      message: order.orderType === 'room'
        ? 'Room service order cancel ho gaya hai. Checkout bill se paisa hat gaya hai'
        : 'Order cancel ho gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;