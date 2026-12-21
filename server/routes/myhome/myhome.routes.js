// LOCATION: server/routes/myhome/myhome.routes.js - MY HOME API - V6 DOCUMENT LINK HI
// MOUNT: server.js me - app.use('/api/myhome', require('./routes/myhome/myhome.routes'));
// RULE 1: Phone hi pehchan hai, aakhri 10 digit.
// RULE 2: Jaane wala din khaali hota hai.
// RULE 3: Daam server gin-ega, page se aaya daam kabhi nahi maanega.
// RULE 4 V2: Booking room ke hisaab se.
// RULE 5 V2: Purane ghar me room na ho toh Room 1 apne aap ban jayega.
// V3: Har baat par khabar jayegi.
// V4: Taala - login wala token lagega, admin wala rasta sirf admin ke liye.
// V5: Malik 6 ghante jawab na de toh booking khud radd, room khul jayega.
//     Mehmaan jaane ke baad booking khud poori, tabhi kamai me judegi.
// V6: Document ke naam par sirf link chalega, database me photo nahi ghusegi.
const express = require('express');
const router = express.Router();
const Property = require('../../models/myhome/Property');
const Booking = require('../../models/myhome/Booking');
const MyHomeRequest = require('../../models/myhome/MyHomeRequest');
const User = require('../../models/User');
const jwt = require('jsonwebtoken');

var COMMISSION_PERCENT = 10;
var PENDING_HOURS = 6;

function phone10(v){ return String(v || '').replace(/\D/g,'').slice(-10); }
function escRegex(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function dayStart(d){ var x = new Date(d); x.setHours(0,0,0,0); return x; }
function dateKey(d){
  var x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth()+1).padStart(2,'0') +
    '-' + String(x.getDate()).padStart(2,'0');
}
function nightsBetween(a,b){ return Math.round((dayStart(b) - dayStart(a)) / 86400000); }
function nightKeys(a,b){
  var keys = [], d = dayStart(a), end = dayStart(b);
  while(d < end){ keys.push(dateKey(d)); d.setDate(d.getDate()+1); }
  return keys;
}
function fail(res, code, msg){ return res.status(code).json({ success:false, error:msg }); }

// ===== KHABAR BHEJNA =====
function fmtD(d){
  var x = new Date(d);
  return x.getDate() + '/' + (x.getMonth() + 1) + '/' + x.getFullYear();
}
async function notify(phone, title, message, actionUrl){
  try{
    var p = phone10(phone);
    if(p.length !== 10) return;
    var u = await User.findOne({ phone:p });
    if(!u) return;
    u.notifications.unshift({
      type:'system', title:title, message:message,
      actionUrl:actionUrl || '', icon:'🏠', read:false
    });
    if(u.notifications.length > 50) u.notifications = u.notifications.slice(0, 50);
    await u.save();
    if(global.io) global.io.to('user:' + u._id).emit('new-notification', { title:title, message:message });
  }catch(e){}
}

// ===== TAALA =====
async function userFromToken(req){
  var h = req.headers.authorization || '';
  var token = h.indexOf('Bearer ') === 0 ? h.slice(7) : '';
  if(!token) return null;
  try{
    var decoded = jwt.verify(token, process.env.JWT_SECRET || 'samanlive_secret_key_2026_change_this');
    return await User.findById(decoded.id || decoded.userId).select('phone role name');
  }catch(e){ return null; }
}
async function requireLogin(req, res, next){
  var path = req.path;
  var priv = path.indexOf('/host/') === 0 || path === '/my-bookings' ||
             path === '/my-requests' || path === '/request' ||
             (path === '/bookings' && req.method === 'POST') ||
             /^\/bookings\/[^/]+\/cancel$/.test(path);
  if(!priv) return next();
  if(path === '/host/upload-photo') return next();

  var u = await userFromToken(req);
  if(!u) return fail(res,401,'Pehle login karo, phir aage badho');
  var b = req.body || {};
  var claimed = phone10(req.query.phone || b.phone || b.guestPhone || b.ownerPhone);
  if(claimed && claimed !== phone10(u.phone))
    return fail(res,403,'Ye tumhara number nahi hai');
  req.mhUser = u;
  next();
}
async function requireAdmin(req, res, next){
  var u = await userFromToken(req);
  if(!u) return fail(res,401,'Pehle admin login karo');
  if(u.role !== 'admin') return fail(res,403,'Ye sirf admin ke liye hai');
  req.mhUser = u;
  next();
}
router.use(requireLogin);

