// LOCATION: server/routes/hospital/doctor-review.js - SEHATLIVE - V1 - DOCTOR REVIEW API
// RULE: Review Public dekhega - Likhega sirf Login wala - Ek Phone se ek Doctor ko ek Review
const express = require('express');
const DoctorReview = require('../../models/hospital/DoctorReview');
const Doctor = require('../../models/hospital/Doctor');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();
function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
// GET /api/hospital/doctor/review/:doctorId - Sab Review - Public
router.get('/:doctorId', async (req, res) => {
  try{
    var list = await DoctorReview.find({ doctorId: String(req.params.doctorId) }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, reviews: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
// POST /api/hospital/doctor/review - Review Likho - Login zaroori
router.post('/', authenticateToken, async (req, res) => {
  try{
    var b = req.body || {};
    var doctorId = String(b.doctorId || '');
    var rating = Math.min(5, Math.max(1, Number(b.rating) || 5));
    var comment = String(b.comment || '').trim();
    if(!doctorId) return res.status(400).json({ success: false, error: 'Doctor chuno' });
    if(!comment) return res.status(400).json({ success: false, error: 'Review likho' });
    var phone = normPhone(req.user && req.user.phone);
    var name = (req.user && req.user.name) || 'Patient';
    var r = await DoctorReview.findOneAndUpdate(
      { doctorId: doctorId, patientPhone: phone },
      { doctorId: doctorId, patientName: name, patientPhone: phone, rating: rating, comment: comment },
      { new: true, upsert: true }
    );
    // Doctor ka Average Rating dobara nikalo - Detail Page pe sahi Rating dikhegi
    var all = await DoctorReview.find({ doctorId: doctorId }).lean();
    var avg = all.length ? (all.reduce(function(s,x){ return s + Number(x.rating || 0); }, 0) / all.length) : 0;
    await Doctor.findByIdAndUpdate(doctorId, { rating: Math.round(avg * 10) / 10, ratingCount: all.length });
    res.json({ success: true, review: r, message: 'Review Save ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
module.exports = router;