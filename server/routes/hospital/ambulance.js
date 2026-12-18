// LOCATION: server/routes/hospital/ambulance.js - SEHATLIVE - V3
// RULE: Auth 1 hi hai - Main wala Token. Ambulance me alag Token kabhi nahi banega.
// RULE: Ambulance Book nahi hoti, Ambulance Bulayi jati hai - Isliye yahan Order nahi, Trip hai.
// RULE V3: Ek Malik ki kai Ambulance - Har API pehle jaanchegi gaadi usi ki hai ya nahi
// RULE V3: Ek Ambulance kai Hospital / Clinic / Doctor se jud sakti hai
// RULE V3: Bulane wala Customer / Hospital / Clinic / Doctor - Chaaron bula sakte hain
// RULE V3: Fare server ginega - Browser ke bheje paise par bharosa nahi
// MOUNT: server.js - app.use('/api/hospital/ambulance', require('./routes/hospital/ambulance'));

const express = require('express');
const Ambulance = require('../../models/hospital/Ambulance');
const AmbulanceTrip = require('../../models/hospital/AmbulanceTrip');
const AmbulancePartner = require('../../models/hospital/AmbulancePartner');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function timeStr(){ var d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function cleanType(v){ var list=['Normal','ICU','Oxygen','Cardiac','Dead Body']; return list.includes(v) ? v : 'Normal'; }
function isMediaUrl(v){ var s=String(v||'').trim(); return s.startsWith('http') || s.startsWith('/'); }
function cleanList(v, max){
  if(!Array.isArray(v)) return [];
  return v.map(function(x){ return String(x||'').trim(); }).filter(function(x){ return x; }).slice(0, max || 20);
}
function cleanPhotos(v){
  if(!Array.isArray(v)) return [];
  return v.filter(function(x){ return isMediaUrl(x); }).slice(0, 10);
}
function cleanDocs(v){
  if(!Array.isArray(v)) return [];
  return v.filter(function(d){ return d && isMediaUrl(d.url); }).slice(0, 10).map(function(d){
    return { label: String(d.label||'').trim(), name: String(d.name||'').trim(), url: String(d.url).trim() };
  });
}
// Jud gayi matlab approved ya accepted - dono ka matlab ek hi hai
var JOINED = ['approved','accepted'];
var LIVE_TRIP = ['accepted','driver-on-way','patient-picked','reached','on-trip'];

// ===== PEHCHAN - Login wala kaun hai =====
function myPhone(req){ return normPhone(req.user && req.user.phone); }
function isMine(req, amb){
  var p = myPhone(req);
  if(!p || !amb) return false;
  return normPhone(amb.ownerPhone) === p || normPhone(amb.driverPhone) === p;
}
// Gaadi laao aur jaancho ki usi ki hai - Dusre ki gaadi haath nahi lagegi
async function loadMyAmbulance(req, res, next){
  try{
    var id = (req.query && (req.query.ambulanceId || req.query.id)) || (req.body && (req.body.ambulanceId || req.body.id)) || '';
    if(!id) return res.status(400).json({ success:false, error:'Ambulance chuno' });
    var amb = await Ambulance.findById(id).catch(() => null);
    if(!amb) return res.status(404).json({ success:false, error:'Ambulance nahi mili' });
    if(!isMine(req, amb)) return res.status(403).json({ success:false, error:'Ye Ambulance tumhari nahi hai' });
    req.ambulance = amb;
    next();
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
}
// Partner laao - Hospital / Clinic Hospital wali File me hai, Doctor alag
async function findPartner(partnerType, partnerId){
  if(!partnerId) return null;
  if(partnerType === 'doctor'){
    var d = await Doctor.findById(partnerId).lean().catch(() => null);
    if(!d) return null;
    return { id:String(d._id), type:'doctor', name:'Dr. ' + (d.name||''), phone:normPhone(d.phone),
             city:d.city||'', area:d.area||'', specialization:d.specialization||'', photo:d.photo||'',
             status:d.status||'', raw:d };
  }
  var h = await Hospital.findById(partnerId).lean().catch(() => null);
  if(!h) return null;
  var kind = h.kind === 'clinic' ? 'clinic' : 'hospital';
  return { id:String(h._id), type:kind, name:h.name||'', phone:normPhone(h.ownerPhone || h.phone),
           city:h.city||'', area:h.area||'', specialization:'', photo:h.logo || h.photo || '',
           status:h.status||'', raw:h };
}
// Login wala khud ye Partner hai ya nahi
async function iAmPartner(req, partnerType, partnerId){
  var p = await findPartner(partnerType, partnerId);
  if(!p) return null;
  var me = myPhone(req);
  if(!me) return null;
  var phones = [p.phone];
  if(p.raw){ phones.push(normPhone(p.raw.ownerPhone)); phones.push(normPhone(p.raw.phone)); }
  return phones.indexOf(me) >= 0 ? p : null;
}
// Ek Ambulance kin-kin se judi hai
async function partnersOf(ambulanceId){
  return AmbulancePartner.find({ ambulanceId:String(ambulanceId), status:{ $in:JOINED } })
    .sort({ createdAt:-1 }).lean().catch(() => []);
}

// ===== 1 - GET /list?city=&type=&q=&partnerType=&partnerId= - PUBLIC - Customer list dekhega =====
router.get('/list', async (req, res) => {
  try{
    const { city, type, q, partnerType, partnerId } = req.query;
    const filter = { status:'approved' };
    if(city) filter.city = new RegExp(city, 'i');
    if(type) filter.type = cleanType(type);
    if(q) filter.$or = [
      { vehicleNo:new RegExp(q,'i') }, { driverName:new RegExp(q,'i') },
      { serviceName:new RegExp(q,'i') }, { area:new RegExp(q,'i') }
    ];
    if(partnerType && partnerId){
      var joined = await AmbulancePartner.find({
        partnerType:partnerType, partnerId:String(partnerId), status:{ $in:JOINED }
      }).select('ambulanceId').lean();
      filter._id = { $in: joined.map(function(j){ return j.ambulanceId; }) };
    }
    const list = await Ambulance.find(filter)
      .sort({ dutyStatus:1, rating:-1, createdAt:-1 }).limit(50).lean();
    res.json({ success:true, ambulances:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 2 - GET /detail?id= - PUBLIC - Ek Ambulance ki poori profile + kisse judi hai =====
router.get('/detail', async (req, res) => {
  try{
    if(!req.query.id) return res.status(400).json({ success:false, error:'Ambulance ID dalo' });
    const a = await Ambulance.findById(req.query.id).lean().catch(() => null);
    if(!a || a.status !== 'approved') return res.status(404).json({ success:false, error:'Ambulance nahi mili' });
    const partners = await partnersOf(a._id);
    const reviews = await AmbulanceTrip.find({ ambulanceId:String(a._id), rating:{ $gt:0 } })
      .select('patientName rating review date').sort({ reviewedAt:-1 }).limit(20).lean().catch(() => []);
    res.json({ success:true, ambulance:a, partners:partners, reviews:reviews });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 3 - GET /my - PROTECTED - Meri sab Ambulance - Ek malik, kai gaadi =====
router.get('/my', authenticateToken, async (req, res) => {
  try{
    var p = myPhone(req);
    if(!p) return res.status(403).json({ success:false, error:'Login karo pehle' });
    const list = await Ambulance.find({ $or:[{ ownerPhone:p }, { driverPhone:p }] })
      .sort({ createdAt:-1 }).lean();
    res.json({ success:true, ambulances:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 4 - POST /request - PROTECTED - Koi bhi Ambulance ke liye apply karega =====
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const b = req.body || {};
    const vehicleNo = String(b.vehicleNo || '').toUpperCase().trim();
    const driverPhone = normPhone(b.driverPhone || myPhone(req));
    if(!vehicleNo) return res.status(400).json({ success:false, error:'Gaadi Number dalo' });
    if(driverPhone.length !== 10) return res.status(400).json({ success:false, error:'Driver ka 10 digit Phone dalo' });
    const already = await Ambulance.findOne({ vehicleNo:vehicleNo, status:{ $nin:['rejected','blocked'] } }).lean();
    if(already) return res.status(400).json({ success:false, error:'Ye Gaadi Number pehle se joda hua hai' });
    const a = await Ambulance.create({
      ownerUserId: String((req.user && (req.user._id || req.user.id)) || ''),
      ownerName: String(b.ownerName || (req.user && req.user.name) || '').trim(),
      ownerPhone: myPhone(req) || driverPhone,
      serviceName: String(b.serviceName || '').trim(),
      vehicleNo: vehicleNo,
      vehicleModel: String(b.vehicleModel || '').trim(),
      type: cleanType(b.type),
      about: String(b.about || '').trim(),
      facilities: cleanList(b.facilities, 15),
      hasParamedic: b.hasParamedic === true,
      driverName: String(b.driverName || (req.user && req.user.name) || '').trim(),
      driverPhone: driverPhone,
      driverPhoto: isMediaUrl(b.driverPhoto) ? String(b.driverPhoto).trim() : '',
      driverExperienceYears: Number(b.driverExperienceYears) || 0,
      photo: isMediaUrl(b.photo) ? String(b.photo).trim() : '',
      coverPhoto: isMediaUrl(b.coverPhoto) ? String(b.coverPhoto).trim() : '',
      gallery: cleanPhotos(b.gallery),
      city: String(b.city || '').trim(),
      area: String(b.area || '').trim(),
      address: String(b.address || '').trim(),
      state: String(b.state || '').trim(),
      pincode: String(b.pincode || '').trim(),
      serviceAreas: cleanList(b.serviceAreas, 20),
      serviceRadiusKm: Number(b.serviceRadiusKm) || 0,
      basePrice: Number(b.basePrice) || 0,
      baseKm: Number(b.baseKm) || 5,
      pricePerKm: Number(b.pricePerKm) || 0,
      oxygenCharge: Number(b.oxygenCharge) || 0,
      waitingChargePerHour: Number(b.waitingChargePerHour) || 0,
      nightCharge: Number(b.nightCharge) || 0,
      documents: cleanDocs(b.documents),
      dutyStatus: 'offline',
      isAvailable: false,
      status: 'pending'
    });
    res.json({ success:true, ambulance:a, message:'Ambulance ki Request Admin ke paas chali gayi - Approve hote hi Customer ko dikhegi' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 5 - POST /update - PROTECTED - Dashboard se apni gaadi ki sab jaankari badlega =====
router.post('/update', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const b = req.body || {};
    const upd = {};
    ['serviceName','ownerName','vehicleModel','about','driverName','city','area','address','state','pincode']
      .forEach(function(k){ if(b[k] !== undefined) upd[k] = String(b[k] || '').trim(); });
    if(b.type !== undefined) upd.type = cleanType(b.type);
    if(b.driverPhone !== undefined){
      var dp = normPhone(b.driverPhone);
      if(dp.length !== 10) return res.status(400).json({ success:false, error:'Driver ka 10 digit Phone dalo' });
      upd.driverPhone = dp;
    }
    if(b.driverExperienceYears !== undefined) upd.driverExperienceYears = Number(b.driverExperienceYears) || 0;
    if(b.hasParamedic !== undefined) upd.hasParamedic = b.hasParamedic === true;
    if(b.facilities !== undefined) upd.facilities = cleanList(b.facilities, 15);
    if(b.serviceAreas !== undefined) upd.serviceAreas = cleanList(b.serviceAreas, 20);
    if(b.serviceRadiusKm !== undefined) upd.serviceRadiusKm = Number(b.serviceRadiusKm) || 0;
    if(b.gallery !== undefined) upd.gallery = cleanPhotos(b.gallery);
    if(b.documents !== undefined) upd.documents = cleanDocs(b.documents);
    ['photo','coverPhoto','driverPhoto'].forEach(function(k){
      if(b[k] !== undefined && isMediaUrl(b[k])) upd[k] = String(b[k]).trim();
    });
    ['basePrice','baseKm','pricePerKm','oxygenCharge','waitingChargePerHour','nightCharge']
      .forEach(function(k){ if(b[k] !== undefined) upd[k] = Math.max(0, Number(b[k]) || 0); });
    if(b.lat !== undefined || b.lng !== undefined){
      upd.location = { type:'Point', coordinates:[Number(b.lng) || 0, Number(b.lat) || 0] };
      upd.lastLocationAt = new Date();
    }
    const a = await Ambulance.findByIdAndUpdate(req.ambulance._id, upd, { new:true });
    res.json({ success:true, ambulance:a, message:'Ambulance ki jaankari Save ho gayi - Customer ko yahi dikhega' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 6 - POST /available - PROTECTED - Available / Offline - Trip pe hai toh Offline nahi hoga =====
router.post('/available', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const want = req.body.dutyStatus
      ? String(req.body.dutyStatus)
      : (req.body.isAvailable ? 'available' : 'offline');
    if(!['available','offline'].includes(want))
      return res.status(400).json({ success:false, error:'Available ya Offline chuno' });
    if(req.ambulance.status !== 'approved')
      return res.status(400).json({ success:false, error:'Admin ka Approve baaki hai - Abhi Available nahi ho sakte' });
    const live = await AmbulanceTrip.findOne({
      ambulanceId:String(req.ambulance._id), status:{ $in:LIVE_TRIP }
    }).lean();
    if(live && want === 'offline')
      return res.status(400).json({ success:false, error:'Trip chal rahi hai - Pehle Trip Complete karo' });
    const a = await Ambulance.findByIdAndUpdate(req.ambulance._id, {
      dutyStatus: live ? 'busy' : want,
      isAvailable: !live && want === 'available'
    }, { new:true });
    res.json({ success:true, ambulance:a,
      message: want === 'available' ? 'Available ho gaye - Emergency Call aayegi' : 'Offline ho gaye - Call nahi aayegi' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 7 - POST /rate - PROTECTED - Purana Rate Card wala rasta, ab surakshit =====
router.post('/rate', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const b = req.body || {};
    const upd = {};
    ['basePrice','baseKm','pricePerKm','oxygenCharge','waitingChargePerHour','nightCharge']
      .forEach(function(k){ if(b[k] !== undefined) upd[k] = Math.max(0, Number(b[k]) || 0); });
    if(b.type) upd.type = cleanType(b.type);
    const a = await Ambulance.findByIdAndUpdate(req.ambulance._id, upd, { new:true });
    res.json({ success:true, ambulance:a, message:'Rate Card Save ho gaya' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});
// ===== JUDNA - Hospital / Clinic / Doctor ke saath =====

// ===== 8 - GET /partners/search?q=&city=&type=&ambulanceId= - PROTECTED - Kisse judun, dhoondho =====
// type: hospital / clinic / doctor / khali matlab teeno
router.get('/partners/search', authenticateToken, async (req, res) => {
  try{
    const { q, city, type, ambulanceId } = req.query;
    var out = [];
    if(!type || type === 'hospital' || type === 'clinic'){
      const f = { status:'approved' };
      if(type) f.kind = type;
      if(city) f.city = new RegExp(city, 'i');
      if(q) f.name = new RegExp(q, 'i');
      const hs = await Hospital.find(f).limit(30).lean();
      hs.forEach(function(h){
        out.push({ partnerType: h.kind === 'clinic' ? 'clinic' : 'hospital',
          partnerId:String(h._id), partnerName:h.name || '', partnerCity:h.city || '',
          partnerArea:h.area || '', photo:h.logo || h.photo || '', specialization:'' });
      });
    }
    if(!type || type === 'doctor'){
      const f = { status:'approved' };
      if(city) f.city = new RegExp(city, 'i');
      if(q) f.name = new RegExp(q, 'i');
      const ds = await Doctor.find(f).limit(30).lean();
      ds.forEach(function(d){
        out.push({ partnerType:'doctor', partnerId:String(d._id),
          partnerName:'Dr. ' + (d.name || ''), partnerCity:d.city || '',
          partnerArea:d.area || '', photo:d.photo || '', specialization:d.specialization || '' });
      });
    }
    // Pehle se juda hai ya request gayi hai, ye bhi saath bata do
    if(ambulanceId){
      const mine = await Ambulance.findById(ambulanceId).lean().catch(() => null);
      if(mine && isMine(req, mine)){
        const rels = await AmbulancePartner.find({
          ambulanceId:String(ambulanceId), status:{ $in:['pending'].concat(JOINED) }
        }).lean();
        out.forEach(function(o){
          var r = rels.find(function(x){
            return x.partnerType === o.partnerType && x.partnerId === o.partnerId;
          });
          o.relation = r ? (r.status === 'pending' ? 'pending' : 'joined') : '';
        });
      }
    }
    res.json({ success:true, partners:out });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// Judai pehle se hai ya request gayi hai, ye jaancho
async function existingRelation(ambulanceId, partnerType, partnerId){
  return AmbulancePartner.findOne({
    ambulanceId:String(ambulanceId), partnerType:partnerType, partnerId:String(partnerId),
    status:{ $in:['pending'].concat(JOINED) }
  }).lean();
}
function relationError(rel){
  if(!rel) return '';
  return rel.status === 'pending'
    ? 'Request pehle se gayi hui hai - Jawaab ka intezaar karo'
    : 'Is jagah se pehle se jude hue ho';
}

// ===== 9 - POST /partner/join - PROTECTED - Ambulance wala judne ki request bhejega =====
router.post('/partner/join', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const { partnerType, partnerId, message } = req.body || {};
    if(!['hospital','clinic','doctor'].includes(partnerType))
      return res.status(400).json({ success:false, error:'Hospital, Clinic ya Doctor chuno' });
    if(req.ambulance.status !== 'approved')
      return res.status(400).json({ success:false, error:'Admin ka Approve baaki hai - Approve ke baad jud sakte ho' });
    const p = await findPartner(partnerType, partnerId);
    if(!p) return res.status(404).json({ success:false, error:'Ye jagah nahi mili' });
    if(p.status !== 'approved')
      return res.status(400).json({ success:false, error:'Ye jagah abhi Approve nahi hai' });
    const err = relationError(await existingRelation(req.ambulance._id, p.type, p.id));
    if(err) return res.status(400).json({ success:false, error:err });
    const rel = await AmbulancePartner.create({
      ambulanceId:String(req.ambulance._id), vehicleNo:req.ambulance.vehicleNo,
      ambulanceType:req.ambulance.type, driverName:req.ambulance.driverName,
      driverPhone:req.ambulance.driverPhone, ownerPhone:req.ambulance.ownerPhone,
      partnerType:p.type, partnerId:p.id, partnerName:p.name, partnerPhone:p.phone,
      partnerCity:p.city, partnerArea:p.area, specialization:p.specialization,
      type:'join-request', status:'pending',
      message:String(message || '').trim(), date:todayStr()
    });
    res.json({ success:true, relation:rel,
      message:'Judne ki Request ' + p.name + ' ko chali gayi - Wo Approve karega tab judoge' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 10 - POST /partner/invite - PROTECTED - Hospital / Clinic / Doctor Ambulance ko bulayega =====
router.post('/partner/invite', authenticateToken, async (req, res) => {
  try{
    const { partnerType, partnerId, ambulanceId, message } = req.body || {};
    if(!['hospital','clinic','doctor'].includes(partnerType))
      return res.status(400).json({ success:false, error:'Hospital, Clinic ya Doctor chuno' });
    const p = await iAmPartner(req, partnerType, partnerId);
    if(!p) return res.status(403).json({ success:false, error:'Ye jagah tumhari nahi hai' });
    const amb = await Ambulance.findById(ambulanceId).lean().catch(() => null);
    if(!amb || amb.status !== 'approved')
      return res.status(404).json({ success:false, error:'Ambulance nahi mili ya Approve nahi hai' });
    const err = relationError(await existingRelation(amb._id, p.type, p.id));
    if(err) return res.status(400).json({ success:false, error:err });
    const rel = await AmbulancePartner.create({
      ambulanceId:String(amb._id), vehicleNo:amb.vehicleNo, ambulanceType:amb.type,
      driverName:amb.driverName, driverPhone:amb.driverPhone, ownerPhone:amb.ownerPhone,
      partnerType:p.type, partnerId:p.id, partnerName:p.name, partnerPhone:p.phone,
      partnerCity:p.city, partnerArea:p.area, specialization:p.specialization,
      type:'invitation', status:'pending',
      message:String(message || '').trim(), date:todayStr()
    });
    res.json({ success:true, relation:rel,
      message:'Invitation Ambulance wale ko chala gaya - Wo Accept karega tab judegi' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 11 - GET /partner/my?ambulanceId= - PROTECTED - Meri gaadi kisse judi, kahan request gayi =====
router.get('/partner/my', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const list = await AmbulancePartner.find({ ambulanceId:String(req.ambulance._id) })
      .sort({ createdAt:-1 }).limit(100).lean();
    res.json({ success:true, relations:list,
      joined:list.filter(function(r){ return JOINED.includes(r.status); }),
      pending:list.filter(function(r){ return r.status === 'pending'; }) });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 12 - GET /partner/for-me?partnerType=&partnerId= - PROTECTED - Hospital/Doctor apni request dekhega =====
router.get('/partner/for-me', authenticateToken, async (req, res) => {
  try{
    const { partnerType, partnerId } = req.query;
    const p = await iAmPartner(req, partnerType, partnerId);
    if(!p) return res.status(403).json({ success:false, error:'Ye jagah tumhari nahi hai' });
    const list = await AmbulancePartner.find({ partnerType:p.type, partnerId:p.id })
      .sort({ createdAt:-1 }).limit(100).lean();
    res.json({ success:true, relations:list,
      joined:list.filter(function(r){ return JOINED.includes(r.status); }),
      pending:list.filter(function(r){ return r.status === 'pending'; }) });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 13 - POST /partner/action - PROTECTED - Approve / Accept / Reject =====
// Join Request ka faisla Partner karega - Invitation ka faisla Ambulance wala karega
router.post('/partner/action', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body || {};
    if(!['approved','accepted','rejected'].includes(status))
      return res.status(400).json({ success:false, error:'Galat faisla' });
    const rel = await AmbulancePartner.findById(id).catch(() => null);
    if(!rel) return res.status(404).json({ success:false, error:'Request nahi mili' });
    if(rel.status !== 'pending')
      return res.status(400).json({ success:false, error:'Is par faisla ho chuka hai' });

    if(rel.type === 'join-request'){
      const p = await iAmPartner(req, rel.partnerType, rel.partnerId);
      if(!p) return res.status(403).json({ success:false, error:'Ye faisla tumhara nahi hai' });
      rel.status = status === 'rejected' ? 'rejected' : 'approved';
    } else {
      const amb = await Ambulance.findById(rel.ambulanceId).lean().catch(() => null);
      if(!amb || !isMine(req, amb))
        return res.status(403).json({ success:false, error:'Ye faisla tumhara nahi hai' });
      rel.status = status === 'rejected' ? 'rejected' : 'accepted';
    }
    rel.decidedAt = new Date();
    await rel.save();
    res.json({ success:true, relation:rel,
      message: rel.status === 'rejected' ? 'Request mana kar di' : 'Jud gaye - Ab Customer ko ye judai dikhegi' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 14 - POST /partner/remove - PROTECTED - Judai khatm - Dono me se koi bhi alag ho sakta hai =====
router.post('/partner/remove', authenticateToken, async (req, res) => {
  try{
    const rel = await AmbulancePartner.findById((req.body || {}).id).catch(() => null);
    if(!rel) return res.status(404).json({ success:false, error:'Judai nahi mili' });
    const amb = await Ambulance.findById(rel.ambulanceId).lean().catch(() => null);
    const mine = amb && isMine(req, amb);
    const partner = mine ? null : await iAmPartner(req, rel.partnerType, rel.partnerId);
    if(!mine && !partner)
      return res.status(403).json({ success:false, error:'Ye judai tumhari nahi hai' });
    rel.status = 'removed';
    rel.decidedAt = new Date();
    await rel.save();
    res.json({ success:true, relation:rel, message:'Judai khatm ho gayi' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});
// ===== TRIP - Bulana, Accept karna, Pahunchana =====

// Do jagah ke beech ki doori - Customer ke bataye KM par pura bharosa nahi
function distanceBetween(lat1, lng1, lat2, lng2){
  if(!lat1 || !lng1 || !lat2 || !lng2) return 0;
  var R = 6371, toRad = function(x){ return x * Math.PI / 180; };
  var dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  var a = Math.sin(dLat/2) * Math.sin(dLat/2) +
          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
          Math.sin(dLng/2) * Math.sin(dLng/2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)) * 10) / 10;
}
// Fare server ginega - Base me kuch KM shaamil, uske upar per KM
function calcFare(amb, km){
  var base = Number(amb.basePrice) || 0;
  var baseKm = Number(amb.baseKm) || 5;
  var extraKm = Math.max(0, km - baseKm);
  var kmFare = Math.round(extraKm * (Number(amb.pricePerKm) || 0));
  var extra = 0;
  if(amb.type === 'Oxygen' || amb.type === 'ICU') extra += Number(amb.oxygenCharge) || 0;
  var hour = new Date().getHours();
  if(hour >= 22 || hour < 6) extra += Number(amb.nightCharge) || 0;
  return { baseFare:base, kmFare:kmFare, extraFare:extra, fare:base + kmFare + extra };
}

// ===== 15 - POST /book - PROTECTED - Customer / Hospital / Clinic / Doctor bulayega =====
router.post('/book', authenticateToken, async (req, res) => {
  try{
    const b = req.body || {};
    if(!b.ambulanceId || !b.patientName || !b.patientPhone || !b.from || !b.to)
      return res.status(400).json({ success:false, error:'Ambulance + Patient + Kahan se Kahan dalo' });
    if(normPhone(b.patientPhone).length !== 10)
      return res.status(400).json({ success:false, error:'Patient ka 10 digit Phone dalo' });

    const amb = await Ambulance.findById(b.ambulanceId).lean().catch(() => null);
    if(!amb || amb.status !== 'approved')
      return res.status(404).json({ success:false, error:'Ambulance nahi mili ya Approve nahi hai' });
    if(amb.dutyStatus !== 'available' || !amb.isAvailable)
      return res.status(400).json({ success:false, error:'Ye Ambulance abhi Busy ya Offline hai - Dusri chuno' });

    // Bulaya kisne - Customer hai toh seedha, Hospital/Doctor hai toh pehchan + judai dono chahiye
    var sourceType = ['hospital','clinic','doctor'].includes(b.sourceType) ? b.sourceType : 'customer';
    var sourceId = '', sourceName = '', partnerRelId = '';
    if(sourceType !== 'customer'){
      const p = await iAmPartner(req, sourceType, b.sourceId);
      if(!p) return res.status(403).json({ success:false, error:'Ye jagah tumhari nahi hai' });
      const rel = await AmbulancePartner.findOne({
        ambulanceId:String(amb._id), partnerType:p.type, partnerId:p.id,
        status:{ $in:JOINED }
      }).lean();
      if(!rel) return res.status(400).json({ success:false,
        error:'Ye Ambulance tumse judi nahi hai - Pehle judne ki request bhejo' });
      sourceType = p.type; sourceId = p.id; sourceName = p.name; partnerRelId = String(rel._id);
    }

    // Ek gaadi, ek time, ek hi Trip - Dusri call tab tak nahi
    const busyTrip = await AmbulanceTrip.findOne({
      ambulanceId:String(amb._id), status:{ $in:['pending'].concat(LIVE_TRIP) }
    }).lean();
    if(busyTrip) return res.status(400).json({ success:false,
      error:'Is Ambulance par pehle se ek Call hai - Dusri Ambulance chuno' });

    var km = distanceBetween(Number(b.fromLat)||0, Number(b.fromLng)||0,
                             Number(b.toLat)||0, Number(b.toLng)||0);
    if(!km) km = Math.max(1, Number(b.distanceKm) || 10);
    var f = calcFare(amb, km);

    const t = await AmbulanceTrip.create({
      ambulanceId:String(amb._id), vehicleNo:amb.vehicleNo, ambulanceType:amb.type,
      driverName:amb.driverName, driverPhone:amb.driverPhone, ownerPhone:amb.ownerPhone,
      sourceType:sourceType, sourceId:sourceId, sourceName:sourceName, partnerId:partnerRelId,
      userId:String((req.user && (req.user._id || req.user.id)) || ''),
      patientName:String(b.patientName).trim(), patientPhone:normPhone(b.patientPhone),
      patientAge:Number(b.patientAge) || 0, patientGender:String(b.patientGender || '').trim(),
      condition:String(b.condition || '').trim(),
      from:String(b.from).trim(), to:String(b.to).trim(),
      fromLat:Number(b.fromLat) || 0, fromLng:Number(b.fromLng) || 0,
      toLat:Number(b.toLat) || 0, toLng:Number(b.toLng) || 0,
      city:String(b.city || amb.city || '').trim(), area:String(b.area || '').trim(),
      distanceKm:km, baseFare:f.baseFare, kmFare:f.kmFare, extraFare:f.extraFare, fare:f.fare,
      paymentMode:['cash','upi','online'].includes(b.paymentMode) ? b.paymentMode : 'cash',
      paymentStatus:'pending',
      date:todayStr(), time:timeStr(), notes:String(b.notes || '').trim(),
      status:'pending'
    });
    res.json({ success:true, trip:t,
      message:'Ambulance ko Call chali gayi - Driver Accept karega, Fare lagbhag ₹' + f.fare });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 16 - GET /trips?ambulanceId= - PROTECTED - Driver apni Trip dekhega =====
router.get('/trips', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const filter = { ambulanceId:String(req.ambulance._id) };
    if(req.query.status) filter.status = req.query.status;
    const list = await AmbulanceTrip.find(filter).sort({ createdAt:-1 }).limit(100).lean();
    res.json({ success:true, trips:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 17 - GET /trips/my - PROTECTED - Customer apni bulayi Ambulance dekhega =====
router.get('/trips/my', authenticateToken, async (req, res) => {
  try{
    const uid = String((req.user && (req.user._id || req.user.id)) || '');
    const list = await AmbulanceTrip.find({
      $or:[{ userId:uid }, { patientPhone:myPhone(req) }]
    }).sort({ createdAt:-1 }).limit(50).lean();
    res.json({ success:true, trips:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 18 - GET /trips/partner?partnerType=&partnerId= - PROTECTED - Hospital/Doctor apni bheji Trip dekhega =====
router.get('/trips/partner', authenticateToken, async (req, res) => {
  try{
    const p = await iAmPartner(req, req.query.partnerType, req.query.partnerId);
    if(!p) return res.status(403).json({ success:false, error:'Ye jagah tumhari nahi hai' });
    const list = await AmbulanceTrip.find({ sourceType:p.type, sourceId:p.id })
      .sort({ createdAt:-1 }).limit(100).lean();
    res.json({ success:true, trips:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 19 - POST /trip/status - PROTECTED - Driver kadam-kadam aage badhayega =====
var NEXT_STEP = {
  'pending':['accepted','rejected'],
  'accepted':['driver-on-way','patient-picked','cancelled'],
  'driver-on-way':['patient-picked','cancelled'],
  'patient-picked':['reached','completed'],
  'reached':['completed'],
  'on-trip':['completed','cancelled']
};
router.post('/trip/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body || {};
    const t = await AmbulanceTrip.findById(id).catch(() => null);
    if(!t) return res.status(404).json({ success:false, error:'Trip nahi mili' });
    const amb = await Ambulance.findById(t.ambulanceId).catch(() => null);
    if(!amb || !isMine(req, amb))
      return res.status(403).json({ success:false, error:'Ye Trip tumhari nahi hai' });
    const allowed = NEXT_STEP[t.status] || [];
    if(!allowed.includes(status))
      return res.status(400).json({ success:false, error:'Trip yahan se wahan nahi ja sakti' });

    t.status = status;
    if(status === 'accepted'){
      t.acceptedAt = new Date();
      amb.dutyStatus = 'busy'; amb.isAvailable = false; amb.currentTripId = String(t._id);
    }
    if(status === 'patient-picked') t.pickedAt = new Date();
    if(status === 'reached') t.reachedAt = new Date();
    if(status === 'completed'){
      t.completedAt = new Date();
      if(req.body.paymentStatus === 'paid') t.paymentStatus = 'paid';
      amb.dutyStatus = 'available'; amb.isAvailable = true; amb.currentTripId = '';
      amb.totalTrips = (Number(amb.totalTrips) || 0) + 1;
    }
    if(status === 'cancelled' || status === 'rejected'){
      t.cancelReason = String(req.body.cancelReason || '').trim();
      if(amb.currentTripId === String(t._id)){
        amb.dutyStatus = 'available'; amb.isAvailable = true; amb.currentTripId = '';
      }
    }
    await t.save();
    await amb.save();
    res.json({ success:true, trip:t, ambulance:amb });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 20 - POST /trip/cancel - PROTECTED - Bulane wala roke - Patient uthne ke baad nahi rukegi =====
router.post('/trip/cancel', authenticateToken, async (req, res) => {
  try{
    const t = await AmbulanceTrip.findById((req.body || {}).id).catch(() => null);
    if(!t) return res.status(404).json({ success:false, error:'Trip nahi mili' });
    const uid = String((req.user && (req.user._id || req.user.id)) || '');
    var mine = t.userId === uid || normPhone(t.patientPhone) === myPhone(req);
    if(!mine && t.sourceType !== 'customer'){
      mine = !!(await iAmPartner(req, t.sourceType, t.sourceId));
    }
    if(!mine) return res.status(403).json({ success:false, error:'Ye Trip tumhari nahi hai' });
    if(!['pending','accepted','driver-on-way'].includes(t.status))
      return res.status(400).json({ success:false, error:'Patient gaadi me hai - Ab Trip nahi rukegi' });
    t.status = 'cancelled';
    t.cancelReason = String(req.body.cancelReason || '').trim();
    await t.save();
    await Ambulance.findByIdAndUpdate(t.ambulanceId, {
      dutyStatus:'available', isAvailable:true, currentTripId:''
    });
    res.json({ success:true, trip:t, message:'Trip rok di - Ambulance phir Available hai' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 21 - POST /trip/review - PROTECTED - Sirf Trip poori karne wala review dega =====
router.post('/trip/review', authenticateToken, async (req, res) => {
  try{
    const t = await AmbulanceTrip.findById((req.body || {}).id).catch(() => null);
    if(!t) return res.status(404).json({ success:false, error:'Trip nahi mili' });
    const uid = String((req.user && (req.user._id || req.user.id)) || '');
    if(t.userId !== uid && normPhone(t.patientPhone) !== myPhone(req))
      return res.status(403).json({ success:false, error:'Ye Trip tumhari nahi hai' });
    if(t.status !== 'completed')
      return res.status(400).json({ success:false, error:'Trip poori hone ke baad review do' });
    t.rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
    t.review = String(req.body.review || '').trim();
    t.reviewedAt = new Date();
    await t.save();
    const all = await AmbulanceTrip.find({
      ambulanceId:t.ambulanceId, rating:{ $gt:0 }
    }).select('rating').lean();
    const avg = all.length
      ? all.reduce(function(s,x){ return s + Number(x.rating || 0); }, 0) / all.length : 0;
    await Ambulance.findByIdAndUpdate(t.ambulanceId, {
      rating:Math.round(avg * 10) / 10, ratingCount:all.length
    });
    res.json({ success:true, trip:t, message:'Review Save ho gaya' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 22 - GET /earnings?ambulanceId= - PROTECTED - Kamai, kahan se kitni aayi =====
router.get('/earnings', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const list = await AmbulanceTrip.find({
      ambulanceId:String(req.ambulance._id), status:'completed'
    }).lean();
    const paid = list.filter(function(t){ return t.paymentStatus === 'paid'; });
    const today = todayStr(), month = today.slice(0,7);
    function sum(arr){ return arr.reduce(function(s,t){ return s + Number(t.fare || 0); }, 0); }
    function bySource(type){ return sum(paid.filter(function(t){ return t.sourceType === type; })); }
    res.json({ success:true, earnings:{
      today:sum(paid.filter(function(t){ return t.date === today; })),
      month:sum(paid.filter(function(t){ return String(t.date||'').slice(0,7) === month; })),
      total:sum(paid),
      due:sum(list.filter(function(t){ return t.paymentStatus !== 'paid'; })),
      totalTrips:list.length,
      fromCustomer:bySource('customer'),
      fromHospital:bySource('hospital'),
      fromClinic:bySource('clinic'),
      fromDoctor:bySource('doctor')
    }});
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// ===== 23 - POST /location - PROTECTED - Driver apni jagah bhejega =====
router.post('/location', authenticateToken, loadMyAmbulance, async (req, res) => {
  try{
    const lat = Number(req.body.lat) || 0, lng = Number(req.body.lng) || 0;
    if(!lat || !lng) return res.status(400).json({ success:false, error:'Location nahi mili' });
    const a = await Ambulance.findByIdAndUpdate(req.ambulance._id, {
      location:{ type:'Point', coordinates:[lng, lat] }, lastLocationAt:new Date()
    }, { new:true });
    res.json({ success:true, ambulance:a });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

module.exports = router;