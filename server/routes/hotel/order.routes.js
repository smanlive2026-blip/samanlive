// LOCATION: server/routes/hotel/order.routes.js - V1 HOTEL SYSTEM - TABLE ORDER/KOT/BILL - FULL CODE
// MOUNT: app.use('/api/hotel/order', require('./routes/hotel/order.routes'))
// FLOW: Table pe order khula -> Item jude -> KOT kitchen -> Bill -> Payment -> Table khali
const express = require('express');
const router = express.Router();
const FoodOrder = require('../../models/hotel/FoodOrder');
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId });
}
function socketBhejo(req, event, data){
  const io = req.app.get('io'); if (io) io.emit(event, data);
}

// 1. TABLE PE ORDER KHOLO - table bhari ho jayegi
router.post('/table/open', authenticateToken, async (req, res) => {
  try {
    const { hotelId, tableId, items, customer } = req.body;
    const hotel = await apnaHotel(hotelId, req.userId);
    if (!hotel) return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });

    const table = await HotelTable.findOne({ _id:tableId, hotelId });
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });

    // Table pe pehle se order khula hai toh wahi do, naya mat banao
    if (table.currentOrderId) {
      const purana = await FoodOrder.findById(table.currentOrderId);
      if (purana && purana.status !== 'complete' && purana.status !== 'cancel')
        return res.json({ success:true, data:purana, message:'Table pe order pehle se khula hai' });
    }

    const order = new FoodOrder({
      hotelId, orderType:'table', tableId, tableNo:table.tableNo,
      items:items || [], customer:customer || {},
      gstPercent:hotel.gstPercent, status:'khula'
    });
    await order.save();

    table.status = 'bhara'; table.currentOrderId = order._id;
    await table.save();
    socketBhejo(req, 'hotel-table-changed', { hotelId, tableId, status:'bhara' });
    res.status(201).json({ success:true, data:order });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 2. ORDER ME ITEM JODO - baad me aur roti mangi toh
