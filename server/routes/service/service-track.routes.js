// LOCATION: server/routes/service/service-track.routes.js - V4 - PATTI + ADVANCE - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-track', require('./routes/service/service-track.routes'));
// V2: Cancel. V3: Paisa. V4: Advance aur patti ke liye UPI QR ki jankari.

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
async function bookingDhundo(bookingNo, phone) {
  const booking = await ServiceBooking.findOne({
    bookingNo: String(bookingNo || '').trim().toUpperCase()
  });
  if (!booking || phoneSaaf(booking.phone) !== phoneSaaf(phone)) return null;
  return booking;
}

// Abhi kitna dena hai aur kis ka hai
function abhiDenaHai(booking) {
  const diya = Number(booking.paidAmount || 0);
  const advance = Number(booking.advanceAmount || 0);
  const kul = Number(booking.amount || 0);
  if (advance > 0 && diya < advance &&
      ['accept', 'chalu'].includes(booking.status)) {
    return { kisKa: 'advance', rakam: advance - diya };
  }
  if (booking.status === 'done' && kul > diya) {
    return { kisKa: 'baki', rakam: kul - diya };
  }
  return { kisKa: '', rakam: 0 };
}

// Hotel wale DirectUPI ko chahiye wali jankari
function paymentInfo(booking, shop, dena) {
  if (!dena.rakam || !shop || !shop.upiId) {
    return { enabled: false };
  }
  const params = new URLSearchParams({
    pa: shop.upiId,
    pn: shop.upiName || shop.name || 'Payment',
    am: String(dena.rakam),
    cu: 'INR',
    tn: 'Booking ' + booking.bookingNo +
      (dena.kisKa === 'advance' ? ' Advance' : ' Baki')
  });
  const link = 'upi://pay?' + params.toString();
  return {
    enabled: true,
    upiId: shop.upiId,
    upiName: shop.upiName || shop.name || '',
    amount: dena.rakam,
    kisKa: dena.kisKa,
    reference: booking.bookingNo,
    paymentLink: link,
    qrText: link,
    utrRequired: false
  };
}

// =====================================================
// 1. MERE SAARE KAAM (MOBILE SE)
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
        paidAmount: b.paidAmount,
        advanceAmount: b.advanceAmount || 0,
        createdAt: b.createdAt,
        shop: shopMap[String(b.shopId)] || null
      }))
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. EK BOOKING KA HAAL (PATTI YAHI SE CHALEGI)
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
    const booking = await bookingDhundo(req.params.bookingNo, phone);
    if (!booking) {
      return res.status(404).json({
        success: false, error: 'Booking nahi mili, number check karo'
      });
    }

    const shop = await ServiceShop.findById(booking.shopId)
      .select('name phone whatsapp ownerName ownerPhoto logo upiId upiName area type')
      .lean();
    const review = await ServiceReview.findOne({ bookingId: booking._id })
      .select('_id star').lean();

    const rakam = Number(booking.amount || 0);
    const diya = Number(booking.paidAmount || 0);
    const dena = abhiDenaHai(booking);

    res.json({
      success: true,
      data: {
        bookingNo: booking.bookingNo,
        customer: booking.customer,
        status: booking.status,
        type: booking.type,
        shopId: String(booking.shopId),
        chunaKaam: booking.chunaKaam,
        amount: booking.amount,
        paidAmount: booking.paidAmount,
        advanceAmount: booking.advanceAmount || 0,
        advanceHoGaya: !booking.advanceAmount || diya >= booking.advanceAmount,
        paisaBaki: Math.max(0, rakam - diya),
        paisaDiyaBola: !!booking.paisaDiyaBola,
        paisaKisKa: booking.paisaKisKa || '',
        paisaClaimAmount: booking.paisaClaimAmount || 0,
        paisaHoGaya: rakam > 0 && diya >= rakam,
        denaKisKa: dena.kisKa,
        denaRakam: dena.rakam,
        payment: paymentInfo(booking, shop, dena),
        details: booking.details,
        cancelWajah: booking.cancelWajah,
        createdAt: booking.createdAt,
        acceptAt: booking.acceptAt,
        doneAt: booking.doneAt,
        reviewHoGaya: !!review,
        cancelHoSaktaHai: ['new', 'accept'].includes(booking.status),
        shop: shop || null
      }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. BOOKING CANCEL KARO (CUSTOMER)
//    PATCH /api/service-track/:bookingNo/cancel
// =====================================================
router.patch('/:bookingNo/cancel', async (req, res) => {
  try {
    const phone = phoneSaaf(req.body.phone);
    if (phone.length !== 10) {
      return res.status(400).json({
        success: false, error: 'Apna mobile number likho'
      });
    }
    const booking = await bookingDhundo(req.params.bookingNo, phone);
    if (!booking) {
      return res.status(404).json({
        success: false, error: 'Booking nahi mili, number check karo'
      });
    }
    if (booking.status === 'cancel') {
      return res.status(400).json({
        success: false, error: 'Ye booking pehle hi cancel hai'
      });
    }
    if (booking.status === 'done') {
      return res.status(400).json({
        success: false, error: 'Kaam ho chuka hai, cancel nahi hoga'
      });
    }
    if (booking.status === 'chalu') {
      return res.status(400).json({
        success: false,
        error: 'Kaam chalu ho gaya hai, karigar ko call karke bolo'
      });
    }

    booking.status = 'cancel';
    booking.cancelWajah = String(req.body.wajah || '').trim() ||
      'Customer ne cancel kiya';
    booking.cancelAt = new Date();
    await booking.save();

    res.json({
      success: true,
      message: 'Booking cancel ho gayi',
      data: { bookingNo: booking.bookingNo, status: booking.status }
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;