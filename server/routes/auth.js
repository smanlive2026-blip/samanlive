// LOCATION: server/routes/auth.js - FULL - V2 - SINGLE AUTH - 1 LOGIN = SAB BUSINESS
// RULE: Login 1 baar - Main App me. Token 1 hi - AuthCore me.
// login-phone ab sirf User nahi dega, usi Phone pe jo Business hai wo bhi de dega - Shop + Manager + PM + Delivery + Request
// Product Manager / Area Manager ka alag token kabhi nahi banega.

const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/authenticateToken');
const router = express.Router();

function normPhone(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

// Ek Phone pe kya-kya Business hai - yahi Profile ka Hub hai
async function getBusinessForPhone(phone) {
  const out = { shops: [], manager: null, productManager: null, delivery: null, requests: [], roles: ['customer'] };
  try {
    const Shop = require('../models/Shop');
    const shops = await Shop.find({ $or: [{ phone: phone }, { ownerPhone: phone }] }).lean().catch(() => []);
    out.shops = (shops || []).map((s) => ({ _id: s._id, shopId: s._id, shopName: s.shopName || s.name || '', shopType: s.shopType || s.type || '', status: s.status || '', isOpen: s.isOpen }));
    if (out.shops.length) out.roles.push('shop_owner');
  } catch (e) {}
  try {
    const Manager = require('../models/Manager');
    const m = await Manager.findOne({ phone: phone }).lean().catch(() => null);
    if (m) { out.manager = { _id: m._id, name: m.name || '', area: m.area || '', pincode: m.pincode || '', status: m.status || '', role: 'area_manager' }; out.roles.push('area_manager'); }
  } catch (e) {}
  try {
    const PM = require('../models/ProductManager');
    const pm = await PM.findOne({ phone: phone }).lean().catch(() => null);
    if (pm) { out.productManager = { _id: pm._id, name: pm.name || '', company: pm.companyName || pm.company || '', status: pm.status || '', role: 'product_manager' }; out.roles.push('product_manager'); }
  } catch (e) {}
  try {
    const DeliveryBoy = require('../models/DeliveryBoy');
    const d = await DeliveryBoy.findOne({ phone: phone }).lean().catch(() => null);
    if (d) { out.delivery = { _id: d._id, name: d.name || '', area: d.area || '', status: d.status || '', role: 'delivery_boy' }; out.roles.push('delivery_boy'); }
  } catch (e) {}
  try {
    const BusinessRequest = require('../models/BusinessRequest');
    const reqs = await BusinessRequest.find({ phone: phone }).sort({ createdAt: -1 }).lean().catch(() => []);
    out.requests = (reqs || []).map((r) => ({ _id: r._id, role: r.role || '', status: r.status || 'pending', city: r.city || r.area || '' }));
    // Request pending hai toh bhi role pata chale, par Dashboard nahi khulega - Approve ke baad hi khulega
    out.requests.forEach((r) => { if (r.role && !out.roles.includes(r.role + '_requested')) out.roles.push(r.role + '_requested'); });
  } catch (e) {}
  // Executive alag table me hai toh wahan bhi dekh lo, na mile toh skip
  try {
    const Executive = require('../models/Executive');
    const ex = await Executive.findOne({ phone: phone }).lean().catch(() => null);
    if (ex) { out.executive = { _id: ex._id, name: ex.name || '', status: ex.status || '' }; out.roles.push('executive'); }
  } catch (e) {}
  return out;
}

// POST /api/auth/login-phone - PUBLIC - Main App se hi login hoga
router.post('/login-phone', async (req, res) => {
  try {
    const phone = normPhone(req.body.phone);
    const name = String(req.body.name || '').trim();
    if (!phone || phone.length !== 10) return res.status(400).json({ success: false, error: 'Valid 10 digit phone dalo' });
    if (!name) return res.status(400).json({ success: false, error: 'Name dalo' });

    let user = await User.findOne({ phone });
    if (!user) {
      user = await User.create({
        phone, name, email: phone + '@samanlive.local',
        password: 'OTP_LOGIN_' + Date.now(), avatar: '',
        status: 'active', isVerified: true, loginCount: 1, lastLogin: new Date()
      });
    } else {
      user.name = name;
      user.loginCount = (user.loginCount || 0) + 1;
      user.lastLogin = new Date();
      await user.save();
    }

    const business = await getBusinessForPhone(phone);

    const token = jwt.sign(
      { id: user._id, userId: user._id, phone: user.phone, type: 'user' },
      process.env.JWT_SECRET || 'samanlive_secret_key_2026_change_this',
      { expiresIn: '30d' }
    );

    res.json({
      success: true, token,
      user: {
        _id: user._id, name: user.name, phone: user.phone, email: user.email,
        userId: 'SL' + user._id.toString().slice(-6).toUpperCase(),
        profilePic: user.avatar || '/assets/default-avatar.png',
        role: business.shops.length ? 'shop_owner' : 'customer',
        hasShop: business.shops.length > 0,
        language: user.preferences?.language || 'hi'
      },
      // YEHI HAI HUB - Profile isi se sab card banayega
      business: business,
      roles: business.roles
    });
  } catch (err) {
    console.error('Login Error:', err);
    if (err.code === 11000) return res.status(400).json({ success: false, error: 'Ye phone already registered hai' });
    res.status(500).json({ success: false, error: 'Server error: ' + err.message });
  }
});

// GET /api/auth/me - PROTECTED - Refresh pe bhi Business wapas milega
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const phone = normPhone(req.user.phone);
    const business = await getBusinessForPhone(phone);
    res.json({
      success: true,
      user: {
        _id: req.user._id, name: req.user.name, phone: req.user.phone, email: req.user.email,
        userId: 'SL' + req.user._id.toString().slice(-6).toUpperCase(),
        profilePic: req.user.avatar || '/assets/default-avatar.png',
        role: business.shops.length ? 'shop_owner' : 'customer',
        hasShop: business.shops.length > 0,
        language: req.user.preferences?.language || 'hi',
        address: req.user.addresses?.find((a) => a.isDefault)?.line1 || ''
      },
      business: business,
      roles: business.roles
    });
  } catch (err) {
    console.error('Get User Error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;