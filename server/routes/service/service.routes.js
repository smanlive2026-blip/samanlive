// LOCATION: server/routes/service/service.routes.js - V4 - ADVANCE - FULL CODE
// V2: auth ki jagah authenticateToken - req.userId milega
// V3: List me doori aur khula hai ya nahi, kagaz customer ko nahi jayega,
//     band dukaan par bhi booking jayegi, jawab ka samay ginega.
// V4: Booking par advance tay ho jayega, karigar ki setting se.
//     Fix rakam ya percent. Percent tabhi jab rate chuna ho.
// server.js me ye line honi chahiye:
// app.use('/api/service', require('./routes/service/service.routes'));

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const { ServiceShop, ServiceBooking } =
  require('../../models/service/ServiceShop');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}
async function apniDukaan(shopId, userId) {
  const shop = await ServiceShop.findById(shopId);
  if (!shop) return null;
  if (String(shop.ownerId) !== String(userId)) return null;
  return shop;
}
// Customer ko kagaz ki photo aur number kabhi nahi jayega
function customerKeLiye(shop) {
  const o = shop.toObject ? shop.toObject() : shop;
  o.verified = !!(o.verification && o.verification.status === 'active');
  delete o.verification;
  return o;
}
// Karigar ki setting se advance kitna hoga
function advanceGino(shop, rakam) {
  let advance = 0;
  if (shop.advanceType === 'fix') {
    advance = Number(shop.advanceValue || 0);
  }
  if (shop.advanceType === 'percent' && rakam > 0) {
    advance = Math.round(rakam * Number(shop.advanceValue || 0) / 100);
  }
  if (rakam > 0) advance = Math.min(advance, rakam);
  return Math.max(0, advance);
}

