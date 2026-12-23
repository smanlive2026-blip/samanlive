// LOCATION: server/routes/hotel/hotel.routes.js - V2 HOTEL SYSTEM - HOTEL BANANA/LIVE/LIST - FULL CODE
// MOUNT: app.use('/api/hotel', require('./routes/hotel/hotel.routes'))
// V2: Malik ka photo naam main profile se apne aap aayega, alag se dalna nahi padega
// RULE: /admin/all aur /public aur /my hamesha /:id se pehle rahenge, warna id samajh lega
const express = require('express');
const router = express.Router();
const Hotel = require('../../models/hotel/Hotel');
const HotelTable = require('../../models/hotel/HotelTable');
const { authenticateToken } = require('../../middleware/authenticateToken');

// Malik ka photo profile se nikalo
function malikPhoto(hotel){
  const malik = (hotel && hotel.ownerId && typeof hotel.ownerId === 'object')
    ? hotel.ownerId : {};
  hotel.ownerPhoto = malik.profilePic || malik.avatar || malik.photo || '';
  hotel.ownerProfileName = malik.name || hotel.ownerName;
  delete hotel.ownerId;
  delete hotel.createdBy;
  delete hotel.email;
  return hotel;
}

// 1. HOTEL/DHABA BANAO - table apne aap ban jayegi
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { hotelName, ownerName, phone, mode, tableCount } = req.body;
    if (!hotelName || !ownerName || !phone)
      return res.status(400).json({ success:false, error:'Naam, malik ka naam aur phone jaruri hai' });

    const data = { ...req.body };
    delete data.tableCount;
    delete data.isLive;
    delete data.rating;
    delete data.totalReviews;
    const hotel = new Hotel({ ...data, ownerId:req.userId, createdBy:req.userId, isLive:false });
    await hotel.save();

    const count = Math.min(parseInt(tableCount) || 6, 100);
    const tables = [];
    for (let i = 1; i <= count; i++)
      tables.push({ hotelId:hotel._id, tableNo:'T'+i, capacity:4, sortOrder:i });
    await HotelTable.insertMany(tables);

    res.status(201).json({ success:true, hotel, tableCount:count });
  } catch (err) {
    console.error('Hotel create error:', err);
    res.status(400).json({ success:false, error:err.message });
  }
});

// 2. MERE HOTEL - malik ke apne
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const hotels = await Hotel.find({ $or:[{ownerId:req.userId},{createdBy:req.userId}] })
      .sort({ createdAt:-1 });
    res.json({ success:true, count:hotels.length, data:hotels });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. PUBLIC LIST - customer ko sirf LIVE wale dikhenge, malik ke photo ke saath
router.get('/public', async (req, res) => {
  try {
    const { mode, city, areaCode, foodType, search } = req.query;
    const query = { isLive:true, isActive:true };
    if (mode) query.mode = mode;
    if (city) query['address.city'] = new RegExp(city, 'i');
    if (areaCode) query.areaCode = areaCode.toUpperCase();
    if (foodType) query.foodType = { $in:[foodType,'both'] };
    if (search) query.hotelName = new RegExp(search, 'i');

    const hotels = await Hotel.find(query)
      .populate('ownerId', 'name avatar profilePic photo')
      .sort({ isOpen:-1, rating:-1, createdAt:-1 }).limit(100).lean();
    hotels.forEach(malikPhoto);
    res.json({ success:true, count:hotels.length, data:hotels });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3.5 ADMIN - SAARE HOTEL, live ho ya na ho
router.get('/admin/all', authenticateToken, async (req, res) => {
  try {
    const hotels = await Hotel.find({ isActive:true })
      .populate('ownerId', 'name avatar profilePic photo')
      .sort({ isLive:1, createdAt:-1 }).limit(300).lean();
    hotels.forEach(h => {
      const malik = (h.ownerId && typeof h.ownerId === 'object') ? h.ownerId : {};
      h.ownerPhoto = malik.profilePic || malik.avatar || malik.photo || '';
      h.ownerId = malik._id || h.ownerId;
    });
    res.json({ success:true, count:hotels.length,
      liveCount:hotels.filter(h=>h.isLive).length, data:hotels });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 4. EK HOTEL KI DETAIL - malik ka photo naam main profile se apne aap
router.get('/:id', async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.id)
      .populate('ownerId', 'name avatar profilePic photo')
      .lean();
    if (!hotel) return res.status(404).json({ success:false, error:'Hotel nahi mila' });
    res.json({ success:true, data:malikPhoto(hotel) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 5. UPDATE - malik apni setting badle, mode bhi
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const hotel = await Hotel.findOne({ _id:req.params.id, ownerId:req.userId });
    if (!hotel) return res.status(404).json({ success:false, error:'Hotel nahi mila ya tumhara nahi hai' });
    const band = ['ownerId','createdBy','isLive','rating','totalReviews','plan'];
    band.forEach(k => delete req.body[k]);
    Object.assign(hotel, req.body);
    await hotel.save();
    res.json({ success:true, data:hotel });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 6. LIVE KARO / BAND KARO - ye admin karega
router.patch('/:id/live', authenticateToken, async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) return res.status(404).json({ success:false, error:'Hotel nahi mila' });
    hotel.isLive = req.body.isLive !== undefined ? !!req.body.isLive : !hotel.isLive;
    await hotel.save();
    const io = req.app.get('io');
    if (io) io.emit('hotel-live-changed', { hotelId:hotel._id, isLive:hotel.isLive });
    res.json({ success:true, isLive:hotel.isLive,
      message: hotel.isLive ? 'Hotel LIVE ho gaya' : 'Hotel band kar diya' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 7. KHULA / BAND - roz wala switch, malik karega
router.patch('/:id/open', authenticateToken, async (req, res) => {
  try {
    const hotel = await Hotel.findOne({ _id:req.params.id, ownerId:req.userId });
    if (!hotel) return res.status(404).json({ success:false, error:'Hotel nahi mila' });
    hotel.isOpen = !hotel.isOpen;
    await hotel.save();
    res.json({ success:true, isOpen:hotel.isOpen });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;