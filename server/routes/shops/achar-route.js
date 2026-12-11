// LOCATION: server/routes/shops/achar-route.js - FULL - V1 - KHALI FILE FIX
// RULE: Achar ka Product / Order / Cart yahan DOBARA nahi likhna.
// Product = World Model se aayega - /api/world-products?shopType=achar-shop
// Order / Checkout = Common se jayega - /api/common/checkout
// Ye file sirf Achar route ko zinda rakhne ke liye hai, taaki server.js me mount fail na ho.

const express = require('express');
const router = express.Router();

// Models - safe require, agar koi model na mile toh bhi server na gire
let WorldProduct = null;
let Shop = null;

try { WorldProduct = require('../../models/WorldProduct'); } catch (e) { WorldProduct = null; }
try { Shop = require('../../models/Shop'); } catch (e) { Shop = null; }

// =====================================================
// 1. HEALTH CHECK - server ko pata chale route zinda hai
// GET /api/shops/achar/health
// =====================================================
router.get('/health', (req, res) => {
  res.json({
    ok: true,
    shopType: 'achar-shop',
    message: 'Achar route OK - Products World Model se, Order Common Checkout se',
    time: new Date().toISOString()
  });
});

// =====================================================
// 2. ACHAR PRODUCTS - World Model se
// GET /api/shops/achar/products?shopId=XXX
// GET /api/shops/achar/products
// Frontend asli me /api/world-products use karta hai, ye sirf backup / direct link ke liye hai
// =====================================================
router.get('/products', async (req, res) => {
  try {
    const shopId = req.query.shopId || req.query.shop_id || '';
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();

    // Agar WorldProduct model hi nahi mila, toh khali list bhejo, crash mat karo
    if (!WorldProduct) {
      return res.json({ success: true, products: [], total: 0, source: 'world-model-missing' });
    }

    const filter = { shopType: 'achar-shop', isActive: { $ne: false } };
    if (shopId) filter.shopId = shopId;
    if (category && category !== 'all') filter.category = category;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const products = await WorldProduct.find(filter).sort({ createdAt: -1 }).limit(200).lean();

    res.json({
      success: true,
      products: products,
      total: products.length,
      source: 'world-model'
    });
  } catch (err) {
    console.error('ACHAR PRODUCTS ERROR:', err);
    res.status(500).json({ success: false, message: 'Achar products load nahi hue', error: err.message });
  }
});

// =====================================================
// 3. SINGLE PRODUCT - World Model se
// GET /api/shops/achar/products/:id
// =====================================================
router.get('/products/:id', async (req, res) => {
  try {
    if (!WorldProduct) {
      return res.status(404).json({ success: false, message: 'Product model nahi mila' });
    }

    const product = await WorldProduct.findOne({
      _id: req.params.id,
      shopType: 'achar-shop'
    }).lean();

    if (!product) {
      return res.status(404).json({ success: false, message: 'Achar product nahi mila' });
    }

    res.json({ success: true, product: product });
  } catch (err) {
    console.error('ACHAR SINGLE PRODUCT ERROR:', err);
    res.status(500).json({ success: false, message: 'Product load nahi hua', error: err.message });
  }
});

// =====================================================
// 4. SHOP INFO - Common Shop se
// GET /api/shops/achar/shop/:shopId
// Logo / Banner / Naam / Address asli me Common Profile se aata hai,
// ye sirf backup ke liye hai taaki purani link na toote
// =====================================================
router.get('/shop/:shopId', async (req, res) => {
  try {
    if (!Shop) {
      return res.json({ success: true, shop: null, source: 'shop-model-missing' });
    }

    const shop = await Shop.findById(req.params.shopId).lean();
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop nahi mili' });
    }

    res.json({ success: true, shop: shop, source: 'common-shop' });
  } catch (err) {
    console.error('ACHAR SHOP INFO ERROR:', err);
    res.status(500).json({ success: false, message: 'Shop info load nahi hui', error: err.message });
  }
});

// =====================================================
// 5. BASE ROUTE - koi seedha /api/shops/achar khole toh
// GET /api/shops/achar
// =====================================================
router.get('/', (req, res) => {
  res.json({
    ok: true,
    shopType: 'achar-shop',
    message: 'Achar Shop API chal rahi hai',
    routes: [
      'GET /api/shops/achar/health',
      'GET /api/shops/achar/products?shopId=XXX',
      'GET /api/shops/achar/products/:id',
      'GET /api/shops/achar/shop/:shopId'
    ],
    note: 'Order / Checkout ke liye Common use karo - /api/common/checkout'
  });
});

module.exports = router;