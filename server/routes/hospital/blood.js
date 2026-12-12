// LOCATION: server/routes/hospital/blood.js - SEHATLIVE - V1
// RULE: Auth 1 hi hai - Main wala Token.

const express = require('express');
const { BloodBank, BloodRequest } = require('../../models/hospital/BloodBank');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
const GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];

// GET /api/hospital/blood/list?city=&group= - PUBLIC - Blood Bank List - Jiske paas us Group ka Stock hai wo pehle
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
    // Fulfilled hua toh Stock ghata do
    if(status === 'fulfilled' && r.bloodBankId){
      const key = 'stock.' + r.bloodGroup;
      await BloodBank.findByIdAndUpdate(r.bloodBankId, { $inc: { [key]: -Number(r.units || 1) } }).catch(() => {});
    }
    res.json({ success: true, request: r });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;