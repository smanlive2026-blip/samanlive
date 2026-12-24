// LOCATION: server/routes/hotel/order.routes.js - V2 HOTEL SYSTEM - DINE-IN / PARCEL / DELIVERY - FULL CODE
// MOUNT: app.use('/api/hotel/order', require('./routes/hotel/order.routes'))
// FLOW: Table order -> Kitchen KOT -> Ready -> Bill -> Payment -> Table available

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

// Customer ke bheje hue items ko menu se verify karke sahi price lagana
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

    const size = item.size === 'half' && menuItem.halfPrice > 0 ? 'half' : 'full';
    const qty = Math.min(Math.max(Number(item.qty) || 1, 1), 50);

    finalItems.push({
      menuItemId: menuItem._id,
      name: menuItem.name,
      price: size === 'half' ? menuItem.halfPrice : menuItem.price,
      qty,
      size,
      note: String(item.note || '').trim(),
      kotStatus: 'pending'
    });
  }

  return finalItems;
}

// 1. OWNER: Table par order kholna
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
      if (purana && !['complete', 'cancel'].includes(purana.status)) {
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
      tableId,
      tableNo: table.tableNo,
      items: items || [],
      customer: customer || {},
      gstPercent: hotel.gstPercent,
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

// 2. CUSTOMER: Table par baithkar Dine-In order karna
router.post('/dine-in', async (req, res) => {
  try {
    const { hotelId, tableId, items, customer, note } = req.body;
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

    // Table kisi aur ke naam par booked hai to order nahi hoga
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

    // Isi table par customer ka order pehle se khula hai to usi me items judenge
    if (table.currentOrderId) {
      const puranaOrder = await FoodOrder.findById(table.currentOrderId);

      if (puranaOrder && !['complete', 'cancel'].includes(puranaOrder.status)) {
        if (phoneSaaf(puranaOrder.customer?.phone) !== customerPhone) {
          return res.status(400).json({
            success: false,
            error: 'Is table par pehle se koi aur customer baitha hai'
          });
        }

        finalItems.forEach(item => puranaOrder.items.push(item));
        puranaOrder.status = 'kot-gaya';

        if (note) puranaOrder.note = String(note).trim();

        await puranaOrder.save();

        socketBhejo(req, 'hotel-kot-new', {
          hotelId,
          orderId: puranaOrder._id,
          tableNo: table.tableNo,
          orderType: 'table'
        });

        return res.json({
          success: true,
          data: puranaOrder,
          message: 'Items aapke table order me jud gaye hain'
        });
      }
    }

    const order = new FoodOrder({
      hotelId,
      orderType: 'table',
      tableId: table._id,
      tableNo: table.tableNo,
      items: finalItems,
      customer: {
        name: customerName,
        phone: customerPhone,
        address: ''
      },
      gstPercent: hotel.gstPercent,
      status: 'kot-gaya',
      note: String(note || '').trim()
    });

    await order.save();

    table.status = 'bhara';
    table.currentOrderId = order._id;
    await table.save();

    socketBhejo(req, 'hotel-kot-new', {
      hotelId,
      orderId: order._id,
      tableNo: table.tableNo,
      orderType: 'table'
    });

    socketBhejo(req, 'hotel-table-changed', {
      hotelId,
      tableId: table._id,
      status: 'bhara'
    });

    res.status(201).json({
      success: true,
      data: order,
      message: 'Order kitchen me bhej diya gaya hai'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 3. CUSTOMER: Apne table order me aur items jodna
router.post('/:id/customer-add-items', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (phoneSaaf(req.body.customerPhone) !== phoneSaaf(order.customer?.phone)) {
      return res.status(403).json({ success: false, error: 'Mobile number match nahi hua' });
    }

    if (['complete', 'cancel', 'bill-bana'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: 'Is order me ab items nahi judege'
      });
    }

    const finalItems = await itemsTaiyaar(order.hotelId, req.body.items);
    finalItems.forEach(item => order.items.push(item));
    order.status = 'kot-gaya';

    await order.save();

    socketBhejo(req, 'hotel-kot-new', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo,
      orderType: order.orderType
    });

    res.json({
      success: true,
      data: order,
      message: 'Items order me jud gaye hain'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 4. CUSTOMER: Apne order ka status dekhna
router.get('/status/:id', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id)
      .populate('hotelId', 'hotelName phone mode');

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (phoneSaaf(req.query.phone) !== phoneSaaf(order.customer?.phone)) {
      return res.status(403).json({ success: false, error: 'Mobile number match nahi hua' });
    }

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. CUSTOMER: Bill mangna
router.post('/:id/request-bill', async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (phoneSaaf(req.body.customerPhone) !== phoneSaaf(order.customer?.phone)) {
      return res.status(403).json({ success: false, error: 'Mobile number match nahi hua' });
    }

    if (['complete', 'cancel'].includes(order.status)) {
      return res.status(400).json({ success: false, error: 'Order band ho chuka hai' });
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

// 6. OWNER: Order me items jodna
router.post('/:id/add-items', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order nahi mila' });
    }

    if (!await apnaHotel(order.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye order aapka nahi hai' });
    }

    if (['complete', 'cancel'].includes(order.status)) {
      return res.status(400).json({ success: false, error: 'Order band ho chuka hai' });
    }

    (req.body.items || []).forEach(item => order.items.push(item));
    order.status = 'kot-gaya';
    await order.save();

    socketBhejo(req, 'hotel-kot-new', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo
    });

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 7. CUSTOMER: Parcel / Delivery order
router.post('/parcel', async (req, res) => {
  try {
    const { hotelId, items, customer, orderType } = req.body;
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

    const finalItems = await itemsTaiyaar(hotelId, items);

    const order = new FoodOrder({
      hotelId,
      orderType: finalOrderType,
      items: finalItems,
      customer: {
        name: customerName,
        phone: customerPhone,
        address: String(customer?.address || '').trim()
      },
      gstPercent: hotel.gstPercent,
      deliveryCharge: finalOrderType === 'delivery' ? hotel.deliveryCharge : 0,
      status: 'kot-gaya'
    });

    await order.save();

    socketBhejo(req, 'hotel-kot-new', {
      hotelId,
      orderId: order._id,
      tableNo: finalOrderType === 'delivery' ? 'DELIVERY' : 'PARCEL',
      orderType: finalOrderType
    });

    res.status(201).json({
      success: true,
      data: order,
      message: 'Order bhej diya gaya hai'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 8. OWNER: Kitchen screen
router.get('/kitchen/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
    }

    const orders = await FoodOrder.find({
      hotelId: req.params.hotelId,
      status: { $in: ['khula', 'kot-gaya'] },
      'items.kotStatus': { $in: ['pending', 'bann-raha'] }
    }).sort({ createdAt: 1 });

    res.json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. OWNER: Item ready / served karna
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

    if (sabReady) order.status = 'ready';

    await order.save();

    socketBhejo(req, 'hotel-order-ready', {
      hotelId: order.hotelId,
      orderId: order._id,
      tableNo: order.tableNo
    });

    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 10. OWNER: Bill banana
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

// 11. OWNER: Payment lena aur table available karna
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

    order.paymentMode = paymentMode || 'cash';

    if (customer) {
      order.customer = {
        ...order.customer.toObject(),
        ...customer
      };
    }

    if (order.paymentMode === 'udhaar') {
      if (!order.customer.name && !order.customer.phone) {
        return res.status(400).json({
          success: false,
          error: 'Udhaar ke liye naam ya mobile number zaroori hai'
        });
      }

      order.paymentStatus = 'udhaar';
      order.paidAmount = Number(paidAmount) || 0;
    } else {
      order.paymentStatus = 'paid';
      order.paidAmount = Number(paidAmount) || order.totalAmount;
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

// 12. OWNER: Aaj ke orders
router.get('/today/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId)) {
      return res.status(403).json({ success: false, error: 'Ye hotel aapka nahi hai' });
    }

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
      aajKiBikri: bikri,
      aajKaUdhaar: udhaar,
      data: orders
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 13. OWNER: Udhaar list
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

// 14. OWNER: Udhaar clear karna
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

// 15. OWNER: Order cancel karna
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
    order.paymentStatus = 'cancel';
    await order.save();

    if (order.tableId) {
      await HotelTable.findByIdAndUpdate(order.tableId, {
        status: 'khali',
        currentOrderId: null,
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
      message: 'Order cancel ho gaya hai aur table available hai'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;