// LOCATION: server/routes/hospital/hospitals.js - SEHATLIVE - V3 - PUBLIC / CUSTOMER API
// RULE: This Is NOT The Dashboard File - This Is Hospital List / Detail / Request File For Customers
// RULE: /list + /detail + /doctors Are PUBLIC - Patient Views Hospital Without Login
// RULE: /request + /my-hospitals Are PROTECTED - Only Logged-In User Sends Request / Views Own Hospital
// RULE: Invalid Enum Value Never Returns 500 - Safe Default Value Is Used
// RULE: Doctor Visibility - Blocked / Rejected Doctor Never Shows - Pending Doctor Shows If Hospital Associated Him
// FIX V3: Doctor Status Filter - status:'approved' Removed From /detail + /doctors - Doctor Was Hidden From Customer
const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { BloodBank } = require('../../models/hospital/BloodBank');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
// Enum Safety - Value From List Only, Otherwise Default
function cleanSpec(v){ var list = ['General','Child','Skin','Heart','Bone','Eye','Dental','Women','Physio','Other']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Other'; }
function cleanKind(v){ var list = ['hospital','clinic','pharmacy','diagnostics']; var s = String(v || '').trim(); return list.includes(s) ? s : 'hospital'; }

// ===== 1 - GET /api/hospital/list?city=&type=&q=&limit= - PUBLIC - Patient Views Hospital List =====
// type: hospital / clinic / pharmacy / diagnostics / blood
router.get('/list', async (req, res) => {
  try{
    const { city, type, q, limit } = req.query;
    if(type === 'blood' || type === 'blood_bank'){
      const f = { status: 'approved' };
      if(city) f.city = new RegExp(city, 'i');
      if(q) f.name = new RegExp(q, 'i');
      const list = await BloodBank.find(f).sort({ createdAt: -1 }).limit(Number(limit) || 50).lean();
      return res.json({ success: true, hospitals: list, bloodBanks: list });
    }
    const filter = { status: 'approved' };
    if(type && ['hospital','clinic','pharmacy','diagnostics'].includes(type)) filter.kind = type;
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    const list = await Hospital.find(filter).sort({ createdAt: -1 }).limit(Number(limit) || 50).lean();
    res.json({ success: true, hospitals: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 2 - GET /api/hospital/detail?id=xxx - PUBLIC - Hospital Detail + Associated Doctors =====
// RULE: Blocked / Rejected Doctor Never Shows - Pending Doctor Shows, Hospital Association Is The Trust
router.get('/detail', async (req, res) => {
  try{
    if(!req.query.id) return res.status(400).json({ success: false, error: 'Hospital ID Required' });
    const h = await Hospital.findById(req.query.id).lean().catch(() => null);
    if(!h) return res.status(404).json({ success: false, error: 'Hospital Not Found' });
    const doctors = await Doctor.find({ $or: [{ hospitalId: String(h._id) }, { clinicId: String(h._id) }], status: { $nin: ['blocked', 'rejected'] } }).sort({ name: 1 }).lean().catch(() => []);
    res.json({ success: true, hospital: h, doctors });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 3 - GET /api/hospital/doctors?q=&specialization=&city= - PUBLIC - Doctor Search =====
// RULE: Blocked / Rejected Doctor Never Shows In Search
router.get('/doctor-search', async (req, res) => {
  try{
    const { q, specialization, city } = req.query;
    const filter = { status: { $nin: ['blocked', 'rejected'] } };
    if(q) filter.name = new RegExp(q, 'i');
    if(specialization) filter.specialization = cleanSpec(specialization);
    if(city) filter.city = new RegExp(city, 'i');
    const list = await Doctor.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, doctors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 4 - POST /api/hospital/request - PROTECTED - Hospital / Clinic / Pharmacy / Doctor / Blood Request =====
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const { name, kind, ownerName, ownerPhone, city, area, address, phone, message, specialization } = req.body;
    if(!name || !ownerName || !ownerPhone) return res.status(400).json({ success: false, error: 'Name + Owner Name + Phone Required' });
    if(kind === 'doctor'){
      var spec = specialization || 'General';
      if(message && message.indexOf('Specialization:') > -1){
        var m = message.split('Specialization:')[1];
        if(m) spec = m.trim();
      }
      const d = await Doctor.create({ name: String(name).trim(), phone: normPhone(phone || ownerPhone), specialization: cleanSpec(spec), city: city || '', area: area || '', status: 'pending' });
      return res.json({ success: true, data: d, message: 'Doctor Request Sent - Admin Approval Pending' });
    }
    if(kind === 'blood' || kind === 'blood_bank'){
      const b = await BloodBank.create({ name: String(name).trim(), ownerName: ownerName.trim(), ownerPhone: normPhone(ownerPhone), phone: normPhone(phone || ownerPhone), city: city || '', area: area || '', address: address || '', status: 'pending' });
      return res.json({ success: true, data: b, message: 'Blood Bank Request Sent - Admin Approval Pending' });
    }
    const old = await Hospital.findOne({ name: String(name).trim(), ownerPhone: normPhone(ownerPhone), status: 'pending' });
    if(old) return res.json({ success: true, data: old, message: 'Request Already Pending - Admin Approval Pending' });
    const h = await Hospital.create({ name: String(name).trim(), kind: cleanKind(kind), ownerName: ownerName.trim(), ownerPhone: normPhone(ownerPhone), phone: normPhone(phone || ownerPhone), city: city || '', area: area || '', address: address || '', status: 'pending' });
    res.json({ success: true, data: h, message: 'Request Sent - Admin Approval Pending' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 5 - GET /api/hospital/my-hospitals - PROTECTED - Own Hospital / Clinic / Pharmacy =====
// RULE: Search By Phone - One Phone Can Have Multiple Hospitals
router.get('/my-hospitals', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user && req.user.phone);
    if(!phone) return res.json({ success: true, hospitals: [] });
    const list = await Hospital.find({ $or: [{ ownerPhone: phone }, { phone: phone }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, hospitals: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 6 - POST /api/hospital/update-basic - PROTECTED - Basic Hospital Fields Update =====
// NOTE: Renamed From /update - Dashboard File hospital.js Already Has POST /update, Both Were Colliding
router.post('/update-basic', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, name, city, area, address, phone } = req.body;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'Hospital ID Required' });
    var upd = {};
    if(name !== undefined && String(name).trim()) upd.name = String(name).trim();
    if(city !== undefined) upd.city = city || '';
    if(area !== undefined) upd.area = area || '';
    if(address !== undefined) upd.address = address || '';
    if(phone !== undefined && String(phone).trim()) upd.phone = normPhone(phone);
    const h = await Hospital.findByIdAndUpdate(hospitalId, upd, { new: true });
    if(!h) return res.status(404).json({ success: false, error: 'Hospital Not Found' });
    res.json({ success: true, hospital: h, message: 'Hospital Updated Successfully' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;