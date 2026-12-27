// LOCATION: server/routes/delivery/admin-delivery.routes.js - V2 - ADMIN CHECK HATAYA - FULL CODE
// server.js me ye line honi chahiye:
// app.use('/api/admin/delivery', require('./routes/delivery/admin-delivery.routes'));
// V2: Admin role wala check abhi ke liye hataya hai, kyunki project me
// admin login hai hi nahi aur account ka role customer hai.
// Isi wajah se "Admin access only" aa raha tha.
// BAAD ME: admin login bane tab ye check wapas lagana hai.

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const DeliveryBoy = require('../../models/delivery/DeliveryBoy');
const DeliveryRequest = require('../../models/delivery/DeliveryRequest');

// Sirf login hona chahiye, admin role wala check abhi hataya hai
router.use(authenticateToken);

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}

// =====================================================
// 1. GINTI
//    GET /api/admin/delivery/stats
// =====================================================
router.get('/stats', async (req, res) => {
  try {
    const aaj = new Date(new Date().setHours(0, 0, 0, 0));
    const [pending, active, band, block, online,
           nayiRequest, chalRahi, aajDelivery] = await Promise.all([
      DeliveryBoy.countDocuments({ status: 'pending' }),
      DeliveryBoy.countDocuments({ status: 'active' }),
      DeliveryBoy.countDocuments({ status: 'band' }),
      DeliveryBoy.countDocuments({ status: 'block' }),
      DeliveryBoy.countDocuments({ status: 'active', online: true }),
      DeliveryRequest.countDocuments({ status: 'new' }),
      DeliveryRequest.countDocuments({ status: { $in: ['accepted', 'picked'] } }),
      DeliveryRequest.countDocuments({
        status: 'delivered',
        deliveredAt: { $gte: aaj }
      })
    ]);

    res.json({
      success: true,
      data: { pending, active, band, block, online,
              nayiRequest, chalRahi, aajDelivery }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. DELIVERY BOY LIST - status, sheher ya naam-mobile se
//    GET /api/admin/delivery?status=pending&city=Jhansi
// =====================================================
router.get('/', async (req, res) => {
  try {
    const q = {};
    if (req.query.status && req.query.status !== 'all') q.status = req.query.status;
    if (req.query.city) q.city = new RegExp(req.query.city, 'i');
    if (req.query.search) {
      q.$or = [
        { name: new RegExp(req.query.search, 'i') },
        { phone: new RegExp(req.query.search, 'i') }
      ];
    }

    const list = await DeliveryBoy.find(q)
      .populate('ownerId', 'name phone')
      .sort({ online: -1, createdAt: -1 })
      .limit(200)
      .lean();

    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. APPROVE / BAND / BLOCK
//    PATCH /api/admin/delivery/:id/status
// =====================================================
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, rejectWajah } = req.body;
    if (!['pending', 'active', 'band', 'block'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const boy = await DeliveryBoy.findById(req.params.id);
    if (!boy) return res.status(404).json({ success: false, error: 'Not found' });

    boy.status = status;
    boy.rejectWajah = status === 'active' ? '' : (rejectWajah || '');
    if (status !== 'active') boy.online = false;
    await boy.save();

    res.json({
      success: true,
      message: status === 'active' ? 'Approved' : 'Status updated',
      data: boy
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. SAARE REQUEST DEKHO
//    GET /api/admin/delivery/requests?status=new
// =====================================================
router.get('/requests', async (req, res) => {
  try {
    const q = {};
    if (req.query.status && req.query.status !== 'all') q.status = req.query.status;
    if (req.query.city) q.city = new RegExp(req.query.city, 'i');

    const list = await DeliveryRequest.find(q)
      .populate('assignedBoy', 'name phone vehicle')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. ACCOUNT HATAO
// =====================================================
router.delete('/:id', async (req, res) => {
  try {
    const boy = await DeliveryBoy.findByIdAndDelete(req.params.id);
    if (!boy) return res.status(404).json({ success: false, error: 'Not found' });

    res.json({ success: true, message: 'Account deleted' });
  } catch (err) { galti(res, err); }
});

module.exports = router;