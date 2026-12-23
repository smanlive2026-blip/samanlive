// LOCATION: server/routes/hotel/booking.routes.js - V5 HOTEL SYSTEM - BOOKING REQUEST + CUSTOMER HISTORY - FULL CODE
// MOUNT: app.use('/api/hotel/booking', require('./routes/hotel/booking.routes'))
// RULE: Customer request bhejega, malik Accept karega tabhi booking pakki hogi
// RULE: Request pending hai tab tak wo time dusre ko nahi milega
// RULE: Time nikal gaya aur malik ne jawab nahi diya toh request apne aap band
// RULE: Customer apne phone se apni saari booking dekh payega, purani bhi
const express = require('express');
const router = express.Router();
const TableBooking = require('../../models/hotel/TableBooking');
const HotelTable = require('../../models/hotel/HotelTable');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

async function puraniBookingSaaf(hotelId){
  if (!hotelId) return;
  const abhi = new Date();
  const khatam = await TableBooking.find({
    hotelId, status:{ $in:['confirm','aaya'] },
    endAt:{ $ne:null, $lte:abhi } }).select('_id tableId');
  if (khatam.length){
    await TableBooking.updateMany(
      { _id:{ $in:khatam.map(b=>b._id) } }, { status:'complete' });
    const tableIds = khatam.map(b=>b.tableId).filter(Boolean);
    if (tableIds.length)
      await HotelTable.updateMany(
        { _id:{ $in:tableIds }, status:'booked', currentOrderId:null },
        { status:'khali', bookedFor:{ name:'', phone:'', time:null } });
  }
  await TableBooking.updateMany(
    { hotelId, status:'pending', startAt:{ $ne:null, $lte:abhi } },
    { status:'cancel', cancelBy:'owner' });
}

