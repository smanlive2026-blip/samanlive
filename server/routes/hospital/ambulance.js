// LOCATION: server/routes/hospital/ambulance.js - SEHATLIVE - V1
// RULE: Auth 1 hi hai - Main wala Token. Ambulance me alag Token kabhi nahi banega.
// RULE: Ambulance Book nahi hoti, Ambulance Call hoti hai - Isliye yahan Order nahi, List + Call hai.

const express = require('express');
const Ambulance = require('../../models/hospital/Ambulance');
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

module.exports = router;