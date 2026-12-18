// LOCATION: server/routes/auth.js - FULL - V9 - SINGLE AUTH - 1 LOGIN = ALL BUSINESS + SEHATLIVE
// RULE: Login Once - In Main App Only. One Token Only - In AuthCore.
// RULE: login-phone Returns User + Every Business On That Phone - Shop + Manager + PM + Delivery + Request + Hospital + Clinic + Lab + Doctor + Pharmacy + Ambulance + Blood Bank
// RULE: Product Manager / Area Manager Never Gets A Separate Token.
// SEHATLIVE RULE: Account Created Once - From Main App Login. Business Joins Through Request.
// SEHATLIVE RULE: Pending Hospital Never Appears In Business - Approved Only - My SehatLive Card Shows Only After Approval.
// RULE: Dashboard Profile me dikhega - Customer ko sab kuch SehatLive me dikhega
// FIX V4: Doctor Lookup - Pending Doctor Also Gets Dashboard Link On Profile - Only Blocked / Rejected Doctor Is Hidden
// FIX V4: Doctor Phone Match - 9876543210 / 919876543210 / +919876543210 - All Formats Match
// FIX V5: Doctor List - One Phone Can Hold Many Doctors For Now - All Doctors Return In doctors[] List
// FIX V5: Old doctor Field Kept As First Doctor - Old Pages Will Not Break
// FIX V6: Ambulance List - One Owner Can Hold Many Ambulances - All Return In ambulances[] List
// FIX V6: Pending Ambulance Also Gets Dashboard Link - Owner Fills Photo + Rate While Waiting For Approval
// FIX V6: Old ambulance Field Kept As First Approved Ambulance - Old Pages Will Not Break
// FIX V7: Login - Purana account +91 / 91 / 0 wale format me pada ho toh bhi mil jayega
// FIX V7: Nakli email banana band - Wahi takra ke "Already Registered" wala jhootha error de raha tha
// FIX V8: ABHI KE LIYE - Kuch bhi daalo, login ho jayega - Number galat ho, naam khali ho, koi rok nahi
// FIX V9: userId bhej diya - Database me userId par purani unique rok thi, null ja raha tha aur takra jata tha
// NOTE: One Phone = One Doctor Rule Will Be Applied Later After Project Completion
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/authenticateToken');
const router = express.Router();

function normPhone(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}
// Phone stored in any format must match - plain / 91 prefix / +91 prefix
function phoneVariants(phone) {
  return [phone, '91' + phone, '+91' + phone];
}
// FIX V9: Har account ka alag userId - Khali gaya toh null takra jata hai
function makeUserId() {
  return 'SL' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 8).toUpperCase();
}

