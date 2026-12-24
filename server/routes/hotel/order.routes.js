// LOCATION: server/routes/hotel/order.routes.js - V3 HOTEL SYSTEM - APPROVAL / PAYMENT / KOT - FULL CODE
// MOUNT: app.use('/api/hotel/order', require('./routes/hotel/order.routes'))
// FLOW: Customer Order -> Owner Accept/Reject -> Payment -> Kitchen KOT
//       -> Ready -> Served -> Bill -> Final Payment

const express = require('express');
const router = express.Router();

const FoodOrder = require('../../models/hotel/FoodOrder');
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const MenuItem = require('../../models/hotel/MenuItem');
const { authenticateToken } = require('../../middleware/authenticateToken');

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

function paymentTimingSelect(hotel, customerChoice) {
  const setting = hotel.orderSettings?.paymentTiming || 'both';

  if (setting === 'pay-first') return 'pay-first';
  if (setting === 'pay-later') return 'pay-later';

  return customerChoice === 'pay-first' ? 'pay-first' : 'pay-later';
}

function shuruaatiStatus(hotel, paymentTiming) {
  if (hotel.orderSettings?.approvalRequired !== false) {
    return 'pending-approval';
  }

  return paymentTiming === 'pay-first'
    ? 'payment-pending'
    : 'kot-gaya';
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
    orderType: order.orderType
  });

  socketBhejo(req, 'hotel-order-updated', {
    hotelId: order.hotelId,
    orderId: order._id,
    status: order.status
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
  if (order.status === 'pending-approval') {
    return 'Order hotel ko bhej diya gaya hai. Owner accept karega tab kitchen me jayega';
  }

  if (order.status === 'payment-pending') {
    return 'Order accept ho gaya hai. Payment complete hote hi kitchen me jayega';
  }

  if (order.status === 'kot-gaya') {
    return 'Order kitchen me bhej diya gaya hai';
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
          data: purana,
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

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 2. CUSTOMER: Dine-In order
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

    if (table.status === 'bill') {
      return res.status(400).json({
        success: false,
        error: 'Is table ka bill ban raha hai. Kuch der baad try karein'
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

    // Is table par pehle se active order hai to usi me items judenge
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

        // Agar order kitchen me ja chuka tha to naye items ka KOT jayega
        if (['ready', 'served'].includes(puranaOrder.status)) {
          puranaOrder.status = 'kot-gaya';
          puranaOrder.kotAt = new Date();
        }

        if (note) puranaOrder.note = String(note).trim();
        await puranaOrder.save();

        if (puranaOrder.status === 'kot-gaya') {
          socketBhejo(req, 'hotel-kot-new', {
            hotelId,
            orderId: puranaOrder._id,
            tableNo: table.tableNo,
            orderType: 'table'
          });
        } else {
          socketBhejo(req, 'hotel-order-new', {
            hotelId,
            orderId: puranaOrder._id,
            tableNo: table.tableNo,
            orderType: 'table'
          });
        }

        return res.json({
          success: true,
          data: puranaOrder,
          message: puranaOrder.status === 'pending-approval'
            ? 'Items order me jud gaye hain. Owner ke approval ka wait karein'
            : 'Items aapke table order me jud gaye hain'
        });
      }
    }

    // Dusre customer ka pending order is table par hai to naya order nahi hoga
    const pendingOrder = await FoodOrder.findOne({
      hotelId,
      tableId,
      status: { $in: ['pending-approval', 'payment-pending'] }
    });

    if (pendingOrder && phoneSaaf(pendingOrder.customer?.phone) !== customerPhone) {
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
        data: pendingOrder,
        message: 'Items order me jud gaye hain. Owner ke approval ka wait karein'
      });
    }

    const finalPaymentTiming = paymentTimingSelect(hotel, paymentTiming);
    const status = shuruaatiStatus(hotel, finalPaymentTiming);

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
      status,
      note: String(note || '').trim()
    });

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
      data: order,
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 3. CUSTOMER: Parcel / Delivery order
router.post('/parcel', async (req, res) => {
  try {
    const { hotelId, items, customer, orderType, paymentTiming } = req.body;
    const finalOrderType = orderType === 'delivery' ? 'delivery' : 'parcel';
    const customerPhone = phoneSaaf(customer?.phone);
    const customerName = String(customer?.name || '').trim();

    if (!customerName || customerPhone.length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Naam aur 10 digit mobile number zaroori hai'
      });
    }

    if (finalOrderType === 'delivery' && !String(customer?.address || '').trim()) {
      return res.status(400).json({
        success: false,
        error: 'Delivery ke liye address zaroori hai'
      });
    }

    const hotel = await Hotel.findById(hotelId);

    if (!hotel || !hotel.isLive) {
      return res.status(404).json({ success: false, error: 'Hotel abhi live nahi hai' });
    }

    if (!hotel.isOpen) {
      return res.status(400).json({ success: false, error: 'Hotel abhi band hai' });
    }

    if (finalOrderType === 'delivery' && !hotel.features?.delivery) {
      return res.status(400).json({
        success: false,
        error: 'Is hotel par delivery available nahi hai'
      });
    }

    await puranePendingOrderBand(hotel);

    const finalItems = await itemsTaiyaar(hotelId, items);
    const finalPaymentTiming = paymentTimingSelect(hotel, paymentTiming);
    const status = shuruaatiStatus(hotel, finalPaymentTiming);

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
      deliveryCharge: finalOrderType === 'delivery' ? hotel.deliveryCharge : 0,
      paymentTiming: finalPaymentTiming,
      status
    });

    await order.save();

    if (status === 'kot-gaya') {
      await kotBhejo(req, order);
    } else {
      socketBhejo(req, 'hotel-order-new', {
        hotelId,
        orderId: order._id,
        tableNo: finalOrderType === 'delivery' ? 'DELIVERY' : 'PARCEL',
        orderType: finalOrderType,
        status: order.status
      });
    }

    res.status(201).json({
      success: true,
      data: order,
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 4. OWNER: Approval ke liye pending orders
router.get('/pending/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
    }

    await puranePendingOrderBand(hotel);

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      status: { $in: ['pending-approval', 'payment-pending'] }
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      count: orders.length,
      approvalCount: orders.filter(o => o.status === 'pending-approval').length,
      paymentCount: orders.filter(o => o.status === 'payment-pending').length,
      data: orders
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. OWNER: Order Accept karna
router.post('/:id/accept', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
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
      await order.save();

      socketBhejo(req, 'hotel-order-updated', {
        hotelId: order.hotelId,
        orderId: order._id,
        status: order.status
      });

      return res.json({
        success: true,
        data: order,
        message: 'Order accept ho gaya hai. Payment milte hi KOT kitchen me jayega'
      });
    }

    await kotBhejo(req, order);

    res.json({
      success: true,
      data: order,
      message: 'Order accept ho gaya hai aur KOT kitchen me bhej diya gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. OWNER: Order Reject karna
router.post('/:id/reject', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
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

    order.items.forEach(item => {
      item.kotStatus = 'cancel';
    });

    await order.save();

    if (order.tableId) {
      await HotelTable.updateOne(
        { _id: order.tableId, currentOrderId: order._id },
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

// 7. OWNER: Counter par payment mil gaya, ab KOT bhejo
router.post('/:id/confirm-payment', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    if (order.status !== 'payment-pending') {
      return res.status(400).json({
        success: false,
        error: 'Is order ka payment pending nahi hai'
      });
    }

    const amount = Number(req.body.amount) || order.totalAmount;

    if (amount < order.totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'KOT se pehle poora payment lena hoga. Total ₹' + order.totalAmount + ' hai'
      });
    }

    order.paidAmount = amount;
    order.paymentMode = req.body.paymentMode || 'upi';
    order.paymentStatus = 'paid';
    order.paymentAt = new Date();
    order.paymentReference = String(req.body.paymentReference || '').trim();

    await kotBhejo(req, order);

    res.json({
      success: true,
      data: order,
      message: 'Payment confirm ho gaya hai aur KOT kitchen me bhej diya gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8. CUSTOMER: Order status dekhna
router.get('/status/:id', async (req, res) => {
  try {
    let order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (phoneSaaf(req.query.phone) !== phoneSaaf(order.customer?.phone)) {
      return res.status(403).json({ success: false, error: 'Mobile number match nahi hua' });
    }

    const hotel = await Hotel.findById(order.hotelId);
    if (hotel) await puranePendingOrderBand(hotel);

    order = await FoodOrder.findById(req.params.id)
      .populate('hotelId', 'hotelName phone mode orderSettings');

    res.json({
      success: true,
      data: order,
      message: orderMessage(order)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. CUSTOMER: Apne order me aur items jodna
router.post('/:id/customer-add-items', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (phoneSaaf(req.body.customerPhone) !== phoneSaaf(order.customer?.phone)) {
      return res.status(403).json({ success: false, error: 'Mobile number match nahi hua' });
    }

    if (['complete', 'cancel', 'rejected', 'bill-bana'].includes(order.status)) {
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

    const finalItems = await itemsTaiyaar(order.hotelId, req.body.items);
    finalItems.forEach(item => order.items.push(item));

    if (['ready', 'served'].includes(order.status)) {
      order.status = 'kot-gaya';
      order.kotAt = new Date();
    }

    await order.save();

    if (order.status === 'kot-gaya') {
      socketBhejo(req, 'hotel-kot-new', {
        hotelId: order.hotelId,
        orderId: order._id,
        tableNo: order.tableNo,
        orderType: order.orderType
      });
    } else {
      socketBhejo(req, 'hotel-order-new', {
        hotelId: order.hotelId,
        orderId: order._id,
        tableNo: order.tableNo,
        orderType: order.orderType
      });
    }

    res.json({
      success: true,
      data: order,
      message: order.status === 'pending-approval'
        ? 'Items jud gaye hain. Owner ke approval ka wait karein'
        : 'Items order me jud gaye hain'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 10. CUSTOMER: Bill mangna
router.post('/:id/request-bill', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (phoneSaaf(req.body.customerPhone) !== phoneSaaf(order.customer?.phone)) {
      return res.status(403).json({ success: false, error: 'Mobile number match nahi hua' });
    }

    if (!['kot-gaya', 'ready', 'served'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Order kitchen me jaane ke baad hi bill banega'
      });
    }

    order.status = 'bill-bana';

    if (!order.billNo) {
      const aaj = new Date();
      aaj.setHours(0, 0, 0, 0);

      order.billNo = await FoodOrder.countDocuments({
        hotelId: order.hotelId,
        createdAt: { $gte: aaj },
        billNo: { $gt: 0 }
      }) + 1;
    }

    await order.save();

    if (order.tableId) {
      await HotelTable.findByIdAndUpdate(order.tableId, { status: 'bill' });
    }

    socketBhejo(req, 'hotel-bill-requested', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo
    });

    res.json({
      success: true,
      data: order,
      message: 'Bill ki request bhej di gayi hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 11. OWNER: Order me items jodna
router.post('/:id/add-items', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    if (['complete', 'cancel', 'rejected'].includes(order.status)) {
      return res.status(400).json({ success: false, error: 'Order band ho chuka hai' });
    }

    (req.body.items || []).forEach(item => order.items.push(item));

    if (['khula', 'ready', 'served'].includes(order.status)) {
      order.status = 'kot-gaya';
      order.kotAt = new Date();
    }

    await order.save();

    if (order.status === 'kot-gaya') {
      socketBhejo(req, 'hotel-kot-new', {
        hotelId: order.hotelId,
        orderId: order._id,
        tableNo: order.tableNo
      });
    }

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 12. KITCHEN: Sirf approved KOT dikhega
router.get('/kitchen/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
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

// 13. KITCHEN: Item ready / served karna
router.patch('/:id/item/:itemId', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    const item = order.items.id(req.params.itemId);

    if (!item) {
      return res.status(404).json({ success: false, error: 'Item nahi mila' });
    }

    item.kotStatus = req.body.kotStatus || 'ready';

    const sabReady = order.items.every(i =>
      ['ready', 'served', 'cancel'].includes(i.kotStatus)
    );

    const sabServed = order.items.every(i =>
      ['served', 'cancel'].includes(i.kotStatus)
    );

    if (sabServed) {
      order.status = 'served';
      order.servedAt = new Date();
    } else if (sabReady) {
      order.status = 'ready';
      order.readyAt = new Date();
    }

    await order.save();

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      status: order.status
    });

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 14. OWNER / WAITER: Poora order served mark karna
router.post('/:id/served', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    if (!['kot-gaya', 'ready'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Ye order served mark nahi ho sakta'
      });
    }

    order.items.forEach(item => {
      if (item.kotStatus !== 'cancel') item.kotStatus = 'served';
    });

    order.status = 'served';
    order.servedAt = new Date();
    await order.save();

    socketBhejo(req, 'hotel-order-updated', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      status: order.status
    });

    res.json({
      success: true,
      data: order,
      message: 'Order table par serve ho gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 15. OWNER: Bill banana
router.post('/:id/bill', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    if (req.body.discount !== undefined) {
      order.discount = Number(req.body.discount) || 0;
    }

    order.status = 'bill-bana';

    if (!order.billNo) {
      const aaj = new Date();
      aaj.setHours(0, 0, 0, 0);

      order.billNo = await FoodOrder.countDocuments({
        hotelId: order.hotelId,
        createdAt: { $gte: aaj },
        billNo: { $gt: 0 }
      }) + 1;
    }

    await order.save();

    if (order.tableId) {
      await HotelTable.findByIdAndUpdate(order.tableId, { status: 'bill' });
    }

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 16. OWNER: Final payment lena
router.post('/:id/pay', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    const { paymentMode, paidAmount, customer } = req.body;

    if (customer) {
      order.customer = {
        ...order.customer.toObject(),
        ...customer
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
      order.paidAmount = Number(paidAmount) || order.paidAmount || 0;
    } else {
      const baki = Math.max(0, order.totalAmount - order.paidAmount);
      const abhiMila = paidAmount === undefined
        ? baki
        : Number(paidAmount) || 0;

      order.paidAmount += abhiMila;
      order.paymentMode = paymentMode || order.paymentMode || 'cash';
      order.paymentStatus =
        order.paidAmount >= order.totalAmount ? 'paid' : 'partial';
      order.paymentAt = new Date();
    }

    order.status = 'complete';
    await order.save();

    if (order.tableId) {
      await HotelTable.findByIdAndUpdate(order.tableId, {
        status: 'khali',
        currentOrderId: null,
        waiterId: null,
        bookedFor: { name: '', phone: '', time: null }
      });
    }

    socketBhejo(req, 'hotel-table-changed', {
      hotelId: order.hotelId,
      tableId: order.tableId,
      status: 'khali'
    });

    res.json({
      success: true,
      data: order,
      baki: Math.max(0, order.totalAmount - order.paidAmount)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 17. OWNER: Aaj ke orders
router.get('/today/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);

    if (!hotel) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
    }

    await puranePendingOrderBand(hotel);

    const aaj = new Date();
    aaj.setHours(0, 0, 0, 0);

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      createdAt: { $gte: aaj }
    }).sort({ createdAt: -1 });

    const bikri = orders
      .filter(o => o.status === 'complete' && o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const udhaar = orders
      .filter(o => o.paymentStatus === 'udhaar')
      .reduce((sum, o) => sum + (o.totalAmount - o.paidAmount), 0);

    res.json({
      success: true,
      count: orders.length,
      pendingCount: orders.filter(o =>
        ['pending-approval', 'payment-pending'].includes(o.status)
      ).length,
      aajKiBikri: bikri,
      aajKaUdhaar: udhaar,
      data: orders
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 18. OWNER: Udhaar list
router.get('/udhaar/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
    }

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      paymentStatus: 'udhaar'
    }).sort({ createdAt: -1 });

    const total = orders.reduce(
      (sum, o) => sum + (o.totalAmount - o.paidAmount),
      0
    );

    res.json({
      success: true,
      count: orders.length,
      totalUdhaar: total,
      data: orders
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 19. OWNER: Udhaar clear karna
router.post('/:id/udhaar-clear', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    order.paidAmount += Number(req.body.amount) ||
      (order.totalAmount - order.paidAmount);

    if (order.paidAmount >= order.totalAmount) {
      order.paymentStatus = 'paid';
      order.paymentAt = new Date();
    }

    await order.save();

    res.json({
      success: true,
      data: order,
      baki: Math.max(0, order.totalAmount - order.paidAmount)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 20. OWNER: Order cancel karna
router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    order.status = 'cancel';
    order.paymentStatus =
      order.paidAmount > 0 ? 'refund-pending' : 'cancel';

    await order.save();

    if (order.tableId) {
      await HotelTable.updateOne(
        { _id: order.tableId, currentOrderId: order._id },
        {
          status: 'khali',
          currentOrderId: null,
          bookedFor: { name: '', phone: '', time: null }
        }
      );
    }

    socketBhejo(req, 'hotel-table-changed', {
      hotelId: order.hotelId,
      tableId: order.tableId,
      status: 'khali'
    });

    res.json({
      success: true,
      message: 'Order cancel ho gaya hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;