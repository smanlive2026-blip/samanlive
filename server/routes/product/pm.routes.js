// LOCATION: server/routes/product/pm.routes.js - V1 - PM KA RASTA - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/pm', require('./routes/product/pm.routes'));
// PM ka kaam: company jodo, product chadhao, apne product ka haal dekho.

const express = require('express');
const router = express.Router();
const Company = require('../../models/product/Company');
const ProductPool = require('../../models/ProductPool');
const ProductManager = require('../../models/ProductManager');

function galti(res, err) {
  console.error(err);
  res.status(400).json({ success: false, error: err.message });
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}
async function pmCheck(req, res) {
  const pmId = req.body.productManagerId || req.query.pmId ||
    req.params.pmId;
  if (!pmId) {
    res.status(400).json({ success: false, error: 'PM kaun hai ye batao' });
    return null;
  }
  const pm = await ProductManager.findById(pmId).select('_id name').lean();
  if (!pm) {
    res.status(404).json({ success: false, error: 'Product Manager nahi mila' });
    return null;
  }
  return pm;
}

// =====================================================
// 1. COMPANY JODO
//    POST /api/pm/company
// =====================================================
router.post('/company', async (req, res) => {
  try {
    const pm = await pmCheck(req, res);
    if (!pm) return;
    const b = req.body;
    if (!String(b.name || '').trim()) {
      return res.status(400).json({
        success: false, error: 'Company ka naam likho'
      });
    }
    const company = await Company.create({
      productManagerId: pm._id,
      name: b.name,
      brand: b.brand || '',
      kyaBanatiHai: b.kyaBanatiHai || '',
      contactName: b.contactName || '',
      contactPhone: phoneSaaf(b.contactPhone),
      contactWhatsapp: phoneSaaf(b.contactWhatsapp || b.contactPhone),
      city: b.city || '',
      address: b.address || '',
      gst: b.gst || '',
      paisaKitneDinMe: Number(b.paisaKitneDinMe || 0),
      samanKitneDinMe: Number(b.samanKitneDinMe || 0),
      kamSeKamOrder: Number(b.kamSeKamOrder || 0),
      note: b.note || ''
    });
    res.json({
      success: true,
      message: company.name + ' jud gayi',
      data: company
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false, error: 'Ye company pehle se judi hai'
      });
    }
    galti(res, err);
  }
});

// =====================================================
// 2. MERI COMPANY KI LIST
//    GET /api/pm/company?pmId=...
// =====================================================
router.get('/company', async (req, res) => {
  try {
    const pm = await pmCheck(req, res);
    if (!pm) return;
    const list = await Company.find({
      productManagerId: pm._id, band: false
    }).sort({ createdAt: -1 }).lean();

    // Har company ke kitne product chadhaye
    const ginti = await ProductPool.aggregate([
      { $match: { productManagerId: pm._id } },
      { $group: { _id: '$companyId', total: { $sum: 1 } } }
    ]);
    const map = {};
    ginti.forEach(g => { map[String(g._id)] = g.total; });
    list.forEach(c => { c.productGinti = map[String(c._id)] || 0; });

    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. PRODUCT CHADHAO
//    POST /api/pm/product
//    Chadte hi executive ke paas jayega, status pending
// =====================================================
router.post('/product', async (req, res) => {
  try {
    const pm = await pmCheck(req, res);
    if (!pm) return;
    const b = req.body;

    if (!String(b.name || '').trim()) {
      return res.status(400).json({
        success: false, error: 'Product ka naam likho'
      });
    }
    if (!Number(b.basePrice)) {
      return res.status(400).json({
        success: false, error: 'Company ka daam likho'
      });
    }
    if (!b.companyId) {
      return res.status(400).json({
        success: false, error: 'Pehle company chuno, nahi hai to jodo'
      });
    }
    const company = await Company.findOne({
      _id: b.companyId, productManagerId: pm._id
    }).lean();
    if (!company) {
      return res.status(404).json({
        success: false, error: 'Ye company tumhari list me nahi hai'
      });
    }

    const product = await ProductPool.create({
      productManagerId: pm._id,
      companyId: company._id,
      companyName: company.name,
      brand: b.brand || company.brand || '',
      name: b.name,
      description: b.description || '',
      category: b.category || 'General',
      images: b.images || (b.thumbnail ? [b.thumbnail] : []),
      thumbnail: b.thumbnail || '',
      capacity: b.capacity || '',
      capacityValue: Number(b.capacityValue || 0),
      unit: b.unit || 'piece',
      basePrice: Number(b.basePrice),
      mrp: Number(b.mrp || 0),
      suggestedPrice: Number(b.suggestedPrice || 0) || undefined,
      stock: Number(b.stock || b.companyStock || 1),
      companyStock: Number(b.companyStock || 0),
      kamSeKamOrder: Number(b.kamSeKamOrder || 1),
      expiryDate: b.expiryDate || undefined,
      shopType: b.shopType || '',
      areaTags: b.areaTags || [],
      status: 'pending'
    });

    res.json({
      success: true,
      message: 'Product chadh gaya, executive dekhega',
      data: product
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. MERE PRODUCT AUR UNKA HAAL
//    GET /api/pm/product?pmId=...
// =====================================================
router.get('/product', async (req, res) => {
  try {
    const pm = await pmCheck(req, res);
    if (!pm) return;
    const list = await ProductPool.find({ productManagerId: pm._id })
      .sort({ createdAt: -1 }).lean();

    const haal = {
      pending: 0, approved: 0, area_set: 0,
      assigned: 0, rejected: 0, sold_out: 0
    };
    list.forEach(p => { if (haal[p.status] !== undefined) haal[p.status]++; });

    res.json({ success: true, total: list.length, haal, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. PRODUCT THEEK KARO
//    Sirf pending wala badlega, approve ke baad daam nahi badlega
//    PUT /api/pm/product/:id
// =====================================================
router.put('/product/:id', async (req, res) => {
  try {
    const pm = await pmCheck(req, res);
    if (!pm) return;
    const product = await ProductPool.findOne({
      _id: req.params.id, productManagerId: pm._id
    });
    if (!product) {
      return res.status(404).json({
        success: false, error: 'Product nahi mila'
      });
    }
    if (product.status !== 'pending' && product.status !== 'rejected') {
      return res.status(400).json({
        success: false,
        error: 'Approve ho gaya hai, ab daam nahi badlega'
      });
    }
    const b = req.body;
    ['name', 'description', 'category', 'capacity', 'unit',
     'shopType', 'thumbnail'].forEach(k => {
      if (b[k] !== undefined) product[k] = b[k];
    });
    ['basePrice', 'mrp', 'suggestedPrice', 'stock',
     'companyStock', 'kamSeKamOrder', 'capacityValue'].forEach(k => {
      if (b[k] !== undefined) product[k] = Number(b[k]);
    });
    if (b.expiryDate) product.expiryDate = b.expiryDate;
    // Reject wala theek karke dobara bheja to pending ho jayega
    product.status = 'pending';
    product.rejectionReason = '';
    await product.save();

    res.json({
      success: true,
      message: 'Theek ho gaya, executive dobara dekhega',
      data: product
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;