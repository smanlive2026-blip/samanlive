// LOCATION: server/routes/shopApply.routes.js - V2 - CUSTOMER KHUD SHOP BANAYEGA - FULL CODE
// FLOW: Main profile ki location -> paas wala Area -> us area ke SAARE manager judenge
//       -> shop pending rahegi -> un manageron me se koi bhi ya admin approve kare -> live
// TYPE: SHOP-TYPE.md ke hisab se - 30 sirf product, 32 dono wali
//       7 sirf service wali yahan nahi aayengi, wo service system me hain
// MOUNT: app.use('/api/shop-apply', require('./routes/shopApply.routes'))
const express = require('express');
const router = express.Router();
const Shop = require('../models/Shop');
const User = require('../models/User');
const Area = require('../models/Area');
const Manager = require('../models/Manager');
const { authenticateToken } = require('../middleware/authenticateToken');

// DONO WALI (32) - saman bhi, kaam bhi. Booking service system me jayegi.
var HYBRID = ['mobile','electronics','auto','battery','watch-shop',
  'optical','jewellery','vet-shop','bakery','halwai','pizza','dairy','chakki',
  'paint-shop','hardware','sanitary','tiles','door-shop','cloth','suit-shop',
  'tripal-shop','footwear','mochi','furniture','charpai-shop','mattress-shop',
  'salon','beauty','flower','decoration-shop','nursery','krishi'];

// SIRF PRODUCT WALI (30) - sirf saman, kaam nahi
var PRODUCT = ['kirana','patanjali','grocery-sweet','pansari','sabji','fruit','meat','juice',
  'tea','thela','achar-shop','child-clothes','kids-wear','winter-wear','saree-shop',
  'fabric-shop','kambal-shop','mat-shop','purse','bartan','plastic','ply-board','brick',
  'murti-shop','puja','handicraft','toy-shop','stationery','sports','fuel'];

function dashboardLink(shop){
  if(HYBRID.indexOf(shop.shopType) > -1)
    return '/shop-templates/common/hybrid/dashboard.html?type=' + shop.shopType + '&shopId=' + shop._id;
  return '/shop-templates/common/product/dashboard.html?type=' + shop.shopType + '&shopId=' + shop._id;
}

// Manager panel loginToken se chalta hai, main app JWT se. Dono chalenge.
async function authAny(req, res, next){
  var token = String((req.headers.authorization || '').replace('Bearer ','').trim()
    || req.headers['x-manager-token'] || req.query.token
    || (req.body && req.body.managerToken) || '').trim();
  if(token){
    var manager = await Manager.findOne({ loginToken: token, status: true }).catch(function(){ return null; });
    if(manager){
      req.manager = manager; req.user = manager;
      req.userId = manager._id; req.userType = 'manager';
      return next();
    }
  }
  return authenticateToken(req, res, next);
}

