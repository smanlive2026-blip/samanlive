// LOCATION: server/routes/hybrid-link.routes.js
// V1 - DUKAAN AUR SERVICE KO JODNA - FULL CODE
// server.js me line: app.use('/api/hybrid', require('./routes/hybrid-link.routes'));

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticateToken } = require('../middleware/authenticateToken');
const Shop = require('../models/Shop');
const { ServiceShop } = require('../models/service/ServiceShop');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}
function sahiId(id) {
  return mongoose.Types.ObjectId.isValid(String(id || ''));
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

// Dono taraf taar pakki karo
async function jodo(shop, service) {
  if (!shop || !service) return;
  let badla = false;
  if (String(shop.serviceShopId || '') !== String(service._id)) {
    shop.serviceShopId = service._id;
    shop.kaamKartaHai = true;
    badla = true;
  }
  if (badla) await shop.save();

  if (String(service.shopId || '') !== String(shop._id)) {
    service.shopId = shop._id;
    service.hybridType = shop.shopType || shop.serviceType || '';
    await service.save();
  }
}

function jawab(res, shop, service) {
  res.json({
    success: true,
    judaHai: !!(shop && service),
    shopId: shop ? shop._id : null,
    serviceId: service ? service._id : null,
    type: (shop && (shop.shopType || shop.serviceType)) ||
          (service && service.hybridType) || '',
    dashboard: shop
      ? '/shop-templates/common/hybrid/dashboard.html?type=' +
        (shop.shopType || shop.serviceType || '') +
        '&shopId=' + shop._id +
        (service ? '&serviceId=' + service._id : '')
      : null,
    serviceDashboard: service
      ? '/service/dashboard.html?type=' + service.type +
        '&shopId=' + service._id
      : null,
    customerView: shop
      ? '/shop-templates/common/hybrid/customer-view.html?type=' +
        (shop.shopType || shop.serviceType || '') +
        '&shopId=' + shop._id +
        (service ? '&serviceId=' + service._id : '')
      : null
  });
}

// 1. Dukaan se service dhundo, phone se apne aap jud jayegi
router.get('/shop/:shopId', async (req, res) => {
  try {
    if (!sahiId(req.params.shopId))
      return res.status(400).json({ success: false, error: 'Shop ID galat hai' });

    const shop = await Shop.findById(req.params.shopId);
    if (!shop)
      return res.status(404).json({ success: false, error: 'Dukaan nahi mili' });

    let service = null;
    if (shop.serviceShopId)
      service = await ServiceShop.findById(shop.serviceShopId);

    if (!service) {
      const phone = phoneSaaf(shop.phone || shop.ownerPhone);
      if (phone.length === 10)
        service = await ServiceShop.findOne({ phone });
    }
    if (!service && shop.ownerId)
      service = await ServiceShop.findOne({ ownerId: shop.ownerId });

    if (service) await jodo(shop, service);
    jawab(res, shop, service);
  } catch (err) { galti(res, err); }
});

// 2. Service se dukaan dhundo
router.get('/service/:serviceId', async (req, res) => {
  try {
    if (!sahiId(req.params.serviceId))
      return res.status(400).json({ success: false, error: 'Service ID galat hai' });

    const service = await ServiceShop.findById(req.params.serviceId);
    if (!service)
      return res.status(404).json({ success: false, error: 'Service nahi mili' });

    let shop = null;
    if (service.shopId) shop = await Shop.findById(service.shopId);
    if (!shop && service.phone)
      shop = await Shop.findOne({ phone: phoneSaaf(service.phone) });
    if (!shop && service.ownerId)
      shop = await Shop.findOne({ ownerId: service.ownerId });

    if (shop) await jodo(shop, service);
    jawab(res, shop, service);
  } catch (err) { galti(res, err); }
});

// 3. Haath se jodo, jab phone alag alag ho
router.post('/link', authenticateToken, async (req, res) => {
  try {
    const { shopId, serviceId } = req.body;
    if (!sahiId(shopId) || !sahiId(serviceId))
      return res.status(400).json({
        success: false, error: 'shopId aur serviceId dono chahiye' });

    const shop = await Shop.findById(shopId);
    const service = await ServiceShop.findById(serviceId);
    if (!shop || !service)
      return res.status(404).json({
        success: false, error: 'Dukaan ya service nahi mili' });

    await jodo(shop, service);
    jawab(res, shop, service);
  } catch (err) { galti(res, err); }
});

// 4. Taar todo
router.post('/unlink', authenticateToken, async (req, res) => {
  try {
    const { shopId, serviceId } = req.body;
    if (sahiId(shopId))
      await Shop.findByIdAndUpdate(shopId,
        { serviceShopId: null, kaamKartaHai: false });
    if (sahiId(serviceId))
      await ServiceShop.findByIdAndUpdate(serviceId,
        { shopId: null, hybridType: '' });
    res.json({ success: true, message: 'Taar tod di' });
  } catch (err) { galti(res, err); }
});

module.exports = router;