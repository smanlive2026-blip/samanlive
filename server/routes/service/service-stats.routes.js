// LOCATION: server/routes/service/service-stats.routes.js - V2 - PHASE 10 ADMIN REPORT - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-stats', require('./routes/service/service-stats.routes'));
// V1: Karigar ki report. V2: Admin ki poori report.

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const { ServiceShop, ServiceBooking } =
  require('../../models/service/ServiceShop');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}

// =====================================================
// 1. ADMIN KI POORI REPORT
//    GET /api/service-stats/admin/report
//    Ye wala upar hai, warna shopId samajh ke pakad lega
// =====================================================
router.get('/admin/report', authenticateToken, async (req, res) => {
  try {
    const [shops, bookings] = await Promise.all([
      ServiceShop.find({}).lean(),
      ServiceBooking.find({}).lean()
    ]);

    const done = bookings.filter(b => b.status === 'done');
    const cancel = bookings.filter(b => b.status === 'cancel');
    const aaj = new Date(); aaj.setHours(0, 0, 0, 0);

    // Har dukaan ka hisaab
    const hisaab = {};
    bookings.forEach(b => {
      const id = String(b.shopId);
      if (!hisaab[id]) hisaab[id] = { kul: 0, done: 0, cancel: 0, paisa: 0 };
      hisaab[id].kul++;
      if (b.status === 'done') {
        hisaab[id].done++;
        hisaab[id].paisa += Number(b.paidAmount || 0);
      }
      if (b.status === 'cancel') hisaab[id].cancel++;
    });

    const dukaanList = shops.map(s => {
      const h = hisaab[String(s._id)] || { kul: 0, done: 0, cancel: 0, paisa: 0 };
      const c = (s.location && s.location.coordinates) || [0, 0];
      return {
        _id: s._id, name: s.name, type: s.type, area: s.area,
        phone: s.phone, status: s.status,
        rating: s.rating || 0, totalReview: s.totalReview || 0,
        kulBooking: h.kul, kulKaam: h.done, cancel: h.cancel,
        cancelRate: h.kul ? Math.round(h.cancel / h.kul * 100) : 0,
        paisaAaya: h.paisa,
        locationHai: !!(c[0] || c[1]),
        photoHai: !!(s.logo || s.ownerPhoto || (s.gallery || []).length),
        verified: !!(s.verification && s.verification.status === 'active'),
        kagazPending: !!(s.verification && s.verification.status === 'pending')
      };
    });

    // Kaun se kaam ki maang zyada hai
    const typeGinati = {};
    bookings.forEach(b => {
      if (b.type) typeGinati[b.type] = (typeGinati[b.type] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        kulDukaan: shops.length,
        liveDukaan: shops.filter(s => s.status === 'active').length,
        pendingDukaan: shops.filter(s => s.status === 'pending').length,
        kulBooking: bookings.length,
        aajBooking: bookings.filter(b => new Date(b.createdAt) >= aaj).length,
        kulKaam: done.length,
        cancelRate: bookings.length
          ? Math.round(cancel.length / bookings.length * 100) : 0,
        kulPaisaAaya: done.reduce((a, b) => a + Number(b.paidAmount || 0), 0),
        paisaBaki: done.reduce((a, b) =>
          a + Math.max(0, Number(b.amount || 0) - Number(b.paidAmount || 0)), 0),
        checkBaki: bookings.filter(b => b.paisaDiyaBola).length,

        sabseAchhe: dukaanList.filter(d => d.kulKaam > 0)
          .sort((a, b) => b.kulKaam - a.kulKaam).slice(0, 5),

        dhyanDo: dukaanList.filter(d =>
          d.status === 'active' && (
            (d.kulBooking >= 3 && d.cancelRate >= 40) ||
            (d.totalReview >= 3 && d.rating < 3) ||
            !d.locationHai || !d.photoHai
          )).slice(0, 10),

        kagazPending: dukaanList.filter(d => d.kagazPending),

        maangWaleKaam: Object.entries(typeGinati)
          .map(([type, ginati]) => ({ type, ginati }))
          .sort((a, b) => b.ginati - a.ginati).slice(0, 8)
      }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. KARIGAR KI REPORT
//    GET /api/service-stats/:shopId
// =====================================================
router.get('/:shopId', authenticateToken, async (req, res) => {
  try {
    const shop = await ServiceShop.findById(req.params.shopId);
    if (!shop || String(shop.ownerId) !== String(req.userId)) {
      return res.status(403).json({
        success: false, error: 'Ye tumhari dukaan nahi hai'
      });
    }

    const list = await ServiceBooking.find({ shopId: shop._id }).lean();
    const done = list.filter(b => b.status === 'done');
    const cancel = list.filter(b => b.status === 'cancel');
    const jawabWale = list.filter(b => b.acceptAt && b.createdAt);

    const jawabAusat = jawabWale.length
      ? Math.max(1, Math.round(jawabWale.reduce((a, b) =>
          a + (new Date(b.acceptAt) - new Date(b.createdAt)) / 60000, 0)
          / jawabWale.length))
      : 0;

    const ginati = {};
    list.forEach(b => { ginati[b.phone] = (ginati[b.phone] || 0) + 1; });
    const dobaraWale = Object.values(ginati).filter(n => n > 1).length;

    const isMahine = done.filter(b => {
      const d = new Date(b.doneAt || b.createdAt), aaj = new Date();
      return d.getMonth() === aaj.getMonth() &&
        d.getFullYear() === aaj.getFullYear();
    });

    shop.totalKaam = done.length;
    if (jawabAusat) shop.jawabSamayMin = jawabAusat;
    await shop.save();

    res.json({
      success: true,
      data: {
        kulBooking: list.length,
        kulKaam: done.length,
        isMahineKaam: isMahine.length,
        cancel: cancel.length,
        cancelRate: list.length
          ? Math.round(cancel.length / list.length * 100) : 0,
        jawabSamayMin: jawabAusat,
        rating: shop.rating || 0,
        totalReview: shop.totalReview || 0,
        dobaraWaleCustomer: dobaraWale,
        kulCustomer: Object.keys(ginati).length
      }
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;