router.post('/:id/add-items', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, error:'Order nahi mila' });
    if (!await apnaHotel(order.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye order tumhara nahi hai' });
    if (['complete','cancel'].includes(order.status))
      return res.status(400).json({ success:false, error:'Order band ho chuka hai' });

    (req.body.items || []).forEach(i => order.items.push(i));
    order.status = 'kot-gaya';
    await order.save();
    socketBhejo(req, 'hotel-kot-new', { hotelId:order.hotelId, orderId:order._id, tableNo:order.tableNo });
    res.json({ success:true, data:order });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 3. PARCEL / ONLINE ORDER - table nahi lagegi
router.post('/parcel', async (req, res) => {
  try {
    const { hotelId, items, customer, orderType } = req.body;
    const hotel = await Hotel.findById(hotelId);
    if (!hotel || !hotel.isLive)
      return res.status(404).json({ success:false, error:'Hotel live nahi hai' });
    if (!hotel.isOpen)
      return res.status(400).json({ success:false, error:'Hotel abhi band hai' });
    if (!items || !items.length)
      return res.status(400).json({ success:false, error:'Item toh chuno' });

    const order = new FoodOrder({
      hotelId, orderType:orderType || 'parcel', items, customer:customer || {},
      gstPercent:hotel.gstPercent,
      deliveryCharge: orderType === 'delivery' ? hotel.deliveryCharge : 0,
      status:'kot-gaya'
    });
    await order.save();
    socketBhejo(req, 'hotel-kot-new', { hotelId, orderId:order._id, tableNo:'PARCEL' });
    res.status(201).json({ success:true, data:order });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 4. KITCHEN SCREEN - jo banna baki hai wahi dikhe
router.get('/kitchen/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const orders = await FoodOrder.find({
      hotelId:req.params.hotelId,
      status:{ $in:['khula','kot-gaya'] },
      'items.kotStatus':{ $in:['pending','bann-raha'] }
    }).sort({ createdAt:1 });
    res.json({ success:true, count:orders.length, data:orders });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 5. ITEM READY / SERVED - kitchen tick karega
router.patch('/:id/item/:itemId', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, error:'Order nahi mila' });
    if (!await apnaHotel(order.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye order tumhara nahi hai' });

    const item = order.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ success:false, error:'Item nahi mila' });
    item.kotStatus = req.body.kotStatus || 'ready';

    const sabReady = order.items.every(i => ['ready','served','cancel'].includes(i.kotStatus));
    if (sabReady) order.status = 'ready';
    await order.save();
    socketBhejo(req, 'hotel-order-ready', { hotelId:order.hotelId, orderId:order._id, tableNo:order.tableNo });
    res.json({ success:true, data:order });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 6. BILL BANAO - discount yahi lagega
router.post('/:id/bill', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, error:'Order nahi mila' });
    if (!await apnaHotel(order.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye order tumhara nahi hai' });

    if (req.body.discount !== undefined) order.discount = Number(req.body.discount) || 0;
    order.status = 'bill-bana';
    if (!order.billNo) {
      const aaj = new Date(); aaj.setHours(0,0,0,0);
      order.billNo = await FoodOrder.countDocuments({
        hotelId:order.hotelId, createdAt:{ $gte:aaj }, billNo:{ $gt:0 } }) + 1;
    }
    await order.save();
    if (order.tableId)
      await HotelTable.findByIdAndUpdate(order.tableId, { status:'bill' });
    res.json({ success:true, data:order });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 7. PAYMENT - paisa mila, table khali. Udhaar bhi yahi.
router.post('/:id/pay', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, error:'Order nahi mila' });
    if (!await apnaHotel(order.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye order tumhara nahi hai' });

    const { paymentMode, paidAmount, customer } = req.body;
    order.paymentMode = paymentMode || 'cash';
    if (customer) order.customer = { ...order.customer.toObject(), ...customer };

    if (order.paymentMode === 'udhaar') {
      if (!order.customer.name && !order.customer.phone)
        return res.status(400).json({ success:false, error:'Udhaar ke liye naam ya phone jaruri hai' });
      order.paymentStatus = 'udhaar';
      order.paidAmount = Number(paidAmount) || 0;
    } else {
      order.paymentStatus = 'paid';
      order.paidAmount = Number(paidAmount) || order.totalAmount;
    }
    order.status = 'complete';
    await order.save();

    if (order.tableId)
      await HotelTable.findByIdAndUpdate(order.tableId,
        { status:'khali', currentOrderId:null, waiterId:null });
    socketBhejo(req, 'hotel-table-changed', { hotelId:order.hotelId, tableId:order.tableId, status:'khali' });
    res.json({ success:true, data:order, baki:Math.max(0, order.totalAmount - order.paidAmount) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 8. AAJ KE ORDER - malik ki list
router.get('/today/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const aaj = new Date(); aaj.setHours(0,0,0,0);
    const orders = await FoodOrder.find({ hotelId:req.params.hotelId, createdAt:{ $gte:aaj } })
      .sort({ createdAt:-1 });
    const bikri = orders.filter(o => o.status === 'complete' && o.paymentStatus === 'paid')
      .reduce((s,o) => s + o.totalAmount, 0);
    const udhaar = orders.filter(o => o.paymentStatus === 'udhaar')
      .reduce((s,o) => s + (o.totalAmount - o.paidAmount), 0);
    res.json({ success:true, count:orders.length, aajKiBikri:bikri, aajKaUdhaar:udhaar, data:orders });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 9. UDHAAR KHATA - kis kis ka baki hai
router.get('/udhaar/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const orders = await FoodOrder.find({ hotelId:req.params.hotelId, paymentStatus:'udhaar' })
      .sort({ createdAt:-1 });
    const total = orders.reduce((s,o) => s + (o.totalAmount - o.paidAmount), 0);
    res.json({ success:true, count:orders.length, totalUdhaar:total, data:orders });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 10. UDHAAR CHUKTA - paisa aa gaya
router.post('/:id/udhaar-clear', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, error:'Order nahi mila' });
    if (!await apnaHotel(order.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye order tumhara nahi hai' });
    order.paidAmount += Number(req.body.amount) || (order.totalAmount - order.paidAmount);
    if (order.paidAmount >= order.totalAmount) order.paymentStatus = 'paid';
    await order.save();
    res.json({ success:true, data:order, baki:Math.max(0, order.totalAmount - order.paidAmount) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 11. ORDER CANCEL - table bhi khali ho jayegi
router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, error:'Order nahi mila' });
    if (!await apnaHotel(order.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye order tumhara nahi hai' });
    order.status = 'cancel'; order.paymentStatus = 'cancel';
    await order.save();
    if (order.tableId)
      await HotelTable.findByIdAndUpdate(order.tableId, { status:'khali', currentOrderId:null });
    res.json({ success:true, message:'Order cancel, table khali' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;