// ===== LATKI BOOKING NIPTANA =====
async function sweepBookings(){
  try{
    var now = new Date();
    var purani = new Date(now.getTime() - PENDING_HOURS * 60 * 60 * 1000);

    var latki = await Booking.find({
      status:'pending',
      $or:[ { createdAt:{ $lt:purani } }, { checkIn:{ $lt:dayStart(now) } } ]
    }).limit(100);
    for(var i = 0; i < latki.length; i++){
      var bk = latki[i];
      bk.status = 'rejected';
      bk.decidedAt = now;
      await bk.save();
      notify(bk.guestPhone, '⌛ Booking ka jawab nahi aaya',
        bk.propertyTitle + ' • ' + bk.roomName + ', ' + fmtD(bk.checkIn) + ' se ' + fmtD(bk.checkOut) +
        ' tak. Malik ne time par jawab nahi diya, isliye booking radd ho gayi. Dusra room dekh lo.',
        '/myhome/my-bookings.html');
      notify(bk.ownerPhone, '⌛ Booking haath se nikal gayi',
        bk.guestName + ' ki ' + bk.roomName + ' wali booking par ' + PENDING_HOURS +
        ' ghante me jawab nahi diya, isliye wo radd ho gayi. Agli baar jaldi jawab dena.',
        '/myhome/dashboard.html');
    }

    var poori = await Booking.find({
      status:'confirmed', checkOut:{ $lte:dayStart(now) }
    }).limit(100);
    for(var j = 0; j < poori.length; j++){
      var b2 = poori[j];
      b2.status = 'completed';
      await b2.save();
      notify(b2.ownerPhone, '🎉 Booking poori ho gayi',
        b2.guestName + ' ' + b2.roomName + ' me ruk ke chala gaya. ' +
        'Is booking se tumhe ₹' + (b2.ownerAmount || 0) + ' milega, kamai me jud gaya hai.',
        '/myhome/earnings.html');
    }
  }catch(e){}
}
sweepBookings();
setInterval(sweepBookings, 60 * 60 * 1000);

async function hasClash(propertyId, roomId, checkIn, checkOut, ignoreId){
  var f = {
    propertyId: propertyId,
    status: { $in:['pending','confirmed'] },
    checkIn: { $lt: dayStart(checkOut) },
    checkOut: { $gt: dayStart(checkIn) }
  };
  if(roomId) f.$or = [{ roomId: String(roomId) }, { roomId: '' }, { roomId: { $exists:false } }];
  if(ignoreId) f._id = { $ne: ignoreId };
  return !!(await Booking.findOne(f).select('_id'));
}

async function ensureRooms(p){
  if(p.roomUnits && p.roomUnits.length) return p;
  p.roomUnits = [{
    name:'Room 1', floor:0,
    pricePerNight:p.pricePerNight, maxGuests:p.maxGuests || 2,
    beds:p.beds || 1, bathroom:'common', latrine:'common', kitchen:'none',
    amenities:p.amenities || [], images:p.images || [],
    description:p.description || '',
    mapX:5, mapY:5, mapW:90, mapH:55, isActive:true
  }];
  p.rooms = 1;
  await p.save();
  return p;
}
function syncHouse(p){
  var live = (p.roomUnits || []).filter(function(r){ return r.isActive !== false; });
  if(live.length){
    p.pricePerNight = Math.min.apply(null, live.map(function(r){ return r.pricePerNight; }));
    p.maxGuests = Math.max.apply(null, live.map(function(r){ return r.maxGuests || 1; }));
  }
  p.rooms = (p.roomUnits || []).length || 1;
}
function cleanRoom(b, old){
  var r = old || {};
  function pick(k, def){ return b[k] !== undefined ? b[k] : (r[k] !== undefined ? r[k] : def); }
  return {
    name: String(pick('name','Room')).trim() || 'Room',
    size: String(pick('size','')).trim(),
    floor: Math.max(0, Math.min(9, Number(pick('floor',0)) || 0)),
    pricePerNight: Number(pick('pricePerNight',0)),
    maxGuests: Math.max(1, Number(pick('maxGuests',2)) || 1),
    beds: Math.max(1, Number(pick('beds',1)) || 1),
    bedType: String(pick('bedType','')).trim(),
    bathroom: ['attached','common','none'].indexOf(pick('bathroom','common')) !== -1 ? pick('bathroom','common') : 'common',
    latrine: ['attached','common','with_bathroom','none'].indexOf(pick('latrine','common')) !== -1 ? pick('latrine','common') : 'common',
    kitchen: ['own','common','none'].indexOf(pick('kitchen','none')) !== -1 ? pick('kitchen','none') : 'none',
    amenities: Array.isArray(pick('amenities',[])) ? pick('amenities',[]).map(String).slice(0,20) : [],
    images: Array.isArray(pick('images',[]))
      ? pick('images',[]).map(String).filter(function(u){ return u.indexOf('http') === 0; }).slice(0,10) : [],
    description: String(pick('description','')).trim(),
    mapX: Math.max(0, Math.min(95, Number(pick('mapX',5)) || 0)),
    mapY: Math.max(0, Math.min(95, Number(pick('mapY',5)) || 0)),
    mapW: Math.max(15, Math.min(100, Number(pick('mapW',42)) || 42)),
    mapH: Math.max(15, Math.min(100, Number(pick('mapH',30)) || 30)),
    blockedDates: r.blockedDates || [],
    isActive: pick('isActive', true) !== false
  };
}
async function ownProperty(req, res, phone){
  var p = await Property.findById(req.params.id);
  if(!p){ fail(res,404,'Ghar nahi mila'); return null; }
  if(p.ownerPhone !== phone){ fail(res,403,'Ye tumhara ghar nahi hai'); return null; }
  return p;
}

