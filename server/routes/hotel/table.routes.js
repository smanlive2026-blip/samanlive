// LOCATION: server/routes/hotel/table.routes.js - V4 HOTEL SYSTEM - TABLE MAP - FULL CODE
// MOUNT: app.use('/api/hotel/table', require('./routes/hotel/table.routes'))
// RULE: Table by default LIVE. Malik sirf live/band karega.
// RULE: Booked wala haal time se niklega, time khatam toh table apne aap khali.
// RULE: Band ho chuka order table ko laal nahi rakhega, purana order apne aap saaf hoga.
// RULE: Request pending hai toh table peeli nahi hogi, Accept ke baad hi booked dikhegi.
const express = require('express');
const router = express.Router();
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const TableBooking = require('../../models/hotel/TableBooking');
const FoodOrder = require('../../models/hotel/FoodOrder');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

// Abhi kis table pe pakki booking chal rahi hai
async function abhiWaliBooking(hotelId){
  const abhi = new Date();
  // Time khatam wali pakki booking complete
  await TableBooking.updateMany(
    { hotelId, status:{ $in:['confirm','aaya'] },
      endAt:{ $ne:null, $lte:abhi } },
    { status:'complete' });
  // Jawab na mili request, time nikal gaya toh cancel
  await TableBooking.updateMany(
    { hotelId, status:'pending', startAt:{ $ne:null, $lte:abhi } },
    { status:'cancel', cancelBy:'owner' });
  const chalRahi = await TableBooking.find({
    hotelId, status:{ $in:['confirm','aaya'] },
    startAt:{ $lte:abhi }, endAt:{ $gt:abhi } })
    .select('tableId endAt customerName').lean();
  const map = {};
  chalRahi.forEach(b => { if (b.tableId) map[String(b.tableId)] = b; });
  return map;
}

// Band ho chuka order table pe atka hai toh saaf kar do
async function puranaOrderSaaf(hotelId){
  const tables = await HotelTable.find({
    hotelId, isActive:true, currentOrderId:{ $ne:null } })
    .select('_id currentOrderId').lean();
  if (!tables.length) return;
  const orders = await FoodOrder.find({
    _id:{ $in:tables.map(t => t.currentOrderId) } })
    .select('_id status').lean();
  const haal = {};
  orders.forEach(o => haal[String(o._id)] = o.status);
  const saafKaro = tables
    .filter(t => !haal[String(t.currentOrderId)] ||
      ['complete','cancel'].includes(haal[String(t.currentOrderId)]))
    .map(t => t._id);
  if (saafKaro.length)
    await HotelTable.updateMany(
      { _id:{ $in:saafKaro } },
      { status:'khali', currentOrderId:null, waiterId:null,
        bookedFor:{ name:'', phone:'', time:null } });
}

function asalHalat(t, bookingMap){
  if (t.isLive === false || t.status === 'band') return 'band';
  const order = t.currentOrderId;
  const orderChalu = order && typeof order === 'object'
    ? !['complete','cancel'].includes(order.status)
    : !!order;
  if (orderChalu) return t.status === 'bill' ? 'bill' : 'bhara';
  if (bookingMap[String(t._id)]) return 'booked';
  return 'khali';
}

