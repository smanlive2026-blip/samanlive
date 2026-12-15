// LOCATION: server/routes/hospital/labs.js - SEHATLIVE - V2 - REAL API
// RULE: Auth 1 hi hai - Main wala AuthCore Token. Alag Token kabhi nahi banega.
// CHANGE: Neeche 3 Nayi API jodi hai - Test Add / Test Delete / Report Upload - Purani 6 API same hai
const express = require('express');
const Lab = require('../../models/hospital/Lab');
const DiagnosticTest = require('../../models/hospital/DiagnosticTest');
const LabBooking = require('../../models/hospital/LabBooking');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }

// GET /api/hospital/labs/list?city=&q= - PUBLIC - Sab Lab - Sirf Approved wale
router.get('/list', async (req, res) => {
  try{
    const { city, q } = req.query;
    const filter = { status: 'approved' };
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    const labs = await Lab.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, labs });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/labs/tests?labId=&category=&q= - PUBLIC - Test List
router.get('/tests', async (req, res) => {
  try{
    const { labId, category, q, city } = req.query;
    const filter = { status: 'approved' };
    if(labId) filter.labId = labId;
    if(category) filter.category = category;
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    const tests = await DiagnosticTest.find(filter).sort({ name: 1 }).limit(100).lean();
    res.json({ success: true, tests });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/labs/request - PROTECTED - Lab Jodne ki Request
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const { name, ownerName, ownerPhone, city, area, address, phone } = req.body;
    if(!name || !ownerPhone) return res.status(400).json({ success: false, error: 'Naam + Phone dalo' });
    var docs = Array.isArray(req.body.documents) ? req.body.documents.filter(function(d){ return d && d.url; }).map(function(d){ return { label:String(d.label||'Document'), name:String(d.name||''), url:String(d.url||'') }; }) : [];
    const lab = await Lab.create({
      name, ownerName: ownerName || req.user.name || '', ownerPhone: normPhone(ownerPhone || req.user.phone),
      phone: normPhone(phone || ownerPhone), city: city || '', area: area || '', address: address || '', documents: docs, status: 'pending'
    });
    res.json({ success: true, lab, message: 'Lab Request Admin ke paas chali gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/labs/book - PROTECTED - Test Book Karo
router.post('/book', authenticateToken, async (req, res) => {
  try{
    const { labId, testId, date, time, type, address, city, area, pincode, patientName, patientPhone, patientAge, patientGender } = req.body;
    if(!labId || !testId || !date || !time) return res.status(400).json({ success: false, error: 'Lab + Test + Date + Time dalo' });
    if(!patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Patient Naam + Phone dalo' });
    if(type === 'home' && !address) return res.status(400).json({ success: false, error: 'Home Collection ke liye Address dalo' });
    const lab = await Lab.findById(labId).lean().catch(() => null);
    const test = await DiagnosticTest.findById(testId).lean().catch(() => null);
    if(!lab) return res.status(404).json({ success: false, error: 'Lab nahi mila' });
    if(!test) return res.status(404).json({ success: false, error: 'Test nahi mila' });
    const b = await LabBooking.create({
      labId, labName: lab.name, testId, testName: test.name, testCategory: test.category,
      userId: String(req.user._id || ''), patientName: patientName.trim(), patientPhone: normPhone(patientPhone),
      patientAge: Number(patientAge) || 0, patientGender: patientGender || '',
      date, time, type: type || 'lab', address: address || '', city: city || '', area: area || '', pincode: pincode || '',
      price: test.price || 0, status: 'pending'
    });
    res.json({ success: true, booking: b, message: 'Test Book ho gaya - Lab Confirm karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/labs/my-bookings - PROTECTED - Meri Test Booking
router.get('/my-bookings', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user.phone);
    const list = await LabBooking.find({ $or: [{ patientPhone: phone }, { userId: String(req.user._id) }] }).sort({ date: -1, createdAt: -1 }).lean();
    res.json({ success: true, bookings: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/labs/bookings?labId=xxx - PROTECTED - Lab wala apni Booking dekhega
router.get('/bookings', authenticateToken, async (req, res) => {
  try{
    const { labId, date, status } = req.query;
    if(!labId) return res.status(400).json({ success: false, error: 'labId dalo' });
    const filter = { labId };
    if(date) filter.date = date;
    if(status) filter.status = status;
    const list = await LabBooking.find(filter).sort({ date: 1, time: 1 }).lean();
    res.json({ success: true, bookings: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/labs/booking/status - PROTECTED - Lab wala Status badlega
router.post('/booking/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['pending','confirmed','sample','report','completed','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const b = await LabBooking.findByIdAndUpdate(id, { status }, { new: true });
    if(!b) return res.status(404).json({ success: false, error: 'Booking nahi mili' });
    res.json({ success: true, booking: b });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 1 - POST /api/hospital/labs/tests/add - Lab wala Naya Test Add karega =====
router.post('/tests/add', authenticateToken, async (req, res) => {
  try{
    const { labId, name, price, reportTime, category } = req.body;
    if(!labId || !name || price === undefined) return res.status(400).json({ success: false, error: 'Lab + Test Naam + Price dalo' });
    const lab = await Lab.findById(labId).lean().catch(() => null);
    const t = await DiagnosticTest.create({
      name: String(name).trim(), category: category || 'Blood', price: Number(price) || 0,
      reportTime: reportTime || '24 Hours', labId, labName: lab ? lab.name : '', city: lab ? lab.city : '', status: 'approved'
    });
    res.json({ success: true, test: t, message: 'Test Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 2 - DELETE /api/hospital/labs/tests/:id - Lab wala Test Delete karega =====
router.delete('/tests/:id', authenticateToken, async (req, res) => {
  try{
    const t = await DiagnosticTest.findByIdAndDelete(req.params.id);
    if(!t) return res.status(404).json({ success: false, error: 'Test nahi mila' });
    res.json({ success: true, message: 'Test Delete ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 3 - POST /api/hospital/labs/booking/report - Report Upload + Ready =====
router.post('/booking/report', authenticateToken, async (req, res) => {
  try{
    const { id, result, reportUrl } = req.body;
    if(!id || !result) return res.status(400).json({ success: false, error: 'Booking + Result dalo' });
    const b = await LabBooking.findByIdAndUpdate(id, { status: 'report', notes: String(result), reportUrl: reportUrl || '' }, { new: true });
    if(!b) return res.status(404).json({ success: false, error: 'Booking nahi mili' });
    res.json({ success: true, booking: b, message: 'Report Ready ho gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;