// =====================================================
// 1. LIST: Type / area se service wale dhundo (PUBLIC)
//    /api/service/list?type=plumber&area=Jhansi&lat=..&lng=..
//    Sirf admin ke approve kiye hue dikhenge
//    Paas wala pehle, khula wala pehle
// =====================================================
router.get('/list', async (req, res) => {
  try {
    const q = { status: 'active' };
    if (req.query.type) q.type = req.query.type;
    if (req.query.category) q.category = req.query.category;
    if (req.query.area) q.area = new RegExp(req.query.area, 'i');
    if (req.query.city) q.city = new RegExp(req.query.city, 'i');
    if (req.query.open === '1') q.open = true;
    if (req.query.search) q.name = new RegExp(req.query.search, 'i');

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    let list = await ServiceShop.find(q).limit(200);
    list = list.map(shop => {
      const o = customerKeLiye(shop);
      o.dooriKm = (lat && lng) ? shop.dooriKm(lng, lat) : null;
      o.abhiKhulaHai = shop.abhiKhulaHai();
      return o;
    });

    list.sort((a, b) => {
      if (a.abhiKhulaHai !== b.abhiKhulaHai) return a.abhiKhulaHai ? -1 : 1;
      if (lat && lng && a.dooriKm !== null && b.dooriKm !== null) {
        return a.dooriKm - b.dooriKm;
      }
      return (b.rating || 0) - (a.rating || 0) ||
             (b.totalKaam || 0) - (a.totalKaam || 0);
    });

    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. MERI DUKAANEIN (LOGIN WALA)
// =====================================================
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const list = await ServiceShop.find({ ownerId: req.userId })
      .sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. NAYI SERVICE DUKAAN / KARIGAR BANAO (LOGIN WALA)
//    Bante hi pending rahega, admin approve karega
// =====================================================
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { type, category, worker, name, phone, area, address,
            about, rate, lng, lat, ownerName, city, whatsapp,
            experienceSaal } = req.body;

    if (!type || !name || phoneSaaf(phone).length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Service type, naam aur sahi mobile number jaruri hai'
      });
    }

    const shop = await ServiceShop.create({
      ownerId: req.userId,
      type, category, worker: !!worker,
      name, ownerName: ownerName || '',
      phone: phoneSaaf(phone),
      whatsapp: phoneSaaf(whatsapp || phone),
      area: area || '', city: city || '',
      address: address || '', about: about || '',
      rate: Number(rate || 0),
      experienceSaal: Number(experienceSaal || 0),
      status: 'pending',
      location: {
        type: 'Point',
        coordinates: [Number(lng || 0), Number(lat || 0)]
      }
    });

    res.json({
      success: true,
      message: 'Account ban gaya, admin approve karega',
      data: shop,
      dashboard: '/service/dashboard.html?type=' + shop.type + '&shopId=' + shop._id,
      customerView: '/service/customer-view.html?type=' + shop.type + '&shopId=' + shop._id
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. EK DUKAAN KI JANKARI (PUBLIC - customer view ke liye)
//    Kagaz ki photo aur number yahan se nahi jayega
// =====================================================
router.get('/:shopId', async (req, res) => {
  try {
    const shop = await ServiceShop.findById(req.params.shopId);
    if (!shop || shop.status === 'block') {
      return res.status(404).json({ success: false, error: 'Dukaan nahi mili' });
    }
    const o = customerKeLiye(shop);
    o.abhiKhulaHai = shop.abhiKhulaHai();
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    o.dooriKm = (lat && lng) ? shop.dooriKm(lng, lat) : null;
    res.json({ success: true, data: o });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. JANKARI BADLO (SIRF MALIK)
//    Badi pehchan wali jankari service-profile se jati hai,
//    ye wala purana rasta bhi chalu rahega
// =====================================================
router.put('/:shopId', authenticateToken, async (req, res) => {
  try {
    const shop = await apniDukaan(req.params.shopId, req.userId);
    if (!shop) return res.status(403).json({ success: false, error: 'Ye dukaan tumhari nahi hai' });

    ['name','area','address','about','photo'].forEach(k => {
      if (req.body[k] !== undefined) shop[k] = req.body[k];
    });
    if (req.body.phone) shop.phone = phoneSaaf(req.body.phone);
    if (req.body.rate !== undefined) shop.rate = Number(req.body.rate || 0);
    if (req.body.open !== undefined) shop.open = !!req.body.open;

    await shop.save();
    res.json({ success: true, message: 'Save ho gaya', data: shop });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 6. KHULA / BAND KARO (SIRF MALIK)
// =====================================================
router.patch('/:shopId/open', authenticateToken, async (req, res) => {
  try {
    const shop = await apniDukaan(req.params.shopId, req.userId);
    if (!shop) return res.status(403).json({ success: false, error: 'Ye dukaan tumhari nahi hai' });

    shop.open = req.body.open !== undefined ? !!req.body.open : !shop.open;
    await shop.save();
    res.json({ success: true, open: shop.open,
      message: shop.open ? 'Chalu ho gaya' : 'Band kar diya' });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 7. RATE JODO / HATAO (SIRF MALIK)
// =====================================================
router.post('/:shopId/rates', authenticateToken, async (req, res) => {
  try {
    const shop = await apniDukaan(req.params.shopId, req.userId);
    if (!shop) return res.status(403).json({ success: false, error: 'Ye dukaan tumhari nahi hai' });

    const name = String(req.body.name || '').trim();
    const price = Number(req.body.price || 0);
    if (!name || !price) {
      return res.status(400).json({ success: false, error: 'Kaam ka naam aur rate dono likho' });
    }
    shop.rates.push({
      name, price,
      time: String(req.body.time || '').trim()
    });
    await shop.save();
    res.json({ success: true, data: shop.rates });
  } catch (err) { galti(res, err); }
});

router.delete('/:shopId/rates/:rateId', authenticateToken, async (req, res) => {
  try {
    const shop = await apniDukaan(req.params.shopId, req.userId);
    if (!shop) return res.status(403).json({ success: false, error: 'Ye dukaan tumhari nahi hai' });

    shop.rates = shop.rates.filter(r => String(r._id) !== req.params.rateId);
    await shop.save();
    res.json({ success: true, data: shop.rates });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 8. CUSTOMER BOOKING BHEJE (PUBLIC)
//    Sirf approve hui dukaan par booking jayegi
//    Band hai to bhi booking jayegi, order kabhi nahi rukega
//    Advance karigar ki setting se tay ho jayega
// =====================================================
router.post('/:shopId/booking', async (req, res) => {
  try {
    const shop = await ServiceShop.findById(req.params.shopId);
    if (!shop || shop.status !== 'active') {
      return res.status(404).json({ success: false, error: 'Dukaan abhi live nahi hai' });
    }

    const customer = String(req.body.customer || '').trim();
    const phone = phoneSaaf(req.body.phone);
    if (!customer || phone.length !== 10) {
      return res.status(400).json({ success: false, error: 'Naam aur sahi mobile number likho' });
    }

    const { customer: c, phone: ph, shopId, type, category,
            chunaKaam, amount, ...details } = req.body;

    const rakam = Number(amount || 0);
    const booking = await ServiceBooking.create({
      shopId: shop._id,
      type: shop.type,
      category: shop.category,
      customer, phone, details,
      chunaKaam: chunaKaam || '',
      amount: rakam,
      advanceAmount: advanceGino(shop, rakam)
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('service-booking-new', {
        shopId: String(shop._id),
        bookingId: String(booking._id),
        bookingNo: booking.bookingNo,
        customer, phone, type: shop.type
      });
    }

    res.json({
      success: true,
      message: shop.abhiKhulaHai()
        ? 'Booking bhej di'
        : 'Booking bhej di, dukaan abhi band hai, khulte hi dekhega',
      bookingNo: booking.bookingNo,
      advanceAmount: booking.advanceAmount,
      data: booking
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 9. MERI BOOKING LIST (SIRF MALIK)
// =====================================================
router.get('/:shopId/bookings', authenticateToken, async (req, res) => {
  try {
    const shop = await apniDukaan(req.params.shopId, req.userId);
    if (!shop) return res.status(403).json({ success: false, error: 'Ye dukaan tumhari nahi hai' });

    const q = { shopId: shop._id };
    if (req.query.status) q.status = req.query.status;

    const list = await ServiceBooking.find(q)
      .sort({ createdAt: -1 }).limit(200).lean();

    const kulKamai = await ServiceBooking.aggregate([
      { $match: { shopId: shop._id, status: 'done' } },
      { $group: { _id: null, kul: { $sum: '$amount' }, kaam: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: list,
      kulKamai: kulKamai[0]?.kul || 0,
      kulKaam: kulKamai[0]?.kaam || 0
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 10. BOOKING KA STATUS BADLO (SIRF MALIK)
//     Accept karne par jawab ka samay gin lega
//     Rakam badle aur advance abhi aaya na ho to advance
//     dobara gin lega, percent wala bhi chal jayega
// =====================================================
router.patch('/:shopId/bookings/:bookingId', authenticateToken, async (req, res) => {
  try {
    const shop = await apniDukaan(req.params.shopId, req.userId);
    if (!shop) return res.status(403).json({ success: false, error: 'Ye dukaan tumhari nahi hai' });

    const booking = await ServiceBooking.findOne({
      _id: req.params.bookingId, shopId: shop._id
    });
    if (!booking) return res.status(404).json({ success: false, error: 'Booking nahi mili' });

    const status = req.body.status;
    if (!['new','accept','chalu','done','cancel'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Galat status hai' });
    }

    if (req.body.amount !== undefined) {
      booking.amount = Number(req.body.amount || 0);
      if (!booking.paidAmount && status !== 'done') {
        booking.advanceAmount = advanceGino(shop, booking.amount);
      }
    }

    if (status === 'accept' && !booking.acceptAt) {
      booking.acceptAt = new Date();
      // Kitni der me jawab diya, ausat nikaal ke rakho
      const min = Math.max(1, Math.round(
        (booking.acceptAt - booking.createdAt) / 60000));
      shop.jawabSamayMin = shop.jawabSamayMin
        ? Math.round((shop.jawabSamayMin + min) / 2)
        : min;
      await shop.save();
    }
    if (status === 'cancel') booking.cancelWajah = req.body.cancelWajah || '';

    if (status === 'done' && booking.status !== 'done') {
      booking.doneAt = new Date();
      // Paisa yahan nahi jodega. Customer dega, karigar pakka
      // karega, tabhi hisaab me aayega.
      shop.totalKaam += 1;
      await shop.save();
    }

    booking.status = status;
    await booking.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('service-booking-status', {
        shopId: String(shop._id),
        bookingId: String(booking._id),
        bookingNo: booking.bookingNo,
        status: booking.status
      });
    }

    res.json({ success: true, message: 'Ho gaya', data: booking });
  } catch (err) { galti(res, err); }
});

module.exports = router;