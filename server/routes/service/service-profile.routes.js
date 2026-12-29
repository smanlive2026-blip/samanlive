// LOCATION: server/routes/service/service-profile.routes.js - V2 - ADVANCE SETTING - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-profile', require('./routes/service/service-profile.routes'));
// Isme hai: pehchan save karna, location, timing, chhutti, area list.
// Photo alag file me hai: service-photo.routes.js
// Service ka dukaan se koi lena dena nahi hai.
// V2: Advance ki setting save hogi, nahi / fix rakam / percent.

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const { ServiceShop } = require('../../models/service/ServiceShop');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}
function listSaaf(v) {
  if (Array.isArray(v)) return v.map(x => String(x).trim()).filter(Boolean);
  return String(v || '').split(',').map(x => x.trim()).filter(Boolean);
}
async function meriDukaan(req, res) {
  const shop = await ServiceShop.findById(req.params.shopId);
  if (!shop) {
    res.status(404).json({ success: false, error: 'Dukaan nahi mili' });
    return null;
  }
  if (String(shop.ownerId) !== String(req.userId)) {
    res.status(403).json({ success: false, error: 'Ye tumhari dukaan nahi hai' });
    return null;
  }
  return shop;
}

// =====================================================
// 1. PEHCHAN SAVE KARO
//    PUT /api/service-profile/:shopId
//    Jo bhejoge wahi badlega, baki waisa hi rahega
// =====================================================
router.put('/:shopId', authenticateToken, async (req, res) => {
  try {
    const shop = await meriDukaan(req, res);
    if (!shop) return;
    const b = req.body || {};

    ['name', 'ownerName', 'area', 'city', 'address', 'about',
     'gstNumber', 'upiId', 'upiName', 'rateNote', 'openNote',
     'locationNaam'].forEach(k => {
      if (b[k] !== undefined) shop[k] = String(b[k]).trim();
    });

    if (b.phone) shop.phone = phoneSaaf(b.phone);
    if (b.whatsapp !== undefined) shop.whatsapp = phoneSaaf(b.whatsapp);
    if (b.rate !== undefined) shop.rate = Number(b.rate || 0);
    if (b.visitCharge !== undefined) shop.visitCharge = Number(b.visitCharge || 0);
    if (b.experienceSaal !== undefined) {
      shop.experienceSaal = Math.max(0, Number(b.experienceSaal || 0));
    }
    if (b.rangeKm !== undefined) {
      shop.rangeKm = Math.min(100, Math.max(1, Number(b.rangeKm || 5)));
    }
    if (b.bhasha !== undefined) shop.bhasha = listSaaf(b.bhasha);
    if (b.areas !== undefined) shop.areas = listSaaf(b.areas);
    if (b.pincodes !== undefined) shop.pincodes = listSaaf(b.pincodes);
    if (b.gharAataHai !== undefined) shop.gharAataHai = !!b.gharAataHai;
    if (b.dukaanParAanaPadega !== undefined) {
      shop.dukaanParAanaPadega = !!b.dukaanParAanaPadega;
    }
    if (b.open !== undefined) shop.open = !!b.open;

    // Advance ki setting: nahi / fix rakam / percent
    if (b.advanceType !== undefined &&
        ['nahi', 'fix', 'percent'].includes(b.advanceType)) {
      shop.advanceType = b.advanceType;
    }
    if (b.advanceValue !== undefined) {
      let value = Math.max(0, Number(b.advanceValue || 0));
      if (shop.advanceType === 'percent') value = Math.min(100, value);
      shop.advanceValue = value;
    }
    if (shop.advanceType === 'nahi') shop.advanceValue = 0;

    await shop.save();
    res.json({ success: true, message: 'Save ho gaya', data: shop });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. LOCATION SET KARO
//    PUT /api/service-profile/:shopId/location
//    Body: { lat, lng, locationNaam, rangeKm }
// =====================================================
router.put('/:shopId/location', authenticateToken, async (req, res) => {
  try {
    const shop = await meriDukaan(req, res);
    if (!shop) return;
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);
    if (!lat || !lng) {
      return res.status(400).json({
        success: false, error: 'Location nahi mili, GPS chalu karke try karo'
      });
    }
    shop.location = { type: 'Point', coordinates: [lng, lat] };
    if (req.body.locationNaam !== undefined) {
      shop.locationNaam = String(req.body.locationNaam).trim();
    }
    if (req.body.rangeKm !== undefined) {
      shop.rangeKm = Math.min(100, Math.max(1, Number(req.body.rangeKm || 5)));
    }
    await shop.save();
    res.json({
      success: true, message: 'Location set ho gayi',
      data: { location: shop.location, rangeKm: shop.rangeKm }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. TIMING AUR CHHUTTI
//    PUT /api/service-profile/:shopId/timing
//    Body: { timing: { mon:{band,open,close}, ... },
//            chhuttiTareekh: ['2026-01-26'] }
// =====================================================
router.put('/:shopId/timing', authenticateToken, async (req, res) => {
  try {
    const shop = await meriDukaan(req, res);
    if (!shop) return;
    const din = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const t = req.body.timing || {};
    din.forEach(d => {
      if (!t[d]) return;
      shop.timing[d] = {
        band: !!t[d].band,
        open: String(t[d].open || '09:00'),
        close: String(t[d].close || '21:00')
      };
    });
    if (req.body.chhuttiTareekh !== undefined) {
      shop.chhuttiTareekh = listSaaf(req.body.chhuttiTareekh);
    }
    await shop.save();
    res.json({
      success: true, message: 'Timing save ho gayi',
      data: { timing: shop.timing, chhuttiTareekh: shop.chhuttiTareekh,
              abhiKhulaHai: shop.abhiKhulaHai() }
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. PAAS WALE DHUNDO (PUBLIC)
//    GET /api/service-profile/paas?type=plumber&lat=..&lng=..&km=10
//    Paas wala pehle, band wala peeche
// =====================================================
router.get('/paas/list', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const km = Math.min(100, Math.max(1, Number(req.query.km || 10)));
    const q = { status: 'active' };
    if (req.query.type) q.type = req.query.type;
    if (req.query.category) q.category = req.query.category;
    if (req.query.city) q.city = new RegExp(req.query.city, 'i');
    if (req.query.search) q.name = new RegExp(req.query.search, 'i');

    let list = await ServiceShop.find(q).limit(200);
    list = list.map(shop => {
      const o = shop.toObject();
      o.dooriKm = (lat && lng) ? shop.dooriKm(lng, lat) : null;
      o.abhiKhulaHai = shop.abhiKhulaHai();
      o.verified = shop.verification && shop.verification.status === 'active';
      delete o.verification;
      return o;
    });

    if (lat && lng) {
      list = list.filter(o => o.dooriKm === null || o.dooriKm <= km);
      list.sort((a, b) => {
        if (a.abhiKhulaHai !== b.abhiKhulaHai) return a.abhiKhulaHai ? -1 : 1;
        return (a.dooriKm ?? 999) - (b.dooriKm ?? 999);
      });
    }
    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

module.exports = router;