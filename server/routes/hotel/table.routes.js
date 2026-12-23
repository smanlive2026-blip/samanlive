// LOCATION: server/routes/hotel/table.routes.js - V3 HOTEL SYSTEM - TABLE MAP - FULL CODE
// MOUNT: app.use('/api/hotel/table', require('./routes/hotel/table.routes'))
// RULE: Table by default LIVE. Malik sirf live/band karega.
// RULE: Booked wala haal time se niklega, time khatam toh table apne aap khali.
const express = require('express');
const router = express.Router();
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const TableBooking = require('../../models/hotel/TableBooking');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

// Abhi kis table pe booking chal rahi hai
async function abhiWaliBooking(hotelId){
  const abhi = new Date();
  await TableBooking.updateMany(
    { hotelId, status:{ $in:['pending','confirm','aaya'] },
      endAt:{ $ne:null, $lte:abhi } },
    { status:'complete' });
  const chalRahi = await TableBooking.find({
    hotelId, status:{ $in:['pending','confirm','aaya'] },
    startAt:{ $lte:abhi }, endAt:{ $gt:abhi } })
    .select('tableId endAt customerName').lean();
  const map = {};
  chalRahi.forEach(b => { if (b.tableId) map[String(b.tableId)] = b; });
  return map;
}
function asalHalat(t, bookingMap){
  if (t.isLive === false || t.status === 'band') return 'band';
  if (t.currentOrderId) return t.status === 'bill' ? 'bill' : 'bhara';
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
    const bookingMap = await abhiWaliBooking(req.params.hotelId);
    const raw = await HotelTable.find({ hotelId:req.params.hotelId, isActive:true })
      .select('tableNo capacity area shape jagah status isLive currentOrderId sortOrder')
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
    if (table.currentOrderId)
      return res.status(400).json({ success:false, error:'Table pe order khula hai' });
    table.isActive = false;
    await table.save();
    res.json({ success:true, message:'Table hata di' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;