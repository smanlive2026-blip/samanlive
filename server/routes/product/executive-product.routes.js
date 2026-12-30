// LOCATION: server/routes/product/executive-product.routes.js - V1 - EXECUTIVE FAISLA - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/executive-product', require('./routes/product/executive-product.routes'));
// Executive ka kaam: tulna karo, sasta chuno, daam pakka karo, area tay karo.
// Dukaan me lagana area manager ka kaam hai, yahan nahi hoga.

const express = require('express');
const router = express.Router();
const ProductPool = require('../../models/ProductPool');

function galti(res, err) {
  console.error(err);
  res.status(400).json({ success: false, error: err.message });
}

// =====================================================
// 1. DEKHNA BAKI PRODUCT, TULNA KE SAATH
//    GET /api/executive-product/pending
//    Ek hi naam ke product ek saath aayenge, sasta upar
// =====================================================
router.get('/pending', async (req, res) => {
  try {
    const list = await ProductPool.find({ status: 'pending' })
      .populate('productManagerId', 'name phone')
      .sort({ basePrice: 1 }).lean();

    // Naam ke hisaab se samooh banao, tulna asaan ho
    const samooh = {};
    list.forEach(p => {
      const chabi = String(p.name || '').toLowerCase().trim();
      if (!samooh[chabi]) samooh[chabi] = [];
      samooh[chabi].push(p);
    });
    const groups = Object.keys(samooh).map(naam => ({
      naam,
      kitne: samooh[naam].length,
      sabseSasta: samooh[naam][0].basePrice,
      product: samooh[naam]
    }));

    res.json({ success: true, total: list.length, groups, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. SAB PRODUCT KA HAAL
//    GET /api/executive-product/all?status=approved
// =====================================================
router.get('/all', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const list = await ProductPool.find(filter)
      .populate('productManagerId', 'name phone')
      .sort({ createdAt: -1 }).limit(200).lean();

    const haal = {
      pending: 0, approved: 0, area_set: 0,
      assigned: 0, rejected: 0, sold_out: 0
    };
    const sab = await ProductPool.find({}).select('status').lean();
    sab.forEach(p => { if (haal[p.status] !== undefined) haal[p.status]++; });

    res.json({ success: true, total: list.length, haal, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. APPROVE KARO, DAAM PAKKA KARO
//    PATCH /api/executive-product/:id/approve
//    Body: { finalPrice, shopPrice, note }
//    finalPrice = customer ko kitne me milega
//    shopPrice  = dukaan ko kitne me jayega
// =====================================================
router.patch('/:id/approve', async (req, res) => {
  try {
    const product = await ProductPool.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false, error: 'Product nahi mila'
      });
    }
    const finalPrice = Number(req.body.finalPrice || 0);
    const shopPrice = Number(req.body.shopPrice || 0);
    if (!finalPrice) {
      return res.status(400).json({
        success: false, error: 'Customer ka daam pakka karo'
      });
    }
    if (finalPrice <= product.basePrice) {
      return res.status(400).json({
        success: false,
        error: 'Customer ka daam company daam ₹' + product.basePrice +
          ' se zyada hona chahiye, warna ghata hoga'
      });
    }
    if (shopPrice && (shopPrice <= product.basePrice ||
        shopPrice >= finalPrice)) {
      return res.status(400).json({
        success: false,
        error: 'Dukaan ka daam company daam aur customer daam ke beech hona chahiye'
      });
    }

    product.finalPrice = finalPrice;
    // Dukaan ka daam nahi diya to beech ka aadha dukaan ko
    product.shopPrice = shopPrice ||
      Math.round((product.basePrice + finalPrice) / 2);
    product.executiveNote = String(req.body.note || '').trim();
    product.rejectionReason = '';
    product.status = 'approved';
    await product.save();

    res.json({
      success: true,
      message: 'Approve ho gaya. Company ₹' + product.basePrice +
        ' → Dukaan ₹' + product.shopPrice +
        ' → Customer ₹' + product.finalPrice,
      data: product
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. REJECT KARO, WAJAH ZAROOR LIKHO
//    PATCH /api/executive-product/:id/reject
//    Body: { wajah }
// =====================================================
router.patch('/:id/reject', async (req, res) => {
  try {
    const wajah = String(req.body.wajah || '').trim();
    if (!wajah) {
      return res.status(400).json({
        success: false,
        error: 'Wajah likho, bina wajah PM seekhega kaise'
      });
    }
    const product = await ProductPool.findByIdAndUpdate(req.params.id, {
      status: 'rejected', rejectionReason: wajah
    }, { new: true });
    if (!product) {
      return res.status(404).json({
        success: false, error: 'Product nahi mila'
      });
    }
    res.json({
      success: true,
      message: 'Reject ho gaya, PM ko wajah dikhegi',
      data: product
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. AREA TAY KARO, AREA MANAGER KO BHEJO
//    PATCH /api/executive-product/:id/area
//    Body: { areaName, areaManagerId, kitna }
// =====================================================
router.patch('/:id/area', async (req, res) => {
  try {
    const product = await ProductPool.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false, error: 'Product nahi mila'
      });
    }
    if (product.status !== 'approved' && product.status !== 'area_set') {
      return res.status(400).json({
        success: false, error: 'Pehle approve karo, phir area tay hoga'
      });
    }
    const areaName = String(req.body.areaName || '').trim();
    if (!areaName) {
      return res.status(400).json({
        success: false, error: 'Area ka naam likho'
      });
    }
    product.assignedTo = {
      areaManagerId: req.body.areaManagerId || undefined,
      areaName,
      shopType: product.shopType || ''
    };
    if (Number(req.body.kitna)) {
      product.stock = Number(req.body.kitna);
    }
    product.status = 'area_set';
    await product.save();

    res.json({
      success: true,
      message: areaName + ' area me jayega, area manager dukaanon me baantega',
      data: product
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;