// Every Business On One Phone - This Is The Profile Hub
async function getBusinessForPhone(phone) {
  const out = {
    shops: [], manager: null, productManager: null, delivery: null, executive: null,
    hospitals: [], clinics: [], labs: [], pharmacies: [], doctor: null, doctors: [],
    ambulance: null, ambulances: [], bloodBank: null,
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
    out.requests.forEach((r) => { if (r.role && !out.roles.includes(r.role + '_requested')) out.roles.push(r.role + '_requested'); });
  } catch (e) {}
  try {
    const Executive = require('../models/Executive');
    const ex = await Executive.findOne({ phone: phone }).lean().catch(() => null);
    if (ex) { out.executive = { _id: ex._id, name: ex.name || '', status: ex.status || '' }; out.roles.push('executive'); }
  } catch (e) {}

  // ================= SEHATLIVE - START =================
  // RULE: Approved Hospital / Clinic / Lab / Pharmacy / Blood Bank Only
  // RULE: Doctor + Ambulance Are Different - Pending Also Gets Dashboard Link - Only Blocked / Rejected Is Hidden
  // RULE: Phone Is The Identity - Search By ownerPhone / phone Both
  try {
    const Hospital = require('../models/hospital/Hospital');
    const hosp = await Hospital.find({ $or: [{ ownerPhone: phone }, { phone: phone }], status: 'approved' }).lean().catch(() => []);
    const allHosp = hosp || [];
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
    // FIX V5: findOne removed - find() brings every doctor on this phone, newest first
    const docs = await Doctor.find({ phone: { $in: phoneVariants(phone) }, status: { $nin: ['blocked', 'rejected'] } }).sort({ createdAt: -1 }).lean().catch(() => []);
    out.doctors = (docs || []).map((doc) => ({ _id: doc._id, name: doc.name || '', specialization: doc.specialization || 'General', city: doc.city || '', area: doc.area || '', phone: doc.phone || '', status: doc.status || '', fees: doc.fees || 0, photo: doc.photo || '' }));
    // Old field kept - first doctor - old pages using business.doctor will keep working
    out.doctor = out.doctors.length ? out.doctors[0] : null;
    if (out.doctors.length) out.roles.push('doctor');
  } catch (e) {}
  try {
    const Ambulance = require('../models/hospital/Ambulance');
    // FIX V6: findOne removed - One owner can hold many ambulances, all of them return
    // FIX V6: Pending also returns - Owner opens Dashboard and fills photo + rate before approval
    // FIX V6: Driver phone OR owner phone - Driver login and owner login both reach the same vehicle
    const ambs = await Ambulance.find({
      $or: [
        { driverPhone: { $in: phoneVariants(phone) } },
        { ownerPhone: { $in: phoneVariants(phone) } }
      ],
      status: { $in: ['approved', 'pending'] }
    }).sort({ createdAt: -1 }).lean().catch(() => []);
    out.ambulances = (ambs || []).map((a) => ({
      _id: a._id, vehicleNo: a.vehicleNo || '', serviceName: a.serviceName || '',
      driverName: a.driverName || '', type: a.type || 'Normal',
      city: a.city || '', area: a.area || '', photo: a.photo || '',
      phone: a.driverPhone || '', status: a.status || '',
      isAvailable: a.isAvailable, dutyStatus: a.dutyStatus || ''
    }));
    // Old field kept - first approved ambulance - old pages using business.ambulance will keep working
    out.ambulance = out.ambulances.find((a) => a.status === 'approved') || out.ambulances[0] || null;
    if (out.ambulances.length) out.roles.push('ambulance');
  } catch (e) {}
  try {
    const { BloodBank } = require('../models/hospital/BloodBank');
    const bb = await BloodBank.findOne({ $or: [{ ownerPhone: phone }, { phone: phone }], status: 'approved' }).lean().catch(() => null);
    if (bb) { out.bloodBank = { _id: bb._id, name: bb.name || '', city: bb.city || '', phone: bb.phone || bb.ownerPhone || '', status: bb.status || '' }; out.roles.push('blood_bank'); }
  } catch (e) {}
  // ================= SEHATLIVE - END =================

  return out;
}

