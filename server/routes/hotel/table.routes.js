// LOCATION: server/routes/hotel/table.routes.js - V2 HOTEL SYSTEM - TABLE MAP + MANAGE - FULL CODE
// MOUNT: app.use('/api/hotel/table', require('./routes/hotel/table.routes'))
// RULE: /public wala customer ke liye hai, usme grahak ka naam phone kabhi mat bhejna
const express = require('express');
const router = express.Router();
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

// 1. CUSTOMER KA TABLE MAP - bina login, sirf live hotel ka
router.get('/public/:hotelId', async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.hotelId).select('isLive isOpen features');
    if (!hotel || !hotel.isLive)
      return res.status(404).json({ success:false, error:'Hotel live nahi hai' });
    const tables = await HotelTable.find({ hotelId:req.params.hotelId, isActive:true })
      .select('tableNo capacity area shape jagah status sortOrder')
      .sort({ area:1, sortOrder:1, tableNo:1 }).lean();
    const areas = {};
    tables.forEach(t => (areas[t.area] = areas[t.area] || []).push(t));
    res.json({ success:true, isOpen:hotel.isOpen,
      tableBooking:!!hotel.features.tableBooking,
      ginati:{ total:tables.length,
        khali:tables.filter(t=>t.status==='khali').length,
        bhara:tables.filter(t=>t.status==='bhara').length,
        booked:tables.filter(t=>t.status==='booked').length },
      areas, data:tables });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. SAARI TABLE - malik ka dashboard map
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const tables = await HotelTable.find({ hotelId:req.params.hotelId, isActive:true })
      .populate('currentOrderId', 'orderNo totalAmount status createdAt')
      .sort({ area:1, sortOrder:1, tableNo:1 });
    const ginati = {
      total:tables.length,
      khali:tables.filter(t=>t.status==='khali').length,
      bhara:tables.filter(t=>t.status==='bhara').length,
      bill:tables.filter(t=>t.status==='bill').length,
      booked:tables.filter(t=>t.status==='booked').length
    };
    res.json({ success:true, ginati, data:tables });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. TABLE JODO - ek ya ek saath kai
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
                    area:area||'Main', shape:shape||'chaukor', sortOrder:last+i });
      const saved = await HotelTable.insertMany(nayi);
      return res.status(201).json({ success:true, count:saved.length, data:saved });
    }
    if (!tableNo) return res.status(400).json({ success:false, error:'Table number bhejo' });
    const table = new HotelTable({ hotelId, tableNo, capacity:capacity||4,
      area:area||'Main', shape:shape||'chaukor', jagah:jagah||'' });
    await table.save();
    res.status(201).json({ success:true, data:table });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success:false, error:'Ye table number pehle se hai' });
    res.status(400).json({ success:false, error:err.message });
  }
});

// 4. TABLE BADLO - capacity, area, naam, aakar, jagah
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const table = await HotelTable.findById(req.params.id);
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });
    if (!await apnaHotel(table.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye table tumhari nahi hai' });
    ['tableNo','capacity','area','shape','jagah','sortOrder'].forEach(k => {
      if (req.body[k] !== undefined) table[k] = req.body[k];
    });
    await table.save();
    res.json({ success:true, data:table });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 5. TABLE BAND / CHALU
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const table = await HotelTable.findById(req.params.id);
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });
    if (!await apnaHotel(table.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye table tumhari nahi hai' });
    if (table.currentOrderId && req.body.status === 'band')
      return res.status(400).json({ success:false, error:'Table pe order khula hai, pehle bill karo' });
    table.status = req.body.status || 'khali';
    if (table.status === 'khali') {
      table.currentOrderId = null;
      table.bookedFor = { name:'', phone:'', time:null };
    }
    await table.save();
    const io = req.app.get('io');
    if (io) io.emit('hotel-table-changed', { hotelId:table.hotelId, tableId:table._id, status:table.status });
    res.json({ success:true, data:table });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 6. TABLE HATAO - bhari table nahi hategi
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