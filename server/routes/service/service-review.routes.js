// LOCATION: server/routes/service/service-review.routes.js - V2 - BOOKING NO FIX - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-review', require('./routes/service/service-review.routes'));
// Review sirf pura hue kaam par, ek booking par ek hi baar.
// V2: Booking number se bhi review chalega, customer ke paas wahi hota hai.

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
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

// Dukaan ki rating dobara gino
async function ratingGino(shopId) {
  const list = await ServiceReview.find({ shopId, chhupa: false })
    .select('star').lean();
  const kul = list.length;
  const ausat = kul
    ? Math.round(list.reduce((a, r) => a + r.star, 0) / kul * 10) / 10
    : 0;
  await ServiceShop.findByIdAndUpdate(shopId, {
    rating: ausat, totalReview: kul
  });
  return { rating: ausat, totalReview: kul };
}

// =====================================================
// 1. REVIEW DO (CUSTOMER, LOGIN NAHI CHAHIYE)
//    POST /api/service-review
//    Body: { bookingId, phone, star, baat }
//    bookingId me booking number bhi chalega
//    Phone wahi hona chahiye jo booking me diya tha
// =====================================================
router.post('/', async (req, res) => {
  try {
    const { bookingId, star, baat } = req.body;
    const phone = phoneSaaf(req.body.phone);
    const starNum = Number(star);

    if (!bookingId || phone.length !== 10) {
      return res.status(400).json({
        success: false, error: 'Booking aur sahi number chahiye'
      });
    }
    if (!starNum || starNum < 1 || starNum > 5) {
      return res.status(400).json({
        success: false, error: '1 se 5 star do'
      });
    }

    const booking = await ServiceBooking.findOne({
      $or: [
        { bookingNo: String(bookingId).trim().toUpperCase() },
        ...(String(bookingId).length === 24 ? [{ _id: bookingId }] : [])
      ]
    });
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking nahi mili' });
    }
    if (phoneSaaf(booking.phone) !== phone) {
      return res.status(403).json({
        success: false, error: 'Ye number booking wala nahi hai'
      });
    }
    if (booking.status !== 'done') {
      return res.status(400).json({
        success: false, error: 'Kaam pura hone ke baad hi review de sakte ho'
      });
    }

    const pehleSe = await ServiceReview.findOne({ bookingId: booking._id });
    if (pehleSe) {
      return res.status(400).json({
        success: false, error: 'Is kaam ka review de chuke ho'
      });
    }

    const review = await ServiceReview.create({
      shopId: booking.shopId,
      bookingId: booking._id,
      type: booking.type,
      customer: booking.customer,
      phone,
      star: starNum,
      baat: String(baat || '').trim()
    });

    const hisaab = await ratingGino(booking.shopId);
    res.json({
      success: true, message: 'Review ke liye dhanyavaad',
      data: review, rating: hisaab.rating, totalReview: hisaab.totalReview
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. MERI BOOKING KA REVIEW HUA YA NAHI
//    GET /api/service-review/booking/:bookingId
//    Ye wala upar rakha hai taaki shopId wale se na takraye
// =====================================================
router.get('/booking/:bookingId', async (req, res) => {
  try {
    const booking = await ServiceBooking.findOne({
      $or: [
        { bookingNo: String(req.params.bookingId).trim().toUpperCase() },
        ...(String(req.params.bookingId).length === 24
          ? [{ _id: req.params.bookingId }] : [])
      ]
    }).lean();
    if (!booking) {
      return res.json({ success: true, reviewHoGaya: false, data: null });
    }
    const review = await ServiceReview.findOne({
      bookingId: booking._id
    }).lean();
    res.json({ success: true, reviewHoGaya: !!review, data: review || null });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. DUKAAN KE REVIEW DEKHO (PUBLIC)
//    GET /api/service-review/:shopId
// =====================================================
router.get('/:shopId', async (req, res) => {
  try {
    const list = await ServiceReview.find({
      shopId: req.params.shopId, chhupa: false
    }).sort({ createdAt: -1 }).limit(50).lean();

    const ginati = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    list.forEach(r => { ginati[r.star] = (ginati[r.star] || 0) + 1; });

    res.json({
      success: true, total: list.length, ginati,
      data: list.map(r => ({
        _id: r._id, customer: r.customer, star: r.star,
        baat: r.baat, jawab: r.jawab, createdAt: r.createdAt
      }))
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. KARIGAR KA JAWAB (SIRF MALIK)
//    PATCH /api/service-review/:reviewId/jawab
// =====================================================
router.patch('/:reviewId/jawab', authenticateToken, async (req, res) => {
  try {
    const review = await ServiceReview.findById(req.params.reviewId);
    if (!review) {
      return res.status(404).json({ success: false, error: 'Review nahi mila' });
    }
    const shop = await ServiceShop.findById(review.shopId);
    if (!shop || String(shop.ownerId) !== String(req.userId)) {
      return res.status(403).json({
        success: false, error: 'Ye tumhari dukaan ka review nahi hai'
      });
    }
    review.jawab = String(req.body.jawab || '').trim();
    review.jawabAt = new Date();
    await review.save();
    res.json({ success: true, message: 'Jawab lag gaya', data: review });
  } catch (err) { galti(res, err); }
});

module.exports = router;