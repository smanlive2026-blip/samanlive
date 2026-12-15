// LOCATION: server/routes/hospital/ambulance.js - SEHATLIVE - V2 - REAL API
// RULE: Auth 1 hi hai - Main wala Token. Ambulance me alag Token kabhi nahi banega.
// RULE: Ambulance Book nahi hoti, Ambulance Call hoti hai - Isliye yahan Order nahi, Trip hai.
// CHANGE: Neeche 4 Nayi API jodi hai - Trip Book / Trip List / Trip Status / Rate - Purani 3 API same hai
const express = require('express');
const Ambulance = require('../../models/hospital/Ambulance');
const AmbulanceTrip = require('../../models/hospital/AmbulanceTrip');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }

// GET /api/hospital/ambulance/list?city=&type= - PUBLIC - Sab Ambulance - Sirf Approved + Available wali pehle
router.get('/list', async (req, res) => {
  try{
    const { city, type, q } = req.query;
    const filter = { status: 'approved' };
    if(city) filter.city = new RegExp(city, 'i');
    if(type) filter.type = type;
    if(q) filter.vehicleNo = new RegExp(q, 'i');
    const list = await Ambulance.find(filter).sort({ isAvailable: -1, createdAt: -1 }).limit(50).lean();
    res.json({ success: true, ambulances: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/ambulance/detail?id=xxx - PUBLIC - Ek Ambulance ka Detail
router.get('/detail', async (req, res) => {
  try{
    const a = await Ambulance.findById(req.query.id).lean();
    if(!a) return res.status(404).json({ success: false, error: 'Ambulance nahi mili' });
    res.json({ success: true, ambulance: a });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/ambulance/request - PROTECTED - Ambulance Jodne ki Request
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const { vehicleNo, driverName, driverPhone, type, city, area, basePrice, pricePerKm } = req.body;
    if(!vehicleNo || !driverPhone) return res.status(400).json({ success: false, error: 'Vehicle No + Driver Phone dalo' });
    const a = await Ambulance.create({
      vehicleNo: String(vehicleNo).toUpperCase().trim(), driverName: driverName || req.user.name || '',
      driverPhone: normPhone(driverPhone), ownerName: req.user.name || '', ownerPhone: normPhone(req.user.phone || driverPhone),
      type: type || 'Normal', city: city || '', area: area || '', basePrice: Number(basePrice) || 0, pricePerKm: Number(pricePerKm) || 0, status: 'pending'
    });
    res.json({ success: true, ambulance: a, message: 'Ambulance Request Admin ke paas chali gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/ambulance/available - PROTECTED - Driver Available / Busy badlega
router.post('/available', authenticateToken, async (req, res) => {
  try{
    const { id, isAvailable } = req.body;
    const a = await Ambulance.findByIdAndUpdate(id, { isAvailable: !!isAvailable }, { new: true });
    if(!a) return res.status(404).json({ success: false, error: 'Ambulance nahi mili' });
    res.json({ success: true, ambulance: a });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 1 - POST /api/hospital/ambulance/book - Patient Emergency Call karega =====
router.post('/book', authenticateToken, async (req, res) => {
  try{
    const { ambulanceId, patientName, patientPhone, from, to, city, area, distanceKm } = req.body;
    if(!ambulanceId || !patientName || !patientPhone || !from || !to) return res.status(400).json({ success: false, error: 'Ambulance + Patient + Kahan se Kahan dalo' });
    const amb = await Ambulance.findById(ambulanceId).lean().catch(() => null);
    if(!amb) return res.status(404).json({ success: false, error: 'Ambulance nahi mili' });
    const km = Number(distanceKm) || 10;
    const fare = Number(amb.basePrice || 0) + (Number(amb.pricePerKm || 0) * km);
    const d = new Date();
    const t = await AmbulanceTrip.create({
      ambulanceId, vehicleNo: amb.vehicleNo, driverName: amb.driverName,
      userId: String(req.user._id || ''), patientName: patientName.trim(), patientPhone: normPhone(patientPhone),
      from, to, city: city || amb.city || '', area: area || '', distanceKm: km, fare,
      date: d.toISOString().slice(0,10), time: d.toTimeString().slice(0,5), status: 'pending'
    });
    res.json({ success: true, trip: t, message: 'Emergency Call chali gayi - Driver Accept karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 2 - GET /api/hospital/ambulance/trips?ambulanceId= - Driver apni Trip dekhega =====
router.get('/trips', authenticateToken, async (req, res) => {
  try{
    const { ambulanceId, status } = req.query;
    if(!ambulanceId) return res.status(400).json({ success: false, error: 'ambulanceId dalo' });
    const filter = { ambulanceId };
    if(status) filter.status = status;
    const list = await AmbulanceTrip.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, trips: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 3 - POST /api/hospital/ambulance/trip/status - Driver Trip Accept / Complete / Cancel karega =====
router.post('/trip/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['pending','accepted','on-trip','completed','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const t = await AmbulanceTrip.findByIdAndUpdate(id, { status }, { new: true });
    if(!t) return res.status(404).json({ success: false, error: 'Trip nahi mili' });
    res.json({ success: true, trip: t });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 4 - POST /api/hospital/ambulance/rate - Driver Rate Card Save karega =====
router.post('/rate', authenticateToken, async (req, res) => {
  try{
    const { id, basePrice, pricePerKm, type } = req.body;
    if(!id) return res.status(400).json({ success: false, error: 'Ambulance ID dalo' });
    const upd = {};
    if(basePrice !== undefined) upd.basePrice = Number(basePrice) || 0;
    if(pricePerKm !== undefined) upd.pricePerKm = Number(pricePerKm) || 0;
    if(type) upd.type = type;
    const a = await Ambulance.findByIdAndUpdate(id, upd, { new: true });
    if(!a) return res.status(404).json({ success: false, error: 'Ambulance nahi mili' });
    res.json({ success: true, ambulance: a, message: 'Rate Card Save ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;