// 1. CUSTOMER KA TABLE MAP - bina login
router.get('/public/:hotelId', async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.hotelId)
      .select('isLive isOpen mode features');
    if (!hotel || !hotel.isLive)
      return res.status(404).json({ success:false, error:'Hotel live nahi hai' });
    await puranaOrderSaaf(req.params.hotelId);
    const bookingMap = await abhiWaliBooking(req.params.hotelId);
    const raw = await HotelTable.find({ hotelId:req.params.hotelId, isActive:true })
      .select('tableNo capacity area shape jagah status isLive currentOrderId sortOrder')
      .populate('currentOrderId', 'status')
      .sort({ area:1, sortOrder:1, tableNo:1 }).lean();
    const tables = raw.map(t => ({
      _id:t._id, tableNo:t.tableNo, capacity:t.capacity, area:t.area,
      shape:t.shape, jagah:t.jagah, isLive:t.isLive !== false,
      status:asalHalat(t, bookingMap),
      bookedTill:bookingMap[String(t._id)]?.endAt || null
    }));
    const areas = {};
    tables.forEach(t => (areas[t.area] = areas[t.area] || []).push(t));
    res.json({ success:true, isOpen:hotel.isOpen, mode:hotel.mode,
      ginati:{ total:tables.length,
        khali:tables.filter(t=>t.status==='khali').length,
        bhara:tables.filter(t=>t.status==='bhara').length,
        booked:tables.filter(t=>t.status==='booked').length },
      areas, data:tables });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. MALIK KA TABLE MAP
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    await puranaOrderSaaf(req.params.hotelId);
    const bookingMap = await abhiWaliBooking(req.params.hotelId);
    const raw = await HotelTable.find({ hotelId:req.params.hotelId, isActive:true })
      .populate('currentOrderId', 'orderNo totalAmount status createdAt')
      .sort({ area:1, sortOrder:1, tableNo:1 }).lean();
    const tables = raw.map(t => ({ ...t, status:asalHalat(t, bookingMap),
      bookedTill:bookingMap[String(t._id)]?.endAt || null }));
    res.json({ success:true,
      ginati:{ total:tables.length,
        khali:tables.filter(t=>t.status==='khali').length,
        bhara:tables.filter(t=>t.status==='bhara').length,
        bill:tables.filter(t=>t.status==='bill').length,
        booked:tables.filter(t=>t.status==='booked').length },
      data:tables });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. TABLE JODO - nayi table apne aap LIVE
router.post('/add', authenticateToken, async (req, res) => {
  try {
    const { hotelId, tableNo, capacity, area, shape, jagah, count } = req.body;
    if (!await apnaHotel(hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    if (count) {
      const last = await HotelTable.countDocuments({ hotelId });
      const nayi = [];
      for (let i = 1; i <= Math.min(count, 50); i++)
        nayi.push({ hotelId, tableNo:'T'+(last+i), capacity:capacity||4,
                    area:area||'Main', shape:shape||'chaukor',
                    isLive:true, sortOrder:last+i });
      const saved = await HotelTable.insertMany(nayi);
      return res.status(201).json({ success:true, count:saved.length, data:saved });
    }
    if (!tableNo) return res.status(400).json({ success:false, error:'Table number bhejo' });
    const table = new HotelTable({ hotelId, tableNo, capacity:capacity||4,
      area:area||'Main', shape:shape||'chaukor', jagah:jagah||'', isLive:true });
    await table.save();
    res.status(201).json({ success:true, data:table });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success:false, error:'Ye table number pehle se hai' });
    res.status(400).json({ success:false, error:err.message });
  }
});

// 4. TABLE BADLO - area, aakar, jagah, aur LIVE/BAND
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const table = await HotelTable.findById(req.params.id);
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });
    if (!await apnaHotel(table.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye table tumhari nahi hai' });
    ['tableNo','capacity','area','shape','jagah','sortOrder','isLive'].forEach(k => {
      if (req.body[k] !== undefined) table[k] = req.body[k];
    });
    await table.save();
    res.json({ success:true, data:table });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 5. TABLE LIVE / BAND - malik ka ekmatra control
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const table = await HotelTable.findById(req.params.id);
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });
    if (!await apnaHotel(table.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye table tumhari nahi hai' });
    if (req.body.isLive !== undefined) table.isLive = !!req.body.isLive;
    else if (req.body.status === 'band') table.isLive = false;
    else if (req.body.status === 'khali') table.isLive = true;
    await table.save();
    const io = req.app.get('io');
    if (io) io.emit('hotel-table-changed', { hotelId:table.hotelId, tableId:table._id });
    res.json({ success:true, data:table,
      message: table.isLive ? 'Table LIVE ho gayi 🟢' : 'Table band kar di ⚪' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 6. TABLE HATAO
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const table = await HotelTable.findById(req.params.id);
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });
    if (!await apnaHotel(table.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye table tumhari nahi hai' });
    await puranaOrderSaaf(table.hotelId);
    const taaza = await HotelTable.findById(req.params.id).select('currentOrderId');
    if (taaza.currentOrderId)
      return res.status(400).json({ success:false, error:'Table pe order khula hai' });
    table.isActive = false;
    await table.save();
    res.json({ success:true, message:'Table hata di' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;