/* ================= CUSTOMER ================= */

router.get('/properties', async function(req,res){
  try{
    await sweepBookings();
    var f = { status:'approved', isActive:true };
    if(req.query.city) f.city = new RegExp('^' + escRegex(String(req.query.city).trim()), 'i');
    if(req.query.type && req.query.type !== 'all') f.type = req.query.type;

    var list = await Property.find(f).sort({ rating:-1, createdAt:-1 }).limit(100).lean();

    list.forEach(function(p){
      var rooms = (p.roomUnits || []).filter(function(r){ return r.isActive !== false; });
      p.roomCount = rooms.length || 1;
      p.freeRooms = p.roomCount;
      if(rooms.length){
        p.pricePerNight = Math.min.apply(null, rooms.map(function(r){ return r.pricePerNight; }));
        if(!p.images || !p.images.length){
          for(var i=0;i<rooms.length;i++) if(rooms[i].images && rooms[i].images.length){ p.images = rooms[i].images; break; }
        }
      }
    });
    if(req.query.guests){
      var g = Number(req.query.guests) || 1;
      list = list.filter(function(p){
        var rooms = (p.roomUnits || []).filter(function(r){ return r.isActive !== false; });
        if(!rooms.length) return (p.maxGuests || 1) >= g;
        return rooms.some(function(r){ return (r.maxGuests || 1) >= g; });
      });
    }

    if(req.query.checkIn && req.query.checkOut){
      var keys = nightKeys(req.query.checkIn, req.query.checkOut);
      var busy = await Booking.find({
        propertyId: { $in: list.map(function(p){ return p._id; }) },
        status: { $in:['pending','confirmed'] },
        checkIn: { $lt: dayStart(req.query.checkOut) },
        checkOut: { $gt: dayStart(req.query.checkIn) }
      }).select('propertyId roomId').lean();

      list = list.filter(function(p){
        var rooms = (p.roomUnits || []).filter(function(r){ return r.isActive !== false; });
        var mine = busy.filter(function(b){ return String(b.propertyId) === String(p._id); });
        if(mine.some(function(b){ return !b.roomId; })) return false;
        if(!rooms.length){
          p.freeRooms = mine.length ? 0 : 1;
          return !mine.length && !keys.some(function(k){ return (p.blockedDates||[]).indexOf(k) !== -1; });
        }
        var busyRoom = {};
        mine.forEach(function(b){ busyRoom[String(b.roomId)] = true; });
        var free = rooms.filter(function(r){
          if(busyRoom[String(r._id)]) return false;
          return !keys.some(function(k){ return (r.blockedDates||[]).indexOf(k) !== -1; });
        });
        p.freeRooms = free.length;
        return free.length > 0;
      });
    }
    res.json({ success:true, properties:list });
  }catch(e){ fail(res,500,e.message); }
});

