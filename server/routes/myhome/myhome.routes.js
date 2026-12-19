// LOCATION: server/routes/myhome/myhome.routes.js - MY HOME API - V1
// MOUNT: server.js me - app.use('/api/myhome', require('./routes/myhome/myhome.routes'));
// RULE 1: Phone hi pehchan hai, aakhri 10 digit. Token nahi chahiye, Business jaisa hi hai.
// RULE 2: Jaane wala din khaali hota hai. Overlap check me checkOut barabar ho toh takraav nahi.
// RULE 3: Daam server gin-ega, page se aaya daam kabhi nahi maanega.
const express = require('express');
const router = express.Router();
const Property = require('../../models/myhome/Property');
const Booking = require('../../models/myhome/Booking');
const MyHomeRequest = require('../../models/myhome/MyHomeRequest');

var COMMISSION_PERCENT = 10;

function phone10(v){ return String(v || '').replace(/\D/g,'').slice(-10); }
function escRegex(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function dayStart(d){ var x = new Date(d); x.setHours(0,0,0,0); return x; }
function dateKey(d){
  var x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth()+1).padStart(2,'0') +
    '-' + String(x.getDate()).padStart(2,'0');
}
function nightsBetween(a,b){
  return Math.round((dayStart(b) - dayStart(a)) / 86400000);
}
// Beech me padne wali saari raatein, jaane wala din nahi
function nightKeys(a,b){
  var keys = [], d = dayStart(a), end = dayStart(b);
  while(d < end){ keys.push(dateKey(d)); d.setDate(d.getDate()+1); }
  return keys;
}
async function hasClash(propertyId, checkIn, checkOut, ignoreId){
  var f = {
    propertyId: propertyId,
    status: { $in:['pending','confirmed'] },
    checkIn: { $lt: dayStart(checkOut) },
    checkOut: { $gt: dayStart(checkIn) }
  };
  if(ignoreId) f._id = { $ne: ignoreId };
  return !!(await Booking.findOne(f).select('_id'));
}
function fail(res, code, msg){ return res.status(code).json({ success:false, error:msg }); }

/* ================= CUSTOMER ================= */

// GET /api/myhome/properties?city=&type=&checkIn=&checkOut=&guests=
router.get('/properties', async function(req,res){
  try{
    var f = { status:'approved', isActive:true };
    if(req.query.city) f.city = new RegExp('^' + escRegex(String(req.query.city).trim()), 'i');
    if(req.query.type && req.query.type !== 'all') f.type = req.query.type;
    if(req.query.guests) f.maxGuests = { $gte: Number(req.query.guests) || 1 };

    var list = await Property.find(f).sort({ rating:-1, createdAt:-1 }).limit(100).lean();

    // Date di hai toh bhare hue room hata do
    if(req.query.checkIn && req.query.checkOut){
      var keys = nightKeys(req.query.checkIn, req.query.checkOut);
      var busy = await Booking.find({
        propertyId: { $in: list.map(function(p){ return p._id; }) },
        status: { $in:['pending','confirmed'] },
        checkIn: { $lt: dayStart(req.query.checkOut) },
        checkOut: { $gt: dayStart(req.query.checkIn) }
      }).select('propertyId').lean();
      var busyIds = {};
      busy.forEach(function(b){ busyIds[String(b.propertyId)] = true; });
      list = list.filter(function(p){
        if(busyIds[String(p._id)]) return false;
        var blocked = p.blockedDates || [];
        return !keys.some(function(k){ return blocked.indexOf(k) !== -1; });
      });
    }
    res.json({ success:true, properties:list });
  }catch(e){ fail(res,500,e.message); }
});

