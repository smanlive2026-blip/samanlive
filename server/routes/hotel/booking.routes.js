// LOCATION: server/routes/hotel/booking.routes.js - V1 HOTEL SYSTEM - TABLE/BANQUET BOOKING - FULL CODE
// MOUNT: app.use('/api/hotel/booking', require('./routes/hotel/booking.routes'))
const express = require('express');
const router = express.Router();
const TableBooking = require('../../models/hotel/TableBooking');
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

// 1. CUSTOMER BOOKING KARE - bina login bhi chalega
router.post('/create', async (req, res) => {
  try {
    const { hotelId, customerName, customerPhone, bookingDate, type } = req.body;
    if (!hotelId || !customerName || !customerPhone || !bookingDate)
      return res.status(400).json({ success:false, error:'Naam, phone aur date jaruri hai' });
    const hotel = await Hotel.findById(hotelId);
    if (!hotel || !hotel.isLive)
      return res.status(404).json({ success:false, error:'Hotel live nahi hai' });
    if (type === 'banquet' && !hotel.features.banquet)
      return res.status(400).json({ success:false, error:'Yahan banquet nahi hota' });

    const booking = new TableBooking(req.body);
    if (type === 'banquet' && booking.perPlateRate && booking.totalPeople)
      booking.totalAmount = booking.perPlateRate * booking.totalPeople;
    await booking.save();

    const io = req.app.get('io');
    if (io) io.emit('hotel-booking-new', { hotelId, bookingId:booking._id, type:booking.type });
    res.status(201).json({ success:true, data:booking,
      message:'Booking bhej di, hotel wala confirm karega' });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 2. MALIK KI BOOKING LIST - aaj ki ya aane wali
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const query = { hotelId:req.params.hotelId };
    if (req.query.type) query.type = req.query.type;
    if (req.query.status) query.status = req.query.status;
    if (req.query.date) {
      const din = new Date(req.query.date); din.setHours(0,0,0,0);
      const agla = new Date(din); agla.setDate(agla.getDate()+1);
      query.bookingDate = { $gte:din, $lt:agla };
    } else if (req.query.upcoming) {
      const aaj = new Date(); aaj.setHours(0,0,0,0);
      query.bookingDate = { $gte:aaj };
    }
    const list = await TableBooking.find(query).sort({ bookingDate:1 }).lean();
    list.forEach(b => b.bakiAmount = Math.max(0, b.totalAmount - b.advanceAmount));
    res.json({ success:true, count:list.length, data:list });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. BOOKING CONFIRM / CANCEL - table bhi band ho jayegi us time ke liye
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const booking = await TableBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success:false, error:'Booking nahi mili' });
    if (!await apnaHotel(booking.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye booking tumhari nahi hai' });

    booking.status = req.body.status || 'confirm';
    if (req.body.tableId) {
      const table = await HotelTable.findById(req.body.tableId);
      if (table) { booking.tableId = table._id; booking.tableNo = table.tableNo; }
    }
    if (req.body.advanceAmount !== undefined)
      booking.advanceAmount = Number(req.body.advanceAmount) || 0;
    if (req.body.perPlateRate !== undefined) {
      booking.perPlateRate = Number(req.body.perPlateRate) || 0;
      booking.totalAmount = booking.perPlateRate * booking.totalPeople;
    }
    await booking.save();

    if (booking.tableId && booking.status === 'confirm')
      await HotelTable.findByIdAndUpdate(booking.tableId, {
        status:'booked',
        bookedFor:{ name:booking.customerName, phone:booking.customerPhone,
                    time:booking.bookingDate } });
    if (booking.tableId && ['cancel','complete','no-show'].includes(booking.status))
      await HotelTable.findByIdAndUpdate(booking.tableId,
        { status:'khali', bookedFor:{ name:'', phone:'', time:null } });

    res.json({ success:true, data:booking,
      baki:Math.max(0, booking.totalAmount - booking.advanceAmount) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;