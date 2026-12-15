// LOCATION: server/routes/hospital/doctor-public.js - SEHATLIVE - V1 - DOCTOR PUBLIC PROFILE
// RULE: Ye PUBLIC hai - Bina Login ke chalegi - Patient Doctor ko dekh payega
// RULE: Doctor ka Phone Patient ko kabhi nahi dikhega - Privacy - Book ke liye Phone ki zaroorat nahi hai
// MOUNT: server.js me - app.use('/api/hospital/doctor', require('./routes/hospital/doctor-public'));

const express = require('express');
const Doctor = require('../../models/hospital/Doctor');
const router = express.Router();

// GET /api/hospital/doctor/public/:id - Ek Doctor ka Profile - Patient dekhega
router.get('/public/:id', async (req, res) => {
  try{
    var d = await Doctor.findById(req.params.id).lean();
    if(!d) return res.status(404).json({ success: false, error: 'Doctor nahi mila' });
    if(d.status !== 'approved') return res.status(403).json({ success: false, error: 'Ye Doctor abhi Approved nahi hai' });
    // Phone hata do - Patient ko Phone nahi dikhana hai
    var out = { _id: d._id, name: d.name, specialization: d.specialization, qualification: d.qualification, experienceYears: d.experienceYears, fees: d.fees, isOnline: d.isOnline, photo: d.photo || '', hospitalId: d.hospitalId || '', clinicId: d.clinicId || '', city: d.city || '', area: d.area || '', availableDays: d.availableDays || [], availableTime: d.availableTime || '', rating: d.rating || 0, ratingCount: d.ratingCount || 0 };
    res.json({ success: true, doctor: out });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/public/list?q=&spec=&city= - Sab Approved Doctor - Search ke liye
router.get('/public/list', async (req, res) => {
  try{
    var filter = { status: 'approved' };
    if(req.query.spec) filter.specialization = req.query.spec;
    if(req.query.city) filter.city = { $regex: String(req.query.city).trim(), $options: 'i' };
    if(req.query.q){
      var q = String(req.query.q).trim();
      filter.$or = [{ name: { $regex: q, $options: 'i' } }, { specialization: { $regex: q, $options: 'i' } }, { city: { $regex: q, $options: 'i' } }];
    }
    var list = await Doctor.find(filter).sort({ isOnline: -1, rating: -1, createdAt: -1 }).limit(50).lean();
    // Phone hata do - List me bhi Phone nahi dikhana hai
    var out = list.map(function(d){
      return { _id: d._id, name: d.name, specialization: d.specialization, qualification: d.qualification, experienceYears: d.experienceYears, fees: d.fees, isOnline: d.isOnline, photo: d.photo || '', hospitalId: d.hospitalId || '', city: d.city || '', area: d.area || '', availableTime: d.availableTime || '', rating: d.rating || 0, ratingCount: d.ratingCount || 0 };
    });
    res.json({ success: true, doctors: out });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;