// 1. CUSTOMER REQUEST BHEJE - abhi pakki nahi hai
router.post('/create', async (req, res) => {
  try {
    const { hotelId, customerName, customerPhone, type, tableId,
            totalPeople, durationMin } = req.body;
    if (!hotelId || !customerName || !customerPhone)
      return res.status(400).json({ success:false, error:'Naam aur phone jaruri hai' });
    const hotel = await Hotel.findById(hotelId);
    if (!hotel || !hotel.isLive)
      return res.status(404).json({ success:false, error:'Hotel live nahi hai' });
    if (type === 'banquet' && !hotel.features.banquet)
      return res.status(400).json({ success:false, error:'Yahan banquet nahi hota' });

    await puraniBookingSaaf(hotelId);
    const booking = new TableBooking(req.body);
    booking.status = 'pending';
    booking.customerPhone = String(customerPhone).replace(/\D/g,'').slice(-10);

    if (type !== 'banquet') {
      if (!tableId)
        return res.status(400).json({ success:false, error:'Pehle table chuno' });
      const table = await HotelTable.findOne({ _id:tableId, hotelId, isActive:true });
      if (!table)
        return res.status(404).json({ success:false, error:'Ye table is hotel ki nahi hai' });
      if (table.isLive === false || table.status === 'band')
        return res.status(400).json({ success:false, error:'Ye table abhi band hai, dusri chuno' });
      if (totalPeople && totalPeople > table.capacity)
        return res.status(400).json({ success:false,
          error:'Is table pe sirf ' + table.capacity + ' log baith sakte hai, badi table chuno' });

      const startAt = req.body.startAt ? new Date(req.body.startAt) : null;
      if (!startAt || isNaN(startAt))
        return res.status(400).json({ success:false, error:'Aane ka time chuno' });
      if (startAt < new Date(Date.now() - 5*60000))
        return res.status(400).json({ success:false, error:'Ye time nikal gaya, aage ka time chuno' });
      const minute = Math.min(Math.max(Number(durationMin) || 60, 30), 240);
      const endAt = new Date(startAt.getTime() + minute*60000);

      const takraav = await TableBooking.findOne({
        tableId, status:{ $in:['pending','confirm','aaya'] },
        startAt:{ $lt:endAt }, endAt:{ $gt:startAt } });
      if (takraav)
        return res.status(400).json({ success:false,
          error: takraav.status === 'pending'
            ? 'Is time ki request pehle se gayi hui hai, dusra time ya dusri table chuno'
            : 'Ye table us time pe pehle se book hai, dusra time ya dusri table chuno' });

      booking.tableId = table._id;
      booking.tableNo = table.tableNo;
      booking.startAt = startAt;
      booking.endAt = endAt;
      booking.durationMin = minute;
      booking.bookingDate = startAt;
      booking.bookingTime = req.body.bookingTime || '';
    }
    if (type === 'banquet' && booking.perPlateRate && booking.totalPeople)
      booking.totalAmount = booking.perPlateRate * booking.totalPeople;
    await booking.save();

    const io = req.app.get('io');
    if (io) io.emit('hotel-booking-new', { hotelId, bookingId:booking._id });
    res.status(201).json({ success:true, data:booking,
      message:'Request chali gayi ⏳ Hotel wala accept karega tab booking pakki hogi' });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 2. CUSTOMER KI SAARI BOOKING - phone se, profile me dikhegi
// NOTE: Ye /:hotelId se PEHLE rehna chahiye, warna 'my' ko hotelId samajh lega
router.get('/my/:phone', async (req, res) => {
  try {
    const phone = String(req.params.phone || '').replace(/\D/g,'').slice(-10);
    if (phone.length !== 10)
      return res.status(400).json({ success:false, error:'Mobile 10 digit ka bhejo' });
    const list = await TableBooking.find({
      customerPhone:{ $regex:phone + '$' } })
      .populate('hotelId', 'hotelName mode phone address')
      .sort({ startAt:-1 }).limit(50).lean();

    const hotelIds = [...new Set(list.map(b =>
      String(b.hotelId?._id || b.hotelId)).filter(Boolean))];
    for (const id of hotelIds) await puraniBookingSaaf(id);

    const taaza = await TableBooking.find({
      customerPhone:{ $regex:phone + '$' } })
      .populate('hotelId', 'hotelName mode phone address')
      .sort({ startAt:-1 }).limit(50).lean();

    const abhi = new Date();
    const aaneWali = taaza.filter(b =>
      ['pending','confirm','aaya'].includes(b.status) &&
      (!b.endAt || new Date(b.endAt) >= abhi))
      .sort((a,b) => new Date(a.startAt) - new Date(b.startAt));
    const purani = taaza.filter(b => !aaneWali.includes(b));

    res.json({ success:true, count:taaza.length,
      pendingCount:aaneWali.filter(b=>b.status==='pending').length,
      aaneWali, purani, data:[...aaneWali, ...purani] });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. EK TABLE KI BOOKING - customer ko booked time dikhane ke liye
router.get('/table/:tableId', async (req, res) => {
  try {
    const table = await HotelTable.findById(req.params.tableId)
      .select('hotelId tableNo capacity area shape jagah isLive status');
    if (!table) return res.status(404).json({ success:false, error:'Table nahi mili' });
    await puraniBookingSaaf(table.hotelId);
    const din = req.query.date ? new Date(req.query.date) : new Date();
    din.setHours(0,0,0,0);
    const agla = new Date(din); agla.setDate(agla.getDate()+1);
    const bookings = await TableBooking.find({
      tableId:req.params.tableId, status:{ $in:['pending','confirm','aaya'] },
      startAt:{ $gte:din, $lt:agla } })
      .select('startAt endAt durationMin status').sort({ startAt:1 }).lean();
    res.json({ success:true, table, data:bookings });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 4. CUSTOMER APNI REQUEST KA HAAL DEKHE - accept hua ya nahi
router.get('/status/:id', async (req, res) => {
  try {
    const booking = await TableBooking.findById(req.params.id)
      .select('hotelId status tableNo startAt endAt customerPhone cancelBy');
    if (!booking) return res.status(404).json({ success:false, error:'Booking nahi mili' });
    const phone = String(req.query.phone || '').replace(/\D/g,'').slice(-10);
    if (phone !== String(booking.customerPhone).replace(/\D/g,'').slice(-10))
      return res.status(403).json({ success:false, error:'Phone match nahi hua' });
    await puraniBookingSaaf(booking.hotelId);
    const taaza = await TableBooking.findById(req.params.id)
      .select('status tableNo startAt endAt cancelBy');
    res.json({ success:true, data:taaza });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 5. CUSTOMER KHUD CANCEL KARE
router.patch('/:id/customer-cancel', async (req, res) => {
  try {
    const booking = await TableBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success:false, error:'Booking nahi mili' });
    const phone = String(req.body.customerPhone || '').replace(/\D/g,'').slice(-10);
    if (phone !== String(booking.customerPhone).replace(/\D/g,'').slice(-10))
      return res.status(403).json({ success:false, error:'Phone match nahi hua' });
    booking.status = 'cancel';
    booking.cancelBy = 'customer';
    await booking.save();
    if (booking.tableId)
      await HotelTable.updateOne(
        { _id:booking.tableId, status:'booked', currentOrderId:null },
        { status:'khali', bookedFor:{ name:'', phone:'', time:null } });
    res.json({ success:true, message:'Booking cancel ho gayi, table khali hai' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 6. MALIK KI BOOKING LIST - request sabse upar
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    await puraniBookingSaaf(req.params.hotelId);
    const query = { hotelId:req.params.hotelId };
    if (req.query.type) query.type = req.query.type;
    if (req.query.status) query.status = req.query.status;
    if (req.query.upcoming) query.endAt = { $gte:new Date() };
    const list = await TableBooking.find(query).sort({ startAt:1 }).lean();
    list.sort((a,b) => (a.status==='pending'?0:1) - (b.status==='pending'?0:1));
    list.forEach(b => b.bakiAmount = Math.max(0, b.totalAmount - b.advanceAmount));
    res.json({ success:true, count:list.length,
      pendingCount:list.filter(b=>b.status==='pending').length, data:list });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 7. MALIK ACCEPT / REJECT KARE - accept tabhi pakki
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const booking = await TableBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success:false, error:'Booking nahi mili' });
    if (!await apnaHotel(booking.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye booking tumhari nahi hai' });

    booking.status = req.body.status || 'confirm';
    if (booking.status === 'cancel') booking.cancelBy = 'owner';
    if (req.body.advanceAmount !== undefined)
      booking.advanceAmount = Number(req.body.advanceAmount) || 0;
    if (req.body.perPlateRate !== undefined) {
      booking.perPlateRate = Number(req.body.perPlateRate) || 0;
      booking.totalAmount = booking.perPlateRate * booking.totalPeople;
    }
    await booking.save();

    if (booking.tableId && booking.status === 'confirm' &&
        booking.startAt && booking.startAt <= new Date())
      await HotelTable.findByIdAndUpdate(booking.tableId, {
        status:'booked',
        bookedFor:{ name:booking.customerName, phone:booking.customerPhone,
                    time:booking.endAt } });
    if (booking.tableId && ['cancel','complete','no-show'].includes(booking.status))
      await HotelTable.updateOne(
        { _id:booking.tableId, status:'booked', currentOrderId:null },
        { status:'khali', bookedFor:{ name:'', phone:'', time:null } });

    const io = req.app.get('io');
    if (io) io.emit('hotel-table-changed', { hotelId:booking.hotelId });
    res.json({ success:true, data:booking,
      message: booking.status === 'confirm'
        ? 'Booking accept ho gayi ✅' : 'Booking reject kar di' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;