router.get('/properties/:id', async function(req,res){
  try{
    await sweepBookings();
    var p = await Property.findById(req.params.id);
    if(!p || p.status !== 'approved') return fail(res,404,'Ghar nahi mila');
    await ensureRooms(p);
    var out = p.toObject();

    var ci = req.query.checkIn, co = req.query.checkOut;
    if(ci && co && nightsBetween(ci,co) >= 1){
      var keys = nightKeys(ci, co);
      var busy = await Booking.find({
        propertyId:p._id, status:{ $in:['pending','confirmed'] },
        checkIn:{ $lt: dayStart(co) }, checkOut:{ $gt: dayStart(ci) }
      }).select('roomId').lean();
      var wholeHouse = busy.some(function(b){ return !b.roomId; });
      var busyRoom = {};
      busy.forEach(function(b){ if(b.roomId) busyRoom[String(b.roomId)] = true; });

      out.roomUnits = out.roomUnits.map(function(r){
        if(r.isActive === false) r.state = 'off';
        else if(wholeHouse || busyRoom[String(r._id)]) r.state = 'booked';
        else if(keys.some(function(k){ return (r.blockedDates||[]).indexOf(k) !== -1; })) r.state = 'blocked';
        else r.state = 'free';
        return r;
      });
    } else {
      out.roomUnits = out.roomUnits.map(function(r){
        r.state = r.isActive === false ? 'off' : 'free';
        return r;
      });
    }
    res.json({ success:true, property:out });
  }catch(e){ fail(res,500,e.message); }
});

router.post('/bookings', async function(req,res){
  try{
    await sweepBookings();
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
    if(!p || p.status !== 'approved' || !p.isActive) return fail(res,404,'Ye ghar abhi nahi mil raha');
    // TEST KE LIYE KHULA HAI: Apna room khud book kar sakte ho.
    //if(guestPhone === p.ownerPhone) return fail(res,400,'Apna hi room book nahi kar sakte bhai');
    await ensureRooms(p);

    var room = null;
    if(b.roomId){
      room = p.roomUnits.id(b.roomId);
      if(!room) return fail(res,404,'Ye room nahi mila');
      if(room.isActive === false) return fail(res,400,'Ye room band hai, dusra chuno');
    } else {
      for(var i=0;i<p.roomUnits.length;i++){
        var r = p.roomUnits[i];
        if(r.isActive === false) continue;
        if(await hasClash(p._id, r._id, checkIn, checkOut)) continue;
        room = r; break;
      }
      if(!room) return fail(res,400,'In date par saare room bhare hain, dusri date chuno');
    }

    if(Number(b.guests || 1) > room.maxGuests)
      return fail(res,400, room.name + ' me zyada se zyada ' + room.maxGuests + ' aadmi reh sakte hain');

    var keys = nightKeys(checkIn, checkOut);
    var blocked = (room.blockedDates || []).concat(p.blockedDates || []);
    if(keys.some(function(k){ return blocked.indexOf(k) !== -1; }))
      return fail(res,400,'In date par ye room band hai, dusra room ya dusri date chuno');
    if(await hasClash(p._id, room._id, checkIn, checkOut))
      return fail(res,400,'Ye room in date par pehle se bhara hai, nakse me hara wala chuno');

    var total = nights * room.pricePerNight;
    var commission = Math.round(total * COMMISSION_PERCENT / 100);
    var payMode = b.payMode === 'at_property' ? 'at_property' : 'advance';

    var booking = await Booking.create({
      propertyId:p._id, propertyTitle:p.title,
      roomId:String(room._id), roomName:room.name,
      propertyImage:(room.images && room.images[0]) || (p.images && p.images[0]) || '',
      city:p.city, area:p.area,
      ownerName:p.ownerName, ownerPhone:p.ownerPhone,
      guestName:guestName, guestPhone:guestPhone,
      guests:Number(b.guests || 1), note:String(b.note || '').trim(),
      checkIn:checkIn, checkOut:checkOut, nights:nights,
      pricePerNight:room.pricePerNight, totalAmount:total,
      commissionPercent:COMMISSION_PERCENT, commissionAmount:commission,
      ownerAmount:total - commission,
      payMode:payMode,
      advanceAmount: payMode === 'advance' ? Math.round(total * 0.2) : 0,
      status:'pending'
    });
    notify(p.ownerPhone, '⏳ Nayi booking aayi hai',
      guestName + ' ne ' + room.name + ' maanga hai, ' + fmtD(checkIn) + ' se ' + fmtD(checkOut) +
      ' tak. ' + PENDING_HOURS + ' ghante me haan-na karo, warna booking khud radd ho jayegi.',
      '/myhome/dashboard.html');
    res.json({ success:true, booking:booking });
  }catch(e){ fail(res,500,e.message); }
});