// POST /api/auth/login-phone - PUBLIC - Login From Main App Only
// FIX V8: ABHI KE LIYE - Kuch bhi daalo, login ho jayega - Koi rok nahi hai
router.post('/login-phone', async (req, res) => {
  try {
    var rawPhone = String((req.body && req.body.phone) || '').trim();
    var name = String((req.body && req.body.name) || '').trim() || 'Guest';
    var digits = rawPhone.replace(/\D/g, '');
    // 10 digit se zyada hai toh aakhri 10, kam hai toh jaisa hai waisa hi chalega
    var phone = digits.length >= 10 ? digits.slice(-10) : (rawPhone || ('guest' + Date.now()));

    let user = await User.findOne({
      $or: [
        { phone: { $in: [phone, '91' + phone, '+91' + phone, '0' + phone, rawPhone] } },
        { email: phone + '@samanlive.local' }
      ]
    }).catch(() => null);

    if (!user) {
      try {
        user = await User.create({
          phone: phone, name: name,
          // FIX V9: userId bhejna zaroori hai - Khali gaya toh null takra jata hai
          userId: makeUserId(),
          password: 'OTP_LOGIN_' + Date.now(), avatar: '',
          status: 'active', isVerified: true, loginCount: 1, lastLogin: new Date()
        });
      } catch (e) {
        // Takra gaya matlab account hai hi - Usko utha ke login karwa do, error mat do
        user = await User.findOne({
          $or: [{ phone: phone }, { email: phone + '@samanlive.local' }]
        }).catch(() => null);
        if (!user) throw e;
      }
    }

    // FIX V9: Purane account ka userId khali hai toh bhar do
    if (!user.userId) user.userId = makeUserId();
    user.name = name;
    user.loginCount = (user.loginCount || 0) + 1;
    user.lastLogin = new Date();
    await user.save().catch(() => {});

    const business = await getBusinessForPhone(normPhone(user.phone) || user.phone);

    const token = jwt.sign(
      { id: user._id, userId: user._id, phone: user.phone, type: 'user' },
      process.env.JWT_SECRET || 'samanlive_secret_key_2026_change_this',
      { expiresIn: '30d' }
    );

    let mainRole = 'customer';
    if (business.shops.length) mainRole = 'shop_owner';
    else if (business.hospitals && business.hospitals.length) mainRole = 'hospital';
    else if (business.clinics && business.clinics.length) mainRole = 'clinic';
    else if (business.labs && business.labs.length) mainRole = 'lab';
    else if (business.doctors && business.doctors.length) mainRole = 'doctor';
    else if (business.ambulances && business.ambulances.length) mainRole = 'ambulance';

    res.json({
      success: true, token,
      user: {
        _id: user._id, name: user.name, phone: user.phone, email: user.email || '',
        userId: user.userId || ('SL' + user._id.toString().slice(-6).toUpperCase()),
        profilePic: user.avatar || '/assets/default-avatar.png',
        role: mainRole,
        hasShop: business.shops.length > 0,
        hasHospital: (business.hospitals && business.hospitals.length > 0) || false,
        hasClinic: (business.clinics && business.clinics.length > 0) || false,
        hasLab: (business.labs && business.labs.length > 0) || false,
        hasDoctor: !!(business.doctors && business.doctors.length),
        doctorCount: business.doctors ? business.doctors.length : 0,
        hasAmbulance: !!(business.ambulances && business.ambulances.length),
        ambulanceCount: business.ambulances ? business.ambulances.length : 0,
        language: (user.preferences && user.preferences.language) || 'hi'
      },
      business: business,
      roles: business.roles
    });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ success: false, error: 'Server Error: ' + err.message });
  }
});

// GET /api/auth/me - PROTECTED - Business Returns On Refresh Also
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const phone = normPhone(req.user.phone) || req.user.phone;
    const business = await getBusinessForPhone(phone);
    let mainRole = 'customer';
    if (business.shops.length) mainRole = 'shop_owner';
    else if (business.hospitals && business.hospitals.length) mainRole = 'hospital';
    else if (business.clinics && business.clinics.length) mainRole = 'clinic';
    else if (business.labs && business.labs.length) mainRole = 'lab';
    else if (business.doctors && business.doctors.length) mainRole = 'doctor';
    else if (business.ambulances && business.ambulances.length) mainRole = 'ambulance';
    res.json({
      success: true,
      user: {
        _id: req.user._id, name: req.user.name, phone: req.user.phone, email: req.user.email || '',
        userId: req.user.userId || ('SL' + req.user._id.toString().slice(-6).toUpperCase()),
        profilePic: req.user.avatar || '/assets/default-avatar.png',
        role: mainRole,
        hasShop: business.shops.length > 0,
        hasHospital: (business.hospitals && business.hospitals.length > 0) || false,
        hasClinic: (business.clinics && business.clinics.length > 0) || false,
        hasLab: (business.labs && business.labs.length > 0) || false,
        hasDoctor: !!(business.doctors && business.doctors.length),
        doctorCount: business.doctors ? business.doctors.length : 0,
        hasAmbulance: !!(business.ambulances && business.ambulances.length),
        ambulanceCount: business.ambulances ? business.ambulances.length : 0,
        language: (req.user.preferences && req.user.preferences.language) || 'hi',
        address: (req.user.addresses && req.user.addresses.find((a) => a.isDefault) && req.user.addresses.find((a) => a.isDefault).line1) || ''
      },
      business: business,
      roles: business.roles
    });
  } catch (err) {
    console.error('Get User Error:', err);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

module.exports = router;