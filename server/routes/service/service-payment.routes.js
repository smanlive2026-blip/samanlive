// LOCATION: server/routes/service/service-payment.routes.js - V3 - WALLET HISAAB - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-payment', require('./routes/service/service-payment.routes'));
// V2: Advance pehle, baki baad me.
// V3: Paisa pakka hote hi wallet me hisaab jud jayega.
//     Paisa seedha karigar ki UPI par gaya hai, isliye balance nahi badhega,
//     warna payout se dohra paisa mil jayega. Sirf record banta hai.

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const { ServiceShop, ServiceBooking } =
  require('../../models/service/ServiceShop');
const WalletEntry = require('../../models/wallet/WalletEntry');
const paisa = require('../../utils/wallet');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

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

// Wallet me hisaab likho. Balance nahi badhega, paisa pehle hi mil chuka hai.
async function walletHisaab(booking, shop, aaya, kisKa) {
  try {
    const w = await paisa.walletLaao('service', booking.shopId, {
      ownerName: shop.name || '', phone: shop.phone || '',
      upiId: shop.upiId || '', upiName: shop.upiName || ''
    });
    await WalletEntry.create({
      walletId: w._id,
      ownerType: 'service',
      ownerId: booking.shopId,
      type: 'credit',
      amount: aaya,
      reason: kisKa === 'advance' ? 'advance' : 'baki',
      title: kisKa === 'advance' ? 'Advance mila' : 'Baki paisa mila',
      note: 'Customer ne seedha tumhari UPI par diya',
      sourceType: 'service',
      sourceId: String(booking._id),
      sourceNo: booking.bookingNo,
      balanceAfter: w.balance,
      holdAfter: w.holdBalance,
      chabi: 'service:' + booking.bookingNo + ':' + kisKa + ':' +
        booking.paidAmount
    });
    // Kul aaya wala hisaab badha do, balance nahi
    const Wallet = require('../../models/wallet/Wallet');
    await Wallet.findByIdAndUpdate(w._id, { $inc: { totalAaya: aaya } });
  } catch (e) {
    // Wallet fail ho to paisa pakka hona nahi rukega
    console.log('Wallet hisaab warn:', e.message);
  }
}

// =====================================================
// 1. CUSTOMER: PAISA DE DIYA
// =====================================================
router.patch('/:bookingNo/diya', async (req, res) => {
  try {
    const phone = phoneSaaf(req.body.phone);
    if (phone.length !== 10) {
      return res.status(400).json({
        success: false, error: 'Apna mobile number likho'
      });
    }
    const booking = await ServiceBooking.findOne({
      bookingNo: String(req.params.bookingNo).trim().toUpperCase()
    });
    if (!booking || phoneSaaf(booking.phone) !== phone) {
      return res.status(404).json({
        success: false, error: 'Booking nahi mili'
      });
    }

    const dena = abhiDenaHai(booking);
    if (!dena.rakam) {
      return res.status(400).json({
        success: false,
        error: booking.status === 'new'
          ? 'Karigar ke pakka karne ke baad paisa do'
          : 'Abhi koi paisa dena nahi hai'
      });
    }

    booking.paisaDiyaBola = true;
    booking.paisaDiyaAt = new Date();
    booking.paisaKisKa = dena.kisKa;
    booking.paisaClaimAmount = dena.rakam;
    booking.paisaUtr = String(req.body.utr || '').trim();
    await booking.save();

    res.json({
      success: true,
      message: dena.kisKa === 'advance'
        ? 'Advance ki khabar bhej di, karigar check karke pakka karega'
        : 'Karigar ko khabar bhej di, wo check karke pakka karega'
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. KARIGAR: PAISA MIL GAYA, PAKKA
// =====================================================
router.patch('/booking/:bookingId/pakka', authenticateToken, async (req, res) => {
  try {
    const booking = await ServiceBooking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking nahi mili' });
    }
    const shop = await ServiceShop.findById(booking.shopId);
    if (!shop || String(shop.ownerId) !== String(req.userId)) {
      return res.status(403).json({
        success: false, error: 'Ye tumhari dukaan ki booking nahi hai'
      });
    }

    const aaya = Number(req.body.amount) > 0
      ? Number(req.body.amount)
      : Number(booking.paisaClaimAmount || 0);
    if (!aaya) {
      return res.status(400).json({
        success: false, error: 'Kitna paisa aaya, wo likho'
      });
    }
    const kisKa = booking.paisaKisKa ||
      (booking.status === 'done' ? 'baki' : 'advance');

    booking.paidAmount = Number(booking.paidAmount || 0) + aaya;
    if (booking.amount > 0) {
      booking.paidAmount = Math.min(booking.paidAmount, booking.amount);
    }
    booking.paisaDiyaBola = false;
    booking.paisaKisKa = '';
    booking.paisaClaimAmount = 0;
    booking.paisaUtr = '';
    booking.paisaPakkaAt = new Date();
    await booking.save();

    await walletHisaab(booking, shop, aaya, kisKa);

    res.json({
      success: true, message: 'Paisa hisaab me jud gaya',
      data: { paidAmount: booking.paidAmount }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. KARIGAR: PAISA NAHI AAYA
// =====================================================
router.patch('/booking/:bookingId/nahi-aaya', authenticateToken, async (req, res) => {
  try {
    const booking = await ServiceBooking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking nahi mili' });
    }
    const shop = await ServiceShop.findById(booking.shopId);
    if (!shop || String(shop.ownerId) !== String(req.userId)) {
      return res.status(403).json({
        success: false, error: 'Ye tumhari dukaan ki booking nahi hai'
      });
    }
    booking.paisaDiyaBola = false;
    booking.paisaKisKa = '';
    booking.paisaClaimAmount = 0;
    await booking.save();
    res.json({
      success: true,
      message: 'Theek hai, customer ko call karke bolo paisa nahi aaya'
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. KARIGAR KA HISAAB
// =====================================================
router.get('/hisaab/:shopId', authenticateToken, async (req, res) => {
  try {
    const shop = await ServiceShop.findById(req.params.shopId);
    if (!shop || String(shop.ownerId) !== String(req.userId)) {
      return res.status(403).json({
        success: false, error: 'Ye tumhari dukaan nahi hai'
      });
    }
    const list = await ServiceBooking.find({ shopId: req.params.shopId })
      .sort({ createdAt: -1 }).lean();
    const done = list.filter(b => b.status === 'done');

    const kulKaam = done.reduce((a, b) => a + Number(b.amount || 0), 0);
    const kulAaya = list.reduce((a, b) => a + Number(b.paidAmount || 0), 0);
    const checkBaki = list.filter(b => b.paisaDiyaBola);

    res.json({
      success: true,
      kulKaam, kulAaya, baki: Math.max(0, kulKaam - kulAaya),
      checkBaki: checkBaki.map(b => ({
        _id: b._id, bookingNo: b.bookingNo, customer: b.customer,
        phone: b.phone, amount: b.paisaClaimAmount || b.amount,
        kisKa: b.paisaKisKa || '', utr: b.paisaUtr || '',
        paisaDiyaAt: b.paisaDiyaAt
      })),
      bakiList: done
        .filter(b => Number(b.paidAmount || 0) < Number(b.amount || 0) && !b.paisaDiyaBola)
        .map(b => ({
          _id: b._id, bookingNo: b.bookingNo, customer: b.customer,
          phone: b.phone, amount: b.amount,
          baki: Number(b.amount || 0) - Number(b.paidAmount || 0)
        }))
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;