// LOCATION: server/routes/hospital/blood.js - SEHATLIVE - V2 - REAL API
// RULE: Auth 1 hi hai - Main wala Token.
// RULE: Blood Bank kabhi-kabhi Hospital me kind='blood' banke banta hai - Isliye /detail me Hospital se bhi dhoondte hai - Nahi mila toh BloodBank bana dete hai
// CHANGE: Neeche 4 Nayi API jodi hai - Detail / Stock / Donor / Camp - Purani 5 API same hai
const express = require('express');
const { BloodBank, BloodRequest, BloodDonor, BloodCamp } = require('../../models/hospital/BloodBank');
const Hospital = require('../../models/hospital/Hospital');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
const GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];

// GET /api/hospital/blood/list?city=&group= - PUBLIC - Blood Bank List
router.get('/list', async (req, res) => {
  try{
    const { city, group, q } = req.query;
    const filter = { status: 'approved' };
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    if(group && GROUPS.includes(group)) filter['stock.' + group] = { $gt: 0 };
    const list = await BloodBank.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, bloodBanks: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/blood/request - PROTECTED - Blood Request Karo
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const { bloodBankId, bloodGroup, units, patientName, patientPhone, hospitalName, city, area, urgent } = req.body;
    if(!bloodGroup || !GROUPS.includes(bloodGroup)) return res.status(400).json({ success: false, error: 'Sahi Blood Group chuno' });
    if(!patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Patient Naam + Phone dalo' });
    let bb = null;
    if(bloodBankId) bb = await BloodBank.findById(bloodBankId).lean().catch(() => null);
    const r = await BloodRequest.create({
      bloodBankId: bloodBankId || '', bloodBankName: bb ? bb.name : '',
      bloodGroup, units: Number(units) || 1, patientName: patientName.trim(), patientPhone: normPhone(patientPhone),
      hospitalName: hospitalName || '', city: city || '', area: area || '', urgent: !!urgent,
      userId: String(req.user._id || ''), status: 'pending'
    });
    res.json({ success: true, request: r, message: 'Blood Request chali gayi - Blood Bank Confirm karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/blood/my-requests - PROTECTED - Meri Blood Request
router.get('/my-requests', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user.phone);
    const list = await BloodRequest.find({ $or: [{ patientPhone: phone }, { userId: String(req.user._id) }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, requests: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/blood/requests?bloodBankId=xxx - PROTECTED - Blood Bank wala apni Request dekhega
router.get('/requests', authenticateToken, async (req, res) => {
  try{
    const { bloodBankId, status } = req.query;
    if(!bloodBankId) return res.status(400).json({ success: false, error: 'bloodBankId dalo' });
    const filter = { bloodBankId };
    if(status) filter.status = status;
    const list = await BloodRequest.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, requests: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/blood/request/status - PROTECTED - Blood Bank wala Status badlega + Stock ghatayega
router.post('/request/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['pending','approved','fulfilled','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const r = await BloodRequest.findByIdAndUpdate(id, { status }, { new: true });
    if(!r) return res.status(404).json({ success: false, error: 'Request nahi mili' });
    if(status === 'fulfilled' && r.bloodBankId){
      const key = 'stock.' + r.bloodGroup;
      await BloodBank.findByIdAndUpdate(r.bloodBankId, { $inc: { [key]: -Number(r.units || 1) } }).catch(() => {});
    }
    res.json({ success: true, request: r });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 1 - GET /api/hospital/blood/detail?id=xxx - Dashboard ke liye =====
router.get('/detail', authenticateToken, async (req, res) => {
  try{
    var bb = await BloodBank.findById(req.query.id).lean().catch(() => null);
    if(bb) return res.json({ success: true, bloodBank: bb });
    // Hospital me kind='blood' banke bana hai toh wahan se uthao aur BloodBank bana do
    var h = await Hospital.findById(req.query.id).lean().catch(() => null);
    if(h){
      bb = await BloodBank.create({ _id: h._id, name: h.name || 'Blood Bank', ownerName: h.ownerName || '', ownerPhone: normPhone(h.ownerPhone || h.phone || '9999999999'), phone: normPhone(h.phone || h.ownerPhone || ''), city: h.city || '', area: h.area || '', address: h.address || '', status: 'approved' });
      return res.json({ success: true, bloodBank: bb.toObject() });
    }
    return res.status(404).json({ success: false, error: 'Blood Bank nahi mila' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 2 - POST /api/hospital/blood/stock - Stock + / - karega =====
router.post('/stock', authenticateToken, async (req, res) => {
  try{
    const { id, group, add } = req.body;
    if(!id || !GROUPS.includes(group) || add === undefined) return res.status(400).json({ success: false, error: 'Blood Bank + Group + Kitni dalo' });
    const key = 'stock.' + group;
    const bb = await BloodBank.findByIdAndUpdate(id, { $inc: { [key]: Number(add) } }, { new: true });
    if(!bb) return res.status(404).json({ success: false, error: 'Blood Bank nahi mila - Pehle Detail kholo' });
    res.json({ success: true, bloodBank: bb });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 3 - Donor Add + List =====
router.post('/donor', authenticateToken, async (req, res) => {
  try{
    const { bloodBankId, name, phone, bloodGroup, city } = req.body;
    if(!bloodBankId || !name || !phone || !GROUPS.includes(bloodGroup)) return res.status(400).json({ success: false, error: 'Donor Naam + Phone + Group dalo' });
    const d = await BloodDonor.create({ bloodBankId, name: name.trim(), phone: normPhone(phone), bloodGroup, city: city || '' });
    res.json({ success: true, donor: d, message: 'Donor Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.get('/donors', authenticateToken, async (req, res) => {
  try{
    if(!req.query.bloodBankId) return res.status(400).json({ success: false, error: 'bloodBankId dalo' });
    const list = await BloodDonor.find({ bloodBankId: req.query.bloodBankId }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, donors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 4 - Camp Add + List =====
router.post('/camp', authenticateToken, async (req, res) => {
  try{
    const { bloodBankId, name, date, place } = req.body;
    if(!bloodBankId || !name) return res.status(400).json({ success: false, error: 'Camp ka Naam dalo' });
    const c = await BloodCamp.create({ bloodBankId, name: name.trim(), date: date || '', place: place || '' });
    res.json({ success: true, camp: c, message: 'Camp Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.get('/camps', authenticateToken, async (req, res) => {
  try{
    if(!req.query.bloodBankId) return res.status(400).json({ success: false, error: 'bloodBankId dalo' });
    const list = await BloodCamp.find({ bloodBankId: req.query.bloodBankId }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, camps: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;