router.get('/my-bookings', async function(req,res){
  try{
    await sweepBookings();
    var phone = phone10(req.query.phone);
    if(phone.length !== 10) return fail(res,400,'Phone dalo');
    var list = await Booking.find({ guestPhone:phone }).sort({ checkIn:-1 }).limit(100).lean();
    res.json({ success:true, bookings:list });
  }catch(e){ fail(res,500,e.message); }
});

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
    notify(bk.ownerPhone, '❌ Booking radd ho gayi',
      bk.guestName + ' ne ' + bk.roomName + ' ki booking radd kar di, ' +
      fmtD(bk.checkIn) + ' se ' + fmtD(bk.checkOut) + ' tak. Room phir khul gaya hai.',
      '/myhome/dashboard.html');
    res.json({ success:true, booking:bk });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= APPLY ================= */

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
    if(!title) return fail(res,400,'Ghar ka naam likho');
    if(!city) return fail(res,400,'Sheher likho');
    if(!price) return fail(res,400,'Ek raat ka daam likho');

    // V6: Document sirf link hoga. Photo database me ghusane ki koshish ho toh mana kar do.
    var docs = Array.isArray(b.documents)
      ? b.documents.filter(function(d){
          return d && typeof d.url === 'string' && d.url.indexOf('https://') === 0;
        }).map(function(d){
          return { label:String(d.label || 'Document'), name:String(d.name || ''), url:String(d.url) };
        }) : [];
    if(docs.length < 3)
      return fail(res,400,'Teeno document chadha ke bhejo, photo seedha nahi chalegi');

    var old = await MyHomeRequest.findOne({ ownerPhone:ownerPhone, title:title, status:'pending' });
    if(old) return fail(res,400,'Is ghar ki request pehle se pending hai, status neeche dekho');

    var r = await MyHomeRequest.create({
      ownerName:ownerName, ownerPhone:ownerPhone, type:type, title:title,
      city:city, area:String(b.area || '').trim(), address:String(b.address || '').trim(),
      pricePerNight:price, maxGuests:Number(b.maxGuests || 2),
      message:String(b.message || '').trim(), documents:docs, status:'pending'
    });
    res.json({ success:true, request:r });
  }catch(e){ fail(res,500,e.message); }
});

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
  await sweepBookings();
  var properties = await Property.find({ ownerPhone:phone }).sort({ createdAt:-1 });
  for(var i=0;i<properties.length;i++) await ensureRooms(properties[i]);
  var bookings = await Booking.find({ ownerPhone:phone }).sort({ checkIn:-1 }).limit(200).lean();
  return { properties:properties.map(function(p){ return p.toObject(); }), bookings:bookings };
}
function monthEarning(bookings){
  var now = new Date();
  return bookings.filter(function(b){
    var d = new Date(b.checkIn);
    return (b.status === 'confirmed' || b.status === 'completed') &&
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce(function(sum,b){ return sum + (b.ownerAmount || 0); }, 0);
}

router.get('/host/dashboard', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    if(phone.length !== 10) return fail(res,400,'Phone dalo');
    var d = await hostData(phone);
    res.json({ success:true, properties:d.properties, bookings:d.bookings,
      monthEarning:monthEarning(d.bookings) });
  }catch(e){ fail(res,500,e.message); }
});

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

router.post('/host/bookings/:id/status', async function(req,res){
  try{
    var phone = phone10((req.body || {}).phone);
    var status = (req.body || {}).status;
    if(['confirmed','rejected'].indexOf(status) === -1) return fail(res,400,'Haan ya na bolo');
    var bk = await Booking.findById(req.params.id);
    if(!bk) return fail(res,404,'Booking nahi mili');
    if(bk.ownerPhone !== phone) return fail(res,403,'Ye tumhare ghar ki booking nahi hai');
    if(bk.status !== 'pending') return fail(res,400,'Iska jawab pehle de chuke ho');
    if(status === 'confirmed' && await hasClash(bk.propertyId, bk.roomId, bk.checkIn, bk.checkOut, bk._id))
      return fail(res,400,'In date par ye room dusre ko pakka ho chuka hai');
    bk.status = status;
    bk.decidedAt = new Date();
    await bk.save();
    notify(bk.guestPhone,
      status === 'confirmed' ? '✅ Booking pakki ho gayi' : '❌ Booking mana ho gayi',
      bk.propertyTitle + ' • ' + bk.roomName + ', ' + fmtD(bk.checkIn) + ' se ' + fmtD(bk.checkOut) + ' tak.' +
      (status === 'confirmed' ? ' Malik ne haan bol diya hai.' : ' Dusra room dekh lo.'),
      '/myhome/my-bookings.html');
    res.json({ success:true, booking:bk });
  }catch(e){ fail(res,500,e.message); }
});