// GET /api/myhome/properties/:id
router.get('/properties/:id', async function(req,res){
  try{
    var p = await Property.findById(req.params.id).lean();
    if(!p || p.status !== 'approved') return fail(res,404,'Room nahi mila');
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

// POST /api/myhome/bookings
router.post('/bookings', async function(req,res){
  try{
    var b = req.body || {};
    var guestPhone = phone10(b.guestPhone);
    var guestName = String(b.guestName || '').trim();
    if(!guestName) return fail(res,400,'Naam likho');
    if(guestPhone.length !== 10) return fail(res,400,'Phone 10 digit ka hona chahiye');
    if(!b.checkIn || !b.checkOut) return fail(res,400,'Date chuno');

    var checkIn = dayStart(b.checkIn), checkOut = dayStart(b.checkOut);
    var nights = nightsBetween(checkIn, checkOut);
    if(nights < 1) return fail(res,400,'Kam se kam 1 raat ki booking hogi');
    if(checkIn < dayStart(new Date())) return fail(res,400,'Purani date par booking nahi hogi');

    var p = await Property.findById(b.propertyId);
    if(!p || p.status !== 'approved' || !p.isActive) return fail(res,404,'Ye room abhi nahi mil raha');
    if(Number(b.guests || 1) > p.maxGuests)
      return fail(res,400,'Is room me zyada se zyada ' + p.maxGuests + ' aadmi reh sakte hain');
    if(guestPhone === p.ownerPhone) return fail(res,400,'Apna hi room book nahi kar sakte bhai');

    var keys = nightKeys(checkIn, checkOut);
    var blocked = p.blockedDates || [];
    if(keys.some(function(k){ return blocked.indexOf(k) !== -1; }))
      return fail(res,400,'In date par room band hai, dusri date chuno');
    if(await hasClash(p._id, checkIn, checkOut))
      return fail(res,400,'In date par room pehle se bhara hai, dusri date chuno');

    var total = nights * p.pricePerNight;
    var commission = Math.round(total * COMMISSION_PERCENT / 100);
    var payMode = b.payMode === 'at_property' ? 'at_property' : 'advance';

    var booking = await Booking.create({
      propertyId:p._id, propertyTitle:p.title,
      propertyImage:(p.images && p.images[0]) || '',
      city:p.city, area:p.area,
      ownerName:p.ownerName, ownerPhone:p.ownerPhone,
      guestName:guestName, guestPhone:guestPhone,
      guests:Number(b.guests || 1), note:String(b.note || '').trim(),
      checkIn:checkIn, checkOut:checkOut, nights:nights,
      pricePerNight:p.pricePerNight, totalAmount:total,
      commissionPercent:COMMISSION_PERCENT, commissionAmount:commission,
      ownerAmount:total - commission,
      payMode:payMode,
      advanceAmount: payMode === 'advance' ? Math.round(total * 0.2) : 0,
      status:'pending'
    });
    res.json({ success:true, booking:booking });
  }catch(e){ fail(res,500,e.message); }
});

// GET /api/myhome/my-bookings?phone=
router.get('/my-bookings', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    if(phone.length !== 10) return fail(res,400,'Phone dalo');
    var list = await Booking.find({ guestPhone:phone }).sort({ checkIn:-1 }).limit(100).lean();
    res.json({ success:true, bookings:list });
  }catch(e){ fail(res,500,e.message); }
});

// POST /api/myhome/bookings/:id/cancel
router.post('/bookings/:id/cancel', async function(req,res){
  try{
    var phone = phone10((req.body || {}).phone);
    var bk = await Booking.findById(req.params.id);
    if(!bk) return fail(res,404,'Booking nahi mili');
    if(bk.guestPhone !== phone) return fail(res,403,'Ye tumhari booking nahi hai');
    if(bk.status === 'cancelled') return fail(res,400,'Ye pehle se radd hai');
    if(bk.status === 'completed') return fail(res,400,'Ho chuki booking radd nahi hogi');

    var daysLeft = Math.ceil((dayStart(bk.checkIn) - dayStart(new Date())) / 86400000);
    bk.refundAmount = daysLeft >= 1 ? (bk.paidAmount || bk.advanceAmount || 0) : 0;
    bk.status = 'cancelled';
    bk.cancelledAt = new Date();
    await bk.save();
    res.json({ success:true, booking:bk });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= APPLY ================= */

// POST /api/myhome/request
router.post('/request', async function(req,res){
  try{
    var b = req.body || {};
    var ownerPhone = phone10(b.ownerPhone);
    var ownerName = String(b.ownerName || '').trim();
    var title = String(b.title || '').trim();
    var city = String(b.city || '').trim();
    var price = Number(b.pricePerNight || 0);
    var type = ['room','flat','pg','hotel'].indexOf(b.type) !== -1 ? b.type : 'room';

    if(!ownerName) return fail(res,400,'Apna naam likho');
    if(ownerPhone.length !== 10) return fail(res,400,'Phone 10 digit ka hona chahiye');
    if(!title) return fail(res,400,'Room ka naam likho');
    if(!city) return fail(res,400,'Sheher likho');
    if(!price) return fail(res,400,'Ek raat ka daam likho');

    var docs = Array.isArray(b.documents)
      ? b.documents.filter(function(d){ return d && d.url; }).map(function(d){
          return { label:String(d.label || 'Document'), name:String(d.name || ''), url:String(d.url) };
        }) : [];
    if(docs.length < 3) return fail(res,400,'Teeno document do, phir request jayegi');

    var old = await MyHomeRequest.findOne({ ownerPhone:ownerPhone, title:title, status:'pending' });
    if(old) return fail(res,400,'Is room ki request pehle se pending hai, status neeche dekho');

    var r = await MyHomeRequest.create({
      ownerName:ownerName, ownerPhone:ownerPhone, type:type, title:title,
      city:city, area:String(b.area || '').trim(), address:String(b.address || '').trim(),
      pricePerNight:price, maxGuests:Number(b.maxGuests || 2),
      message:String(b.message || '').trim(), documents:docs, status:'pending'
    });
    res.json({ success:true, request:r });
  }catch(e){ fail(res,500,e.message); }
});

// GET /api/myhome/my-requests?phone=
router.get('/my-requests', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    if(phone.length !== 10) return fail(res,400,'Phone dalo');
    var list = await MyHomeRequest.find({ ownerPhone:phone })
      .select('-documents.url').sort({ createdAt:-1 }).limit(20).lean();
    res.json({ success:true, requests:list });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= MALIK ================= */

async function hostData(phone){
  var properties = await Property.find({ ownerPhone:phone }).sort({ createdAt:-1 }).lean();
  var bookings = await Booking.find({ ownerPhone:phone }).sort({ checkIn:-1 }).limit(200).lean();
  return { properties:properties, bookings:bookings };
}
function monthEarning(bookings){
  var now = new Date();
  return bookings.filter(function(b){
    var d = new Date(b.checkIn);
    return (b.status === 'confirmed' || b.status === 'completed') &&
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce(function(sum,b){ return sum + (b.ownerAmount || 0); }, 0);
}

// GET /api/myhome/host/dashboard?phone=
router.get('/host/dashboard', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    if(phone.length !== 10) return fail(res,400,'Phone dalo');
    var d = await hostData(phone);
    res.json({ success:true, properties:d.properties, bookings:d.bookings,
      monthEarning:monthEarning(d.bookings) });
  }catch(e){ fail(res,500,e.message); }
});

// GET /api/myhome/host/earnings?phone=
router.get('/host/earnings', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    if(phone.length !== 10) return fail(res,400,'Phone dalo');
    var d = await hostData(phone);
    var now = new Date();
    var monthBookings = d.bookings.filter(function(b){
      var x = new Date(b.checkIn);
      return (b.status === 'confirmed' || b.status === 'completed') &&
        x.getMonth() === now.getMonth() && x.getFullYear() === now.getFullYear();
    }).length;
    var total = d.bookings
      .filter(function(b){ return b.status === 'completed'; })
      .reduce(function(s,b){ return s + (b.ownerAmount || 0); }, 0);
    var pending = d.bookings
      .filter(function(b){ return b.status === 'confirmed' && new Date(b.checkOut) > new Date(); })
      .reduce(function(s,b){ return s + (b.ownerAmount || 0); }, 0);
    res.json({ success:true, bookings:d.bookings, monthEarning:monthEarning(d.bookings),
      monthBookings:monthBookings, totalEarning:total, pendingAmount:pending,
      commissionPercent:COMMISSION_PERCENT });
  }catch(e){ fail(res,500,e.message); }
});

// POST /api/myhome/host/bookings/:id/status  { phone, status: confirmed|rejected }
router.post('/host/bookings/:id/status', async function(req,res){
  try{
    var phone = phone10((req.body || {}).phone);
    var status = (req.body || {}).status;
    if(['confirmed','rejected'].indexOf(status) === -1) return fail(res,400,'Haan ya na bolo');
    var bk = await Booking.findById(req.params.id);
    if(!bk) return fail(res,404,'Booking nahi mili');
    if(bk.ownerPhone !== phone) return fail(res,403,'Ye tumhare room ki booking nahi hai');
    if(bk.status !== 'pending') return fail(res,400,'Iska jawab pehle de chuke ho');
    if(status === 'confirmed' && await hasClash(bk.propertyId, bk.checkIn, bk.checkOut, bk._id))
      return fail(res,400,'In date par dusri booking pakki ho chuki hai');
    bk.status = status;
    bk.decidedAt = new Date();
    await bk.save();
    res.json({ success:true, booking:bk });
  }catch(e){ fail(res,500,e.message); }
});

// POST /api/myhome/host/properties/:id/toggle  { phone, isActive }
router.post('/host/properties/:id/toggle', async function(req,res){
  try{
    var phone = phone10((req.body || {}).phone);
    var p = await Property.findById(req.params.id);
    if(!p) return fail(res,404,'Room nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara room nahi hai');
    p.isActive = !!(req.body || {}).isActive;
    await p.save();
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

// GET /api/myhome/host/properties/:id/calendar?phone=
router.get('/host/properties/:id/calendar', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    var p = await Property.findById(req.params.id).lean();
    if(!p) return fail(res,404,'Room nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara room nahi hai');
    var bookings = await Booking.find({
      propertyId:p._id, status:{ $in:['pending','confirmed'] }
    }).sort({ checkIn:1 }).lean();
    res.json({ success:true, bookings:bookings, blockedDates:p.blockedDates || [] });
  }catch(e){ fail(res,500,e.message); }
});

// POST /api/myhome/host/properties/:id/block-date  { phone, date, blocked }
router.post('/host/properties/:id/block-date', async function(req,res){
  try{
    var b = req.body || {};
    var phone = phone10(b.phone);
    var date = String(b.date || '').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(res,400,'Date theek nahi hai');
    var p = await Property.findById(req.params.id);
    if(!p) return fail(res,404,'Room nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara room nahi hai');

    if(b.blocked){
      var clash = await Booking.findOne({
        propertyId:p._id, status:{ $in:['pending','confirmed'] },
        checkIn:{ $lte: dayStart(date) }, checkOut:{ $gt: dayStart(date) }
      }).select('_id');
      if(clash) return fail(res,400,'Is date par booking hai, band nahi hogi');
      if(p.blockedDates.indexOf(date) === -1) p.blockedDates.push(date);
    } else {
      p.blockedDates = p.blockedDates.filter(function(x){ return x !== date; });
    }
    await p.save();
    res.json({ success:true, blockedDates:p.blockedDates });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= ADMIN ================= */
// Hospital jaisa hi hai, admin par login nahi hai. Baad me band karna padega.

// GET /api/myhome/admin/requests?status=pending
router.get('/admin/requests', async function(req,res){
  try{
    var f = {};
    if(req.query.status) f.status = req.query.status;
    var list = await MyHomeRequest.find(f).sort({ createdAt:-1 }).limit(200).lean();
    var props = await Property.find({}).sort({ createdAt:-1 }).limit(200).lean();
    var bookings = await Booking.find({}).sort({ createdAt:-1 }).limit(100).lean();
    res.json({ success:true, requests:list, properties:props, bookings:bookings });
  }catch(e){ fail(res,500,e.message); }
});

// PUT /api/myhome/admin/requests/:id/approve
router.put('/admin/requests/:id/approve', async function(req,res){
  try{
    var r = await MyHomeRequest.findById(req.params.id);
    if(!r) return fail(res,404,'Request nahi mili');
    if(r.status === 'approved' && r.propertyId)
      return res.json({ success:true, request:r, propertyId:r.propertyId });

    // Room ki photo document me se nikaal lo, teesra wala room ki photo hota hai
    var roomPhoto = '';
    (r.documents || []).forEach(function(d){
      if(/photo/i.test(d.label || '') && d.url && d.url.indexOf('data:') !== 0) roomPhoto = d.url;
    });

    var p = await Property.create({
      ownerName:r.ownerName, ownerPhone:r.ownerPhone,
      type:r.type, title:r.title, description:r.message,
      city:r.city, area:r.area, address:r.address,
      images: roomPhoto ? [roomPhoto] : [],
      pricePerNight:r.pricePerNight, maxGuests:r.maxGuests,
      ownerVerified:true, status:'approved', isActive:true,
      approvedAt:new Date()
    });
    r.status = 'approved';
    r.propertyId = p._id;
    r.decidedAt = new Date();
    r.adminNote = String((req.body || {}).adminNote || '').trim();
    await r.save();
    res.json({ success:true, request:r, property:p });
  }catch(e){ fail(res,500,e.message); }
});

// PUT /api/myhome/admin/requests/:id/reject
router.put('/admin/requests/:id/reject', async function(req,res){
  try{
    var r = await MyHomeRequest.findById(req.params.id);
    if(!r) return fail(res,404,'Request nahi mili');
    r.status = 'rejected';
    r.decidedAt = new Date();
    r.adminNote = String((req.body || {}).adminNote || '').trim();
    await r.save();
    res.json({ success:true, request:r });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= ROOM KI JAANKARI BADALNA - EDIT PAGE ================= */
// RULE: Photo Cloudinary par jayegi, database me sirf link rahega. Base64 kabhi nahi.
const multer = require('multer');
const { cloudinary } = require('../../utils/cloudinary');
var mhUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb){
    if(file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Sirf photo chalegi'), false);
  }
});

// POST /api/myhome/host/upload-photo  (form me: photo, phone)
router.post('/host/upload-photo', mhUpload.single('photo'), async function(req,res){
  try{
    if(!req.file) return fail(res,400,'Photo nahi aayi');
    if(!process.env.CLOUDINARY_CLOUD_NAME)
      return fail(res,500,'Cloudinary ki setting nahi hai, server ki .env dekho');
    var result = await new Promise(function(resolve, reject){
      var stream = cloudinary.uploader.upload_stream(
        { folder:'samanlive/myhome', resource_type:'image',
          transformation:[{ width:1200, height:900, crop:'limit' },
                          { quality:'auto:good', fetch_format:'auto' }] },
        function(err, out){ err ? reject(err) : resolve(out); }
      );
      stream.end(req.file.buffer);
    });
    res.json({ success:true, url:result.secure_url });
  }catch(e){ fail(res,500,e.message); }
});

// GET /api/myhome/host/properties/:id?phone=  (malik apna room dekhe, approve ho ya na ho)
router.get('/host/properties/:id', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    var p = await Property.findById(req.params.id).lean();
    if(!p) return fail(res,404,'Room nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara room nahi hai');
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

// PUT /api/myhome/host/properties/:id  { phone, title, description, pricePerNight, ... }
router.put('/host/properties/:id', async function(req,res){
  try{
    var b = req.body || {};
    var phone = phone10(b.phone);
    var p = await Property.findById(req.params.id);
    if(!p) return fail(res,404,'Room nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara room nahi hai');

    if(b.title !== undefined){
      if(!String(b.title).trim()) return fail(res,400,'Room ka naam khaali nahi hoga');
      p.title = String(b.title).trim();
    }
    if(b.description !== undefined) p.description = String(b.description).trim();
    if(b.city !== undefined && String(b.city).trim()) p.city = String(b.city).trim();
    if(b.area !== undefined) p.area = String(b.area).trim();
    if(b.address !== undefined) p.address = String(b.address).trim();
    if(b.pricePerNight !== undefined){
      var price = Number(b.pricePerNight);
      if(!price || price < 1) return fail(res,400,'Daam theek likho');
      p.pricePerNight = price;
    }
    if(b.maxGuests !== undefined) p.maxGuests = Math.max(1, Number(b.maxGuests) || 1);
    if(b.rooms !== undefined) p.rooms = Math.max(1, Number(b.rooms) || 1);
    if(b.beds !== undefined) p.beds = Math.max(1, Number(b.beds) || 1);
    if(b.bathrooms !== undefined) p.bathrooms = Math.max(1, Number(b.bathrooms) || 1);
    if(b.checkInTime !== undefined) p.checkInTime = String(b.checkInTime).trim();
    if(b.checkOutTime !== undefined) p.checkOutTime = String(b.checkOutTime).trim();
    if(Array.isArray(b.amenities)) p.amenities = b.amenities.map(String).slice(0,20);
    if(Array.isArray(b.images)){
      p.images = b.images.map(String).filter(function(u){
        return u.indexOf('http') === 0;
      }).slice(0,10);
    }
    await p.save();
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

module.exports = router;