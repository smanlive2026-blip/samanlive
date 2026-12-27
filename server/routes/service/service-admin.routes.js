// LOCATION: server/routes/service/service-admin.routes.js - V1 - SERVICE ADMIN - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/admin/service', require('./routes/service/service-admin.routes'));

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const { ServiceShop, ServiceBooking } =
  require('../../models/service/ServiceShop');

// Sirf admin
const isAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access only' });
  }
  next();
};

router.use(authenticateToken, isAdmin);

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}

// =====================================================
// 1. GINTI: Kitne pending, kitne live
//    GET /api/admin/service/stats
// =====================================================
router.get('/stats', async (req, res) => {
  try {
    const [pending, active, band, block, kulBooking, aajBooking] =
      await Promise.all([
        ServiceShop.countDocuments({ status: 'pending' }),
        ServiceShop.countDocuments({ status: 'active' }),
        ServiceShop.countDocuments({ status: 'band' }),
        ServiceShop.countDocuments({ status: 'block' }),
        ServiceBooking.countDocuments({}),
        ServiceBooking.countDocuments({
          createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
        })
      ]);

    res.json({
      success: true,
      data: { pending, active, band, block, kulBooking, aajBooking }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. LIST: Status / type / khoj se
//    GET /api/admin/service?status=pending
//    GET /api/admin/service?status=all&search=ramesh
// =====================================================
router.get('/', async (req, res) => {
  try {
    const q = {};
    const status = req.query.status || 'pending';
    if (status !== 'all') q.status = status;
    if (req.query.type) q.type = req.query.type;
    if (req.query.category) q.category = req.query.category;
    if (req.query.area) q.area = new RegExp(req.query.area, 'i');
    if (req.query.search) {
      q.$or = [
        { name: new RegExp(req.query.search, 'i') },
        { phone: new RegExp(req.query.search, 'i') }
      ];
    }

    const list = await ServiceShop.find(q)
      .populate('ownerId', 'name phone')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. EK DUKAAN KI POORI JANKARI + USKI BOOKING
//    GET /api/admin/service/:shopId
// =====================================================
router.get('/:shopId', async (req, res) => {
  try {
    const shop = await ServiceShop.findById(req.params.shopId)
      .populate('ownerId', 'name phone').lean();
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Dukaan nahi mili' });
    }
    const bookings = await ServiceBooking.find({ shopId: shop._id })
      .sort({ createdAt: -1 }).limit(50).lean();

    res.json({ success: true, data: shop, bookings });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. APPROVE / BAND / BLOCK KARO
//    PATCH /api/admin/service/:shopId/status
//    Body: { status: 'active' }   <- approve
//          { status: 'band', rejectWajah: '...' }
//          { status: 'block', rejectWajah: '...' }
// =====================================================
router.patch('/:shopId/status', async (req, res) => {
  try {
    const status = req.body.status;
    if (!['pending', 'active', 'band', 'block'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Galat status hai' });
    }

    const shop = await ServiceShop.findById(req.params.shopId);
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Dukaan nahi mili' });
    }

    shop.status = status;
    if (status === 'active') {
      shop.approvedAt = new Date();
      shop.approvedBy = String(req.user.id || req.user._id || 'admin');
      shop.rejectWajah = '';
    }
    if (status === 'band' || status === 'block') {
      shop.rejectWajah = String(req.body.rejectWajah || '').trim();
      shop.open = false;
    }

    await shop.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('service-status-badla', {
        shopId: String(shop._id),
        ownerId: String(shop.ownerId || ''),
        status: shop.status
      });
    }

    const sandesh = {
      active: '✅ Approve ho gaya, ab customer ko dikhega',
      pending: '⏳ Pending me dal diya',
      band: '🔴 Band kar diya',
      block: '⛔ Block kar diya'
    }[status];

    res.json({ success: true, message: sandesh, data: shop });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. SAARI BOOKING DEKHO (ADMIN)
//    GET /api/admin/service-bookings?status=new
//    Dhyan de: ye wala rasta alag hai, upar wale se takrayega nahi
// =====================================================
router.get('/bookings/all', async (req, res) => {
  try {
    const q = {};
    if (req.query.status) q.status = req.query.status;
    if (req.query.type) q.type = req.query.type;

    const list = await ServiceBooking.find(q)
      .populate('shopId', 'name phone type area')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 6. DUKAAN HATAO (SIRF ADMIN, SOCH KE)
//    DELETE /api/admin/service/:shopId
// =====================================================
router.delete('/:shopId', async (req, res) => {
  try {
    const shop = await ServiceShop.findById(req.params.shopId);
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Dukaan nahi mili' });
    }
    await ServiceBooking.deleteMany({ shopId: shop._id });
    await shop.deleteOne();
    res.json({ success: true, message: 'Dukaan aur uski booking hata di' });
  } catch (err) { galti(res, err); }
});

module.exports = router;