function dooriKm(lat1, lng1, lat2, lng2){
  var R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180;
  var a = Math.sin(dLat/2)*Math.sin(dLat/2)
    + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// Location se area nikalo. Radius ke andar sabse paas wala.
async function areaDhundho(lat, lng){
  if(!lat || !lng) return null;
  var areas = await Area.find({ status: true }).lean();
  var best = null;
  areas.forEach(function(a){
    if(!a.centerLat || !a.centerLng) return;
    var d = dooriKm(lat, lng, a.centerLat, a.centerLng);
    if(d <= (a.radius || 50) && (!best || d < best.doori))
      best = { area: a, doori: Math.round(d*10)/10 };
  });
  return best;
}

// Us area ke saare manager. Delivery boy nahi, sirf area manager.
async function areaKeManager(areaCode){
  if(!areaCode || areaCode === 'UNASSIGNED') return [];
  var list = await Manager.find({
    areaCode: areaCode, status: true,
    role: { $in: ['area-manager','manager','admin'] }
  }).select('name phone photo avatar managerCode areaCode areaName city').lean();
  return list.map(function(m){
    return { _id:m._id, name:m.name, phone:m.phone,
      photo:m.photo || m.avatar || '', managerCode:m.managerCode,
      areaCode:m.areaCode, areaName:m.areaName || '', city:m.city || '' };
  });
}

// 1. SHOP BANANE SE PEHLE - mere area ke manager kaun hain
// GET /api/shop-apply/my-area-managers?lat=..&lng=..
router.get('/my-area-managers', authAny, async function(req, res){
  try{
    var user = await User.findById(req.userId).lean();
    var lat = Number(req.query.lat), lng = Number(req.query.lng);
    if((!lat || !lng) && user && user.currentLocation){
      lng = user.currentLocation.coordinates[0];
      lat = user.currentLocation.coordinates[1];
    }
    var mila = await areaDhundho(lat, lng);
    if(!mila) return res.json({ success:true, area:null, managers:[],
      message:'Tumhari location ke paas koi area nahi mila, admin approve karega' });
    var managers = await areaKeManager(mila.area.areaCode);
    res.json({ success:true, dooriKm:mila.doori,
      area:{ areaCode:mila.area.areaCode, areaName:mila.area.areaName,
             city:mila.area.city, state:mila.area.state },
      managers:managers });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// 2. SHOP BANAO - main account se
// POST /api/shop-apply/create
router.post('/create', authAny, async function(req, res){
  try{
    if(req.userType === 'manager')
      return res.status(403).json({ success:false, error:'Manager ke liye purana rasta hai' });
    var b = req.body || {};
    var user = await User.findById(req.userId);
    if(!user) return res.status(404).json({ success:false, error:'Account nahi mila' });

    var shopName = String(b.shopName || '').trim();
    var shopType = String(b.shopType || '').trim().toLowerCase();
    if(!shopName) return res.status(400).json({ success:false, error:'Dukaan ka naam dalo' });
    if(HYBRID.indexOf(shopType) < 0 && PRODUCT.indexOf(shopType) < 0)
      return res.status(400).json({ success:false, error:'Dukaan ki type chuno' });

    // Location: form se aayi to wahi, nahi to main profile wali
    var lat = Number(b.lat), lng = Number(b.lng);
    if((!lat || !lng) && user.currentLocation){
      lng = user.currentLocation.coordinates[0];
      lat = user.currentLocation.coordinates[1];
    }
    if(!lat || !lng)
      return res.status(400).json({ success:false,
        error:'Location chahiye, usi se tumhara area manager judega' });

    var mila = await areaDhundho(lat, lng);
    var areaCode = mila ? mila.area.areaCode : 'UNASSIGNED';
    var managers = await areaKeManager(areaCode);

    var phone = String(b.phone || user.phone || '').replace(/\D/g,'').slice(-10);
    var shop = await Shop.create({
      ownerId: user._id, createdBy: user._id,
      shopName: shopName,
      ownerName: String(b.ownerName || user.name || '').trim(),
      phone: phone, whatsapp: phone,
      shopType: shopType, serviceType: shopType, categoryId: shopType,
      template: shopType,
      bechtaHai: true,
      kaamKartaHai: HYBRID.indexOf(shopType) > -1,
      areaCode: areaCode,
      areaName: mila ? mila.area.areaName : '',
      area: String(b.area || user.area || (mila ? mila.area.areaName : '')).trim(),
      bucket: areaCode,
      address: {
        line1: String(b.line1 || '').trim(),
        city: String(b.city || user.city || (mila ? mila.area.city : '')).trim(),
        state: String(b.state || user.state || (mila ? mila.area.state : '')).trim(),
        pincode: String(b.pincode || user.pincode || '').trim()
      },
      location: { type:'Point', coordinates:[lng, lat] },
      // SAARE manager jude, ek nahi. Product mangne me sab kaam aayenge.
      managerCodes: managers.map(function(m){ return m.managerCode; }),
      availableForManagers: managers.map(function(m){ return m.managerCode; }),
      status: 'pending',
      isActive: false,
      isVerified: false
    });

    // Main profile bhi saath me sahi ho jaye. Ek jagah bharo, dono jagah kaam aaye.
    user.currentLocation = { type:'Point', coordinates:[lng, lat] };
    if(b.city) user.city = String(b.city).trim();
    if(b.area) user.area = String(b.area).trim();
    if(b.pincode) user.pincode = String(b.pincode).trim();
    user.role = 'shop_owner';
    user.shopId = String(shop._id);
    if(!user.shopIds) user.shopIds = [];
    if(user.shopIds.indexOf(String(shop._id)) < 0) user.shopIds.push(String(shop._id));
    await user.save();

    res.status(201).json({ success:true, shop:shop, managers:managers,
      areaCode:areaCode, dashboardLink:dashboardLink(shop),
      message: managers.length
        ? 'Dukaan ban gayi, tumhare area ke ' + managers.length + ' manager jud gaye. Approval baki hai'
        : 'Dukaan ban gayi, is area me manager nahi hai, admin approve karega' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// 3. MERI DUKAANEN - status ke saath
router.get('/my', authAny, async function(req, res){
  try{
    var list = await Shop.find({ ownerId: req.userId }).sort({ createdAt:-1 }).lean();
    for(var i=0;i<list.length;i++){
      list[i].dashboardLink = dashboardLink(list[i]);
      list[i].managers = await areaKeManager(list[i].areaCode);
    }
    res.json({ success:true, data:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// 4. DUKAAN KE MANAGER - dashboard me dikhane ke liye, call/WhatsApp ke saath
router.get('/:id/managers', authAny, async function(req, res){
  try{
    var shop = await Shop.findById(req.params.id).lean();
    if(!shop) return res.status(404).json({ success:false, error:'Dukaan nahi mili' });
    var managers = await areaKeManager(shop.areaCode);
    // Naya manager baad me aaya ho to wo bhi jud jaye
    var codes = managers.map(function(m){ return m.managerCode; });
    if(codes.join(',') !== (shop.managerCodes || []).join(',')){
      await Shop.findByIdAndUpdate(shop._id,
        { managerCodes:codes, availableForManagers:codes });
    }
    res.json({ success:true, areaCode:shop.areaCode,
      areaName:shop.areaName || '', managers:managers });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// 5. PENDING LIST - admin ko saari, manager ko sirf apne area ki
router.get('/pending/list', authAny, async function(req, res){
  try{
    var f = { status:'pending' };
    if(req.userType === 'manager') f.areaCode = req.manager.areaCode;
    else if(req.userType !== 'admin')
      return res.status(403).json({ success:false, error:'Sirf manager ya admin' });
    var list = await Shop.find(f).sort({ createdAt:-1 }).limit(200).lean();
    res.json({ success:true, count:list.length, data:list });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

function approveKarneWala(req, shop){
  if(req.userType === 'admin') return { type:'admin', id:String(req.userId), name:req.user.name || 'Admin' };
  if(req.userType === 'manager' && req.manager.areaCode === shop.areaCode)
    return { type:'manager', id:String(req.manager._id),
             name:req.manager.name, code:req.manager.managerCode };
  return null;
}

// 6. APPROVE - area ka koi bhi manager, ya admin. Jo pehle kare.
router.patch('/:id/approve', authAny, async function(req, res){
  try{
    var shop = await Shop.findById(req.params.id);
    if(!shop) return res.status(404).json({ success:false, error:'Dukaan nahi mili' });
    var kaun = approveKarneWala(req, shop);
    if(!kaun) return res.status(403).json({ success:false,
      error:'Ye dukaan tumhare area ki nahi hai' });
    if(shop.status === 'approved')
      return res.json({ success:true, message:'Pehle se approved hai', shop:shop });

    shop.status = 'approved';
    shop.isActive = true;
    shop.isVerified = true;
    shop.approvedAt = new Date();
    shop.rejectionReason = '';
    if(kaun.type === 'admin') shop.approvedBy = req.userId;
    // Manager ki pehchan yahan rakhi hai, model me khaana agli file me judega
    if(!shop.modeConfig) shop.modeConfig = new Map();
    shop.modeConfig.set('approvedByType', kaun.type);
    shop.modeConfig.set('approvedById', kaun.id);
    shop.modeConfig.set('approvedByName', kaun.name);
    if(kaun.code) shop.modeConfig.set('approvedByCode', kaun.code);
    await shop.save();
    res.json({ success:true, message:'Dukaan live ho gayi', shop:shop });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// 7. REJECT - wajah zaruri hai, malik ko dikhegi
router.patch('/:id/reject', authAny, async function(req, res){
  try{
    var wajah = String((req.body || {}).reason || '').trim();
    if(!wajah) return res.status(400).json({ success:false, error:'Reject ki wajah likho' });
    var shop = await Shop.findById(req.params.id);
    if(!shop) return res.status(404).json({ success:false, error:'Dukaan nahi mili' });
    if(!approveKarneWala(req, shop))
      return res.status(403).json({ success:false, error:'Ye dukaan tumhare area ki nahi hai' });
    shop.status = 'rejected';
    shop.isActive = false;
    shop.rejectionReason = wajah;
    await shop.save();
    res.json({ success:true, message:'Reject ho gayi', shop:shop });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

module.exports = router;