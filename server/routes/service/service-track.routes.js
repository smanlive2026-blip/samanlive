// LOCATION: server/routes/service/service-track.routes.js - V1 - PHASE 3 - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-track', require('./routes/service/service-track.routes'));
// Customer booking number aur apne mobile se haal dekhega. Login nahi chahiye.

const express = require('express');
const router = express.Router();
const { ServiceShop, ServiceBooking } =
  require('../../models/service/ServiceShop');
const { ServiceReview } = require('../../models/service/ServiceReview');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

// =====================================================
// 1. EK BOOKING KA HAAL
//    GET /api/service-track/:bookingNo?phone=9876543210
// =====================================================
router.get('/:bookingNo', async (req, res) => {
  try {
    const phone = phoneSaaf(req.query.phone);
    if (phone.length !== 10) {
      return res.status(400).json({
        success: false, error: 'Apna mobile number likho'
      });
    }
    const booking = await ServiceBooking.findOne({
      bookingNo: String(req.params.bookingNo).trim().toUpperCase()
    }).lean();
    if (!booking || phoneSaaf(booking.phone) !== phone) {
      return res.status(404).json({
        success: false, error: 'Booking nahi mili, number check karo'
      });
    }

    const shop = await ServiceShop.findById(booking.shopId)
      .select('name phone whatsapp ownerName ownerPhoto logo upiId upiName area')
      .lean();
    const review = await ServiceReview.findOne({ bookingId: booking._id })
      .select('_id star').lean();

    res.json({
      success: true,
      data: {
        bookingNo: booking.bookingNo,
        customer: booking.customer,
        status: booking.status,
        chunaKaam: booking.chunaKaam,
        amount: booking.amount,
        paidAmount: booking.paidAmount,
        details: booking.details,
        cancelWajah: booking.cancelWajah,
        createdAt: booking.createdAt,
        acceptAt: booking.acceptAt,
        doneAt: booking.doneAt,
        reviewHoGaya: !!review,
        shop: shop || null
      }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. MERE SAARE KAAM (MOBILE SE)
//    GET /api/service-track/my/:phone
// =====================================================
router.get('/my/:phone', async (req, res) => {
  try {
    const phone = phoneSaaf(req.params.phone);
    if (phone.length !== 10) {
      return res.status(400).json({
        success: false, error: 'Sahi mobile number likho'
      });
    }
    const list = await ServiceBooking.find({ phone })
      .sort({ createdAt: -1 }).limit(30).lean();

    const shopIds = [...new Set(list.map(b => String(b.shopId)))];
    const shops = await ServiceShop.find({ _id: { $in: shopIds } })
      .select('name logo ownerPhoto type').lean();
    const shopMap = {};
    shops.forEach(s => { shopMap[String(s._id)] = s; });

    res.json({
      success: true, total: list.length,
      data: list.map(b => ({
        bookingNo: b.bookingNo,
        status: b.status,
        type: b.type,
        chunaKaam: b.chunaKaam,
        amount: b.amount,
        createdAt: b.createdAt,
        shop: shopMap[String(b.shopId)] || null
      }))
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;