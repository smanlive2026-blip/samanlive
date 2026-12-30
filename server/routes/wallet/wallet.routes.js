// LOCATION: server/routes/wallet/wallet.routes.js - V1 - WALLET RASTA - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/wallet', require('./routes/wallet/wallet.routes'));
// Apna wallet hi dikhega, dusre ka nahi. Yahi purane wale ki gadbad thi.

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const Wallet = require('../../models/wallet/Wallet');
const WalletEntry = require('../../models/wallet/WalletEntry');
const paisa = require('../../utils/wallet');

const KAM_SE_KAM_PAYOUT = 100;

function galti(res, err) {
  console.error(err);
  res.status(400).json({ success: false, error: err.message });
}

// Ye wallet is bande ka hai ya nahi
async function apnaHai(req, ownerType, ownerId) {
  const me = String(req.userId || (req.user && req.user._id) || '');
  if (!me) return false;
  if (ownerType === 'customer') return me === String(ownerId);

  try {
    if (ownerType === 'service') {
      const { ServiceShop } = require('../../models/service/ServiceShop');
      const shop = await ServiceShop.findById(ownerId).select('ownerId').lean();
      return shop && String(shop.ownerId) === me;
    }
    if (ownerType === 'delivery') {
      const DeliveryBoy = require('../../models/delivery/DeliveryBoy');
      const boy = await DeliveryBoy.findById(ownerId).select('ownerId').lean();
      return boy && String(boy.ownerId) === me;
    }
    if (ownerType === 'shop' || ownerType === 'hotel') {
      const Shop = require('../../models/Shop');
      const shop = await Shop.findById(ownerId).select('ownerId userId').lean();
      return shop && (String(shop.ownerId) === me || String(shop.userId) === me);
    }
  } catch (e) { return false; }
  return false;
}

async function checkKaro(req, res) {
  const ownerType = String(req.query.ownerType || req.body.ownerType || 'customer');
  const ownerId = String(req.query.ownerId || req.body.ownerId ||
    req.userId || (req.user && req.user._id) || '');
  if (!ownerId) {
    res.status(400).json({ success: false, error: 'Wallet kiska hai ye batao' });
    return null;
  }
  if (!(await apnaHai(req, ownerType, ownerId))) {
    res.status(403).json({ success: false, error: 'Ye wallet tumhara nahi hai' });
    return null;
  }
  return { ownerType, ownerId };
}

// =====================================================
// 1. MERA WALLET
//    GET /api/wallet/my?ownerType=service&ownerId=...
//    Customer ke liye kuch mat bhejo, apna khud aayega
// =====================================================
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const kiska = await checkKaro(req, res);
    if (!kiska) return;

    const w = await paisa.walletLaao(kiska.ownerType, kiska.ownerId);
    const list = await paisa.hisaab(kiska.ownerType, kiska.ownerId, 50);

    res.json({
      success: true,
      data: {
        ownerType: w.ownerType,
        balance: w.balance,
        holdBalance: w.holdBalance,
        totalAaya: w.totalAaya,
        totalGaya: w.totalGaya,
        totalPayout: w.totalPayout,
        upiId: w.upiId,
        kamSeKamPayout: KAM_SE_KAM_PAYOUT,
        hisaab: list
      }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. PAYOUT KE LIYE UPI LAGAO
//    PUT /api/wallet/upi  { ownerType, ownerId, upiId, upiName }
// =====================================================
router.put('/upi', authenticateToken, async (req, res) => {
  try {
    const kiska = await checkKaro(req, res);
    if (!kiska) return;

    const upiId = String(req.body.upiId || '').trim();
    if (!upiId.includes('@')) {
      return res.status(400).json({ success: false, error: 'Sahi UPI ID likho' });
    }
    const w = await paisa.walletLaao(kiska.ownerType, kiska.ownerId);
    w.upiId = upiId;
    w.upiName = String(req.body.upiName || '').trim();
    await w.save();

    res.json({ success: true, message: 'UPI lag gayi', upiId: w.upiId });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. PAISA NIKALNA HAI
//    POST /api/wallet/payout  { ownerType, ownerId, amount }
//    Paisa turant kat jayega, admin bhejne par pakka hoga.
//    Admin mana kare to wapas aa jayega.
// =====================================================
router.post('/payout', authenticateToken, async (req, res) => {
  try {
    const kiska = await checkKaro(req, res);
    if (!kiska) return;

    const amount = Number(req.body.amount || 0);
    if (amount < KAM_SE_KAM_PAYOUT) {
      return res.status(400).json({
        success: false,
        error: 'Kam se kam ₹' + KAM_SE_KAM_PAYOUT + ' nikal sakta hai'
      });
    }
    const w = await paisa.walletLaao(kiska.ownerType, kiska.ownerId);
    if (!w.upiId) {
      return res.status(400).json({
        success: false, error: 'Pehle apni UPI ID lagao'
      });
    }

    const natija = await paisa.paisaKaato({
      ownerType: kiska.ownerType, ownerId: kiska.ownerId,
      amount, reason: 'payout',
      title: 'Paisa nikalna hai',
      note: 'UPI: ' + w.upiId,
      sourceType: 'admin'
    });
    // Admin ke bhejne tak pending rahega
    await WalletEntry.findByIdAndUpdate(natija.entry._id, { status: 'pending' });
    await Wallet.findByIdAndUpdate(w._id, { $inc: { totalPayout: amount } });

    res.json({
      success: true,
      message: '₹' + amount + ' nikalne ki baat pahuch gayi, jald bhej denge',
      balance: natija.wallet.balance
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. ADMIN: PAYOUT KI LIST
//    GET /api/wallet/admin/payout
// =====================================================
router.get('/admin/payout', authenticateToken, async (req, res) => {
  try {
    const list = await WalletEntry.find({ reason: 'payout', status: 'pending' })
      .sort({ createdAt: 1 }).lean();
    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. ADMIN: PAISA BHEJ DIYA
//    PATCH /api/wallet/admin/payout/:id/bhej-diya
// =====================================================
router.patch('/admin/payout/:id/bhej-diya', authenticateToken, async (req, res) => {
  try {
    const entry = await WalletEntry.findById(req.params.id);
    if (!entry || entry.status !== 'pending') {
      return res.status(404).json({ success: false, error: 'Payout nahi mila' });
    }
    entry.status = 'pakka';
    entry.note = entry.note + ' • Bhej diya ' +
      new Date().toLocaleDateString('hi-IN');
    await entry.save();
    res.json({ success: true, message: 'Payout pakka ho gaya' });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 6. ADMIN: PAYOUT MANA, PAISA WAPAS
//    PATCH /api/wallet/admin/payout/:id/mana
// =====================================================
router.patch('/admin/payout/:id/mana', authenticateToken, async (req, res) => {
  try {
    const entry = await WalletEntry.findById(req.params.id);
    if (!entry || entry.status !== 'pending') {
      return res.status(404).json({ success: false, error: 'Payout nahi mila' });
    }
    entry.status = 'cancel';
    await entry.save();

    await paisa.paisaJodo({
      ownerType: entry.ownerType, ownerId: entry.ownerId,
      amount: entry.amount, reason: 'refund',
      title: 'Payout nahi hua, paisa wapas',
      note: String(req.body.wajah || ''),
      sourceType: 'admin',
      chabi: 'payout-wapas:' + entry._id
    });
    await Wallet.findByIdAndUpdate(entry.walletId,
      { $inc: { totalPayout: -entry.amount } });

    res.json({ success: true, message: 'Paisa wallet me wapas aa gaya' });
  } catch (err) { galti(res, err); }
});

module.exports = router;