router.post('/host/properties/:id/toggle', async function(req,res){
  try{
    var p = await ownProperty(req, res, phone10((req.body || {}).phone));
    if(!p) return;
    p.isActive = !!(req.body || {}).isActive;
    await p.save();
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

router.get('/host/properties/:id/calendar', async function(req,res){
  try{
    await sweepBookings();
    var phone = phone10(req.query.phone);
    var p = await Property.findById(req.params.id);
    if(!p) return fail(res,404,'Ghar nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara ghar nahi hai');
    await ensureRooms(p);
    var bookings = await Booking.find({
      propertyId:p._id, status:{ $in:['pending','confirmed'] }
    }).sort({ checkIn:1 }).lean();
    res.json({ success:true, bookings:bookings, blockedDates:p.blockedDates || [],
      rooms:p.roomUnits, mapBoxes:p.mapBoxes || [], floors:p.floors || 1, title:p.title });
  }catch(e){ fail(res,500,e.message); }
});

router.post('/host/properties/:id/block-date', async function(req,res){
  try{
    var b = req.body || {};
    var date = String(b.date || '').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(res,400,'Date theek nahi hai');
    var p = await ownProperty(req, res, phone10(b.phone));
    if(!p) return;
    await ensureRooms(p);

    var target = b.roomId ? p.roomUnits.id(b.roomId) : null;
    if(b.roomId && !target) return fail(res,404,'Ye room nahi mila');
    var list = target ? target.blockedDates : p.blockedDates;

    if(b.blocked){
      var clashF = {
        propertyId:p._id, status:{ $in:['pending','confirmed'] },
        checkIn:{ $lte: dayStart(date) }, checkOut:{ $gt: dayStart(date) }
      };
      if(target) clashF.$or = [{ roomId:String(target._id) }, { roomId:'' }];
      if(await Booking.findOne(clashF).select('_id'))
        return fail(res,400,'Is date par booking hai, band nahi hogi');
      if(list.indexOf(date) === -1) list.push(date);
    } else {
      var kept = list.filter(function(x){ return x !== date; });
      if(target) target.blockedDates = kept; else p.blockedDates = kept;
    }
    await p.save();
    res.json({ success:true, blockedDates: target ? target.blockedDates : p.blockedDates });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= ROOM JODNA, BADALNA, HATANA ================= */

router.post('/host/properties/:id/rooms', async function(req,res){
  try{
    var b = req.body || {};
    var p = await ownProperty(req, res, phone10(b.phone));
    if(!p) return;
    await ensureRooms(p);
    if(p.roomUnits.length >= 50) return fail(res,400,'50 room ho gaye, isse zyada nahi');

    var room = cleanRoom(b, null);
    if(!room.name) room.name = 'Room ' + (p.roomUnits.length + 1);
    if(!room.pricePerNight) room.pricePerNight = p.pricePerNight;
    var n = p.roomUnits.length;
    if(b.mapX === undefined) room.mapX = (n % 2) ? 53 : 5;
    if(b.mapY === undefined) room.mapY = 5 + Math.floor(n / 2) * 34;
    if(room.mapY > 65) room.mapY = 65;

    p.roomUnits.push(room);
    syncHouse(p);
    await p.save();
    res.json({ success:true, property:p, room:p.roomUnits[p.roomUnits.length - 1] });
  }catch(e){ fail(res,500,e.message); }
});

router.put('/host/properties/:id/rooms/:roomId', async function(req,res){
  try{
    var b = req.body || {};
    var p = await ownProperty(req, res, phone10(b.phone));
    if(!p) return;
    await ensureRooms(p);
    var room = p.roomUnits.id(req.params.roomId);
    if(!room) return fail(res,404,'Ye room nahi mila');

    var clean = cleanRoom(b, room.toObject());
    if(!clean.pricePerNight) return fail(res,400,'Daam theek likho');
    Object.keys(clean).forEach(function(k){ room[k] = clean[k]; });
    syncHouse(p);
    await p.save();
    res.json({ success:true, property:p, room:room });
  }catch(e){ fail(res,500,e.message); }
});

router.delete('/host/properties/:id/rooms/:roomId', async function(req,res){
  try{
    var phone = phone10(req.query.phone || (req.body || {}).phone);
    var p = await ownProperty(req, res, phone);
    if(!p) return;
    await ensureRooms(p);
    var room = p.roomUnits.id(req.params.roomId);
    if(!room) return fail(res,404,'Ye room nahi mila');
    if(p.roomUnits.length <= 1) return fail(res,400,'Ek room toh rehna chahiye, band kar do chaaho toh');

    var aage = await Booking.findOne({
      propertyId:p._id, roomId:String(room._id),
      status:{ $in:['pending','confirmed'] }, checkOut:{ $gt: dayStart(new Date()) }
    }).select('_id');
    if(aage) return fail(res,400,'Is room ki aage ki booking hai, pehle wo niptao');

    room.deleteOne();
    syncHouse(p);
    await p.save();
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

router.post('/host/properties/:id/rooms/:roomId/toggle', async function(req,res){
  try{
    var b = req.body || {};
    var p = await ownProperty(req, res, phone10(b.phone));
    if(!p) return;
    await ensureRooms(p);
    var room = p.roomUnits.id(req.params.roomId);
    if(!room) return fail(res,404,'Ye room nahi mila');
    room.isActive = !!b.isActive;
    syncHouse(p);
    await p.save();
    res.json({ success:true, property:p, room:room });
  }catch(e){ fail(res,500,e.message); }
});

router.put('/host/properties/:id/map', async function(req,res){
  try{
    var b = req.body || {};
    var p = await ownProperty(req, res, phone10(b.phone));
    if(!p) return;
    await ensureRooms(p);

    if(b.floors !== undefined) p.floors = Math.max(1, Math.min(10, Number(b.floors) || 1));

    if(Array.isArray(b.rooms)){
      b.rooms.forEach(function(x){
        var room = p.roomUnits.id(x._id);
        if(!room) return;
        if(x.mapX !== undefined) room.mapX = Math.max(0, Math.min(95, Number(x.mapX) || 0));
        if(x.mapY !== undefined) room.mapY = Math.max(0, Math.min(95, Number(x.mapY) || 0));
        if(x.mapW !== undefined) room.mapW = Math.max(15, Math.min(100, Number(x.mapW) || 42));
        if(x.mapH !== undefined) room.mapH = Math.max(15, Math.min(100, Number(x.mapH) || 30));
        if(x.floor !== undefined) room.floor = Math.max(0, Math.min(9, Number(x.floor) || 0));
      });
    }
    if(Array.isArray(b.mapBoxes)){
      p.mapBoxes = b.mapBoxes.slice(0,30).map(function(x){
        return {
          label:String(x.label || 'Jagah').trim().slice(0,30),
          icon:String(x.icon || '⬜').slice(0,4),
          floor:Math.max(0, Math.min(9, Number(x.floor) || 0)),
          mapX:Math.max(0, Math.min(95, Number(x.mapX) || 0)),
          mapY:Math.max(0, Math.min(95, Number(x.mapY) || 0)),
          mapW:Math.max(12, Math.min(100, Number(x.mapW) || 42)),
          mapH:Math.max(12, Math.min(100, Number(x.mapH) || 22))
        };
      });
    }
    await p.save();
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= ADMIN ================= */

router.get('/admin/requests', requireAdmin, async function(req,res){
  try{
    await sweepBookings();
    var f = {};
    if(req.query.status) f.status = req.query.status;
    var list = await MyHomeRequest.find(f).sort({ createdAt:-1 }).limit(200).lean();
    var props = await Property.find({}).sort({ createdAt:-1 }).limit(200).lean();
    var bookings = await Booking.find({}).sort({ createdAt:-1 }).limit(100).lean();
    res.json({ success:true, requests:list, properties:props, bookings:bookings });
  }catch(e){ fail(res,500,e.message); }
});

router.put('/admin/requests/:id/approve', requireAdmin, async function(req,res){
  try{
    var r = await MyHomeRequest.findById(req.params.id);
    if(!r) return fail(res,404,'Request nahi mili');
    if(r.status === 'approved' && r.propertyId)
      return res.json({ success:true, request:r, propertyId:r.propertyId });

    var roomPhoto = '';
    (r.documents || []).forEach(function(d){
      if(/photo/i.test(d.label || '') && d.url && d.url.indexOf('https://') === 0) roomPhoto = d.url;
    });

    var p = await Property.create({
      ownerName:r.ownerName, ownerPhone:r.ownerPhone,
      type:r.type, title:r.title, description:r.message,
      city:r.city, area:r.area, address:r.address,
      images: roomPhoto ? [roomPhoto] : [],
      pricePerNight:r.pricePerNight, maxGuests:r.maxGuests, rooms:1,
      roomUnits:[{
        name:'Room 1', floor:0, pricePerNight:r.pricePerNight,
        maxGuests:r.maxGuests || 2, beds:1,
        bathroom:'common', latrine:'common', kitchen:'none',
        images: roomPhoto ? [roomPhoto] : [],
        mapX:5, mapY:5, mapW:90, mapH:55, isActive:true
      }],
      floors:1,
      ownerVerified:true, status:'approved', isActive:true,
      approvedAt:new Date()
    });
    r.status = 'approved';
    r.propertyId = p._id;
    r.decidedAt = new Date();
    r.adminNote = String((req.body || {}).adminNote || '').trim();
    await r.save();
    notify(r.ownerPhone, '🎉 Tumhara ghar approve ho gaya',
      r.title + ' ab logo ko dikhne lagega. Dashboard me jaake room ki photo aur daam theek kar lo.',
      '/myhome/dashboard.html');
    res.json({ success:true, request:r, property:p });
  }catch(e){ fail(res,500,e.message); }
});

router.put('/admin/requests/:id/reject', requireAdmin, async function(req,res){
  try{
    var r = await MyHomeRequest.findById(req.params.id);
    if(!r) return fail(res,404,'Request nahi mili');
    r.status = 'rejected';
    r.decidedAt = new Date();
    r.adminNote = String((req.body || {}).adminNote || '').trim();
    await r.save();
    notify(r.ownerPhone, '❌ Ghar ki request mana ho gayi',
      r.title + (r.adminNote ? ' • Wajah: ' + r.adminNote : '') + ' Theek karke phir request bhejo.',
      '/myhome/dashboard.html');
    res.json({ success:true, request:r });
  }catch(e){ fail(res,500,e.message); }
});

/* ================= PHOTO AUR GHAR BADALNA ================= */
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

router.post('/host/upload-photo', mhUpload.single('photo'), async function(req,res){
  try{
    var u = await userFromToken(req);
    if(!u) return fail(res,401,'Pehle login karo, phir photo chadhao');
    if(phone10((req.body || {}).phone) !== phone10(u.phone))
      return fail(res,403,'Ye tumhara number nahi hai');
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

router.get('/host/properties/:id', async function(req,res){
  try{
    var phone = phone10(req.query.phone);
    var p = await Property.findById(req.params.id);
    if(!p) return fail(res,404,'Ghar nahi mila');
    if(p.ownerPhone !== phone) return fail(res,403,'Ye tumhara ghar nahi hai');
    await ensureRooms(p);
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

router.put('/host/properties/:id', async function(req,res){
  try{
    var b = req.body || {};
    var p = await ownProperty(req, res, phone10(b.phone));
    if(!p) return;
    await ensureRooms(p);

    if(b.title !== undefined){
      if(!String(b.title).trim()) return fail(res,400,'Ghar ka naam khaali nahi hoga');
      p.title = String(b.title).trim();
    }
    if(b.description !== undefined) p.description = String(b.description).trim();
    if(b.city !== undefined && String(b.city).trim()) p.city = String(b.city).trim();
    if(b.area !== undefined) p.area = String(b.area).trim();
    if(b.address !== undefined) p.address = String(b.address).trim();
    if(b.checkInTime !== undefined) p.checkInTime = String(b.checkInTime).trim();
    if(b.checkOutTime !== undefined) p.checkOutTime = String(b.checkOutTime).trim();
    if(b.floors !== undefined) p.floors = Math.max(1, Math.min(10, Number(b.floors) || 1));
    if(b.ownerLivesHere !== undefined) p.ownerLivesHere = !!b.ownerLivesHere;
    if(b.waterTiming !== undefined) p.waterTiming = String(b.waterTiming).trim();
    if(b.powerBackup !== undefined) p.powerBackup = !!b.powerBackup;
    if(b.parking !== undefined) p.parking = !!b.parking;
    if(b.gateCloseTime !== undefined) p.gateCloseTime = String(b.gateCloseTime).trim();
    if(Array.isArray(b.amenities)) p.amenities = b.amenities.map(String).slice(0,20);
    if(Array.isArray(b.images)){
      p.images = b.images.map(String).filter(function(u){
        return u.indexOf('http') === 0;
      }).slice(0,10);
    }
    if(b.pricePerNight !== undefined && p.roomUnits.length === 1){
      var price = Number(b.pricePerNight);
      if(price > 0) p.roomUnits[0].pricePerNight = price;
    }
    if(b.maxGuests !== undefined && p.roomUnits.length === 1)
      p.roomUnits[0].maxGuests = Math.max(1, Number(b.maxGuests) || 1);
    syncHouse(p);
    await p.save();
    res.json({ success:true, property:p });
  }catch(e){ fail(res,500,e.message); }
});

module.exports = router;