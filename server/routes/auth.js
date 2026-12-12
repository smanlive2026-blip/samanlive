// LOCATION: server/routes/auth.js - FULL - V3 - SINGLE AUTH - 1 LOGIN = SAB BUSINESS + SEHATLIVE
// RULE: Login 1 baar - Main App me. Token 1 hi - AuthCore me.
// login-phone ab sirf User nahi dega, usi Phone pe jo Business hai wo bhi de dega - Shop + Manager + PM + Delivery + Request + Hospital + Clinic + Lab + Doctor + Pharmacy + Ambulance + Blood Bank
// Product Manager / Area Manager ka alag token kabhi nahi banega.
// SEHATLIVE RULE: Account 1 baar banta hai - Main App Login se. Business Request se judta hai. Approve hone ke baad hi Business me aayega.
// SEHATLIVE RULE: Pending wala Hospital Business me kabhi nahi aayega - Sirf Approved wala aayega - taaki Mera SehatLive card sirf Approve wale ko dikhe.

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
  const out = {
    shops: [], manager: null, productManager: null, delivery: null, executive: null,
    // SEHATLIVE - NAYA - Hospital / Clinic / Lab / Pharmacy / Doctor / Ambulance / Blood Bank
    hospitals: [], clinics: [], labs: [], pharmacies: [], doctor: null, ambulance: null, bloodBank: null,
    requests: [], roles: ['customer']
  };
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

  // ================= SEHATLIVE - START - Hospital / Clinic / Lab / Doctor / Pharmacy / Ambulance / Blood Bank =================
  // RULE: Sirf Approved wala hi Business me aayega - Pending wala kabhi nahi aayega
  // RULE: Phone hi pehchan hai - ownerPhone / phone dono se dhundho - Ek Phone pe Ek se Zyada Hospital ho sakta hai
  // RULE: Koi bhi Model na mile toh catch me skip ho jayega - Server crash nahi hoga
  try {
    const Hospital = require('../models/hospital/Hospital');
    const hosp = await Hospital.find({ $or: [{ ownerPhone: phone }, { phone: phone }], status: 'approved' }).lean().catch(() => []);
    const allHosp = hosp || [];
    // kind se alag karo - hospital / clinic / pharmacy / diagnostics - Sab Hospital Table me hi hain
    out.hospitals = allHosp.filter((h) => !h.kind || h.kind === 'hospital').map((h) => ({ _id: h._id, name: h.name || '', kind: 'hospital', city: h.city || '', area: h.area || '', phone: h.phone || h.ownerPhone || '', status: h.status || '', photo: h.photo || '' }));
    out.clinics = allHosp.filter((h) => h.kind === 'clinic').map((h) => ({ _id: h._id, name: h.name || '', kind: 'clinic', city: h.city || '', area: h.area || '', phone: h.phone || h.ownerPhone || '', status: h.status || '', photo: h.photo || '' }));
    out.pharmacies = allHosp.filter((h) => h.kind === 'pharmacy' || h.kind === 'diagnostics').map((h) => ({ _id: h._id, name: h.name || '', kind: h.kind || 'pharmacy', city: h.city || '', area: h.area || '', phone: h.phone || h.ownerPhone || '', status: h.status || '', photo: h.photo || '' }));
    if (out.hospitals.length && !out.roles.includes('hospital')) out.roles.push('hospital');
    if (out.clinics.length && !out.roles.includes('clinic')) out.roles.push('clinic');
    if (out.pharmacies.length && !out.roles.includes('pharmacy')) out.roles.push('pharmacy');
  } catch (e) {}
  try {
    const Lab = require('../models/hospital/Lab');
    const labs = await Lab.find({ $or: [{ ownerPhone: phone }, { phone: phone }], status: 'approved' }).lean().catch(() => []);
    out.labs = (labs || []).map((l) => ({ _id: l._id, name: l.name || '', kind: 'lab', city: l.city || '', area: l.area || '', phone: l.phone || l.ownerPhone || '', status: l.status || '', photo: l.photo || '' }));
    if (out.labs.length && !out.roles.includes('lab')) out.roles.push('lab');
  } catch (e) {}
  try {
    const Doctor = require('../models/hospital/Doctor');
    const doc = await Doctor.findOne({ phone: phone, status: 'approved' }).lean().catch(() => null);
    if (doc) { out.doctor = { _id: doc._id, name: doc.name || '', specialization: doc.specialization || 'General', city: doc.city || '', phone: doc.phone || '', status: doc.status || '', fees: doc.fees || 0 }; out.roles.push('doctor'); }
  } catch (e) {}
  try {
    const Ambulance = require('../models/hospital/Ambulance');
    const amb = await Ambulance.findOne({ $or: [{ driverPhone: phone }, { ownerPhone: phone }], status: 'approved' }).lean().catch(() => null);
    if (amb) { out.ambulance = { _id: amb._id, vehicleNo: amb.vehicleNo || '', driverName: amb.driverName || '', type: amb.type || 'Normal', city: amb.city || '', phone: amb.driverPhone || '', status: amb.status || '', isAvailable: amb.isAvailable }; out.roles.push('ambulance'); }
  } catch (e) {}
  try {
    const { BloodBank } = require('../models/hospital/BloodBank');
    const bb = await BloodBank.findOne({ $or: [{ ownerPhone: phone }, { phone: phone }], status: 'approved' }).lean().catch(() => null);
    if (bb) { out.bloodBank = { _id: bb._id, name: bb.name || '', city: bb.city || '', phone: bb.phone || bb.ownerPhone || '', status: bb.status || '' }; out.roles.push('blood_bank'); }
  } catch (e) {}
  // ================= SEHATLIVE - END =================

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

    // Main Role kya hai - Shop hai toh shop_owner, Hospital hai toh hospital, nahi toh customer
    let mainRole = 'customer';
    if (business.shops.length) mainRole = 'shop_owner';
    else if (business.hospitals && business.hospitals.length) mainRole = 'hospital';
    else if (business.clinics && business.clinics.length) mainRole = 'clinic';
    else if (business.labs && business.labs.length) mainRole = 'lab';
    else if (business.doctor) mainRole = 'doctor';

    res.json({
      success: true, token,
      user: {
        _id: user._id, name: user.name, phone: user.phone, email: user.email,
        userId: 'SL' + user._id.toString().slice(-6).toUpperCase(),
        profilePic: user.avatar || '/assets/default-avatar.png',
        role: mainRole,
        hasShop: business.shops.length > 0,
        hasHospital: (business.hospitals && business.hospitals.length > 0) || false,
        hasClinic: (business.clinics && business.clinics.length > 0) || false,
        hasLab: (business.labs && business.labs.length > 0) || false,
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
    let mainRole = 'customer';
    if (business.shops.length) mainRole = 'shop_owner';
    else if (business.hospitals && business.hospitals.length) mainRole = 'hospital';
    else if (business.clinics && business.clinics.length) mainRole = 'clinic';
    else if (business.labs && business.labs.length) mainRole = 'lab';
    else if (business.doctor) mainRole = 'doctor';
    res.json({
      success: true,
      user: {
        _id: req.user._id, name: req.user.name, phone: req.user.phone, email: req.user.email,
        userId: 'SL' + req.user._id.toString().slice(-6).toUpperCase(),
        profilePic: req.user.avatar || '/assets/default-avatar.png',
        role: mainRole,
        hasShop: business.shops.length > 0,
        hasHospital: (business.hospitals && business.hospitals.length > 0) || false,
        hasClinic: (business.clinics && business.clinics.length > 0) || false,
        hasLab: (business.labs && business.labs.length > 0) || false,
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