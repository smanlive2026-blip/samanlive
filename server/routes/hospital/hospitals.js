// LOCATION: server/routes/hospital/hospitals.js - SEHATLIVE - V1 - FIXED
// RULE: Auth 1 hi hai - Main wala AuthCore Token. Alag Token kabhi nahi banega.
// RULE: Admin check - req.user.role === 'admin' - bas.
// CHANGE: Sirf request me documents save karna joda hai - Baaki sab same hai
// FIX: /admin/approve + /admin/reject YAHAN SE DELETE KIYA - Ye admin.js me hai, yahan rehne se 401 aata tha
// FIX: Ab Approve / Reject sirf server/routes/hospital/admin.js se chalega - NO LOGIN wala

const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }

// GET /api/hospital/list - PUBLIC - Sab Hospital + Clinic - Sirf Approved wale dikhenge
router.get('/list', async (req, res) => {
  try{
    const { type, city, q, limit = 20 } = req.query;
    const filter = { status: 'approved' };
    if(type) filter.kind = type;
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    const hospitals = await Hospital.find(filter).sort({ createdAt: -1 }).limit(Number(limit)).lean();
    res.json({ success: true, hospitals });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/detail?id=xxx - PUBLIC
router.get('/detail', async (req, res) => {
  try{
    const h = await Hospital.findById(req.query.id).lean();
    if(!h) return res.status(404).json({ success: false, error: 'Hospital nahi mila' });
    const doctors = await Doctor.find({ $or: [{ hospitalId: h._id.toString() }, { clinicId: h._id.toString() }], status: 'approved' }).lean();
    res.json({ success: true, hospital: h, doctors });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/request - PROTECTED - Hospital / Clinic Jodne ki Request - Business Join wala
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const { name, kind, ownerName, ownerPhone, city, area, address, phone } = req.body;
    if(!name || !ownerPhone) return res.status(400).json({ success: false, error: 'Naam + Phone dalo' });
    // DOCUMENTS - NAYA - Sirf ye joda hai - Frontend se [{label,name,url}] aayegi
    var docs = Array.isArray(req.body.documents) ? req.body.documents.filter(function(d){ return d && d.url; }).map(function(d){ return { label:String(d.label||'Document'), name:String(d.name||''), url:String(d.url||'') }; }) : [];
    const h = await Hospital.create({
      name, kind: kind || 'hospital',
      ownerName: ownerName || req.user.name || '',
      ownerPhone: normPhone(ownerPhone || req.user.phone),
      phone: normPhone(phone || ownerPhone),
      city: city || '', area: area || '', address: address || '',
      documents: docs,
      status: 'pending'
    });
    res.json({ success: true, hospital: h, message: 'Request Admin ke paas chali gayi - Approve hote hi Dashboard khulega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// DELETE KIYA - POST /api/hospital/admin/approve - Ye ab sirf admin.js me hai
// DELETE KIYA - POST /api/hospital/admin/reject - Ye ab sirf admin.js me hai

// GET /api/hospital/doctors - PUBLIC - Sab Doctor
router.get('/doctors', async (req, res) => {
  try{
    const { specialization, city, q } = req.query;
    const filter = { status: 'approved' };
    if(specialization) filter.specialization = specialization;
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    const doctors = await Doctor.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, doctors });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;