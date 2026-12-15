// LOCATION: server/routes/hospital/appointments.js - SEHATLIVE - V1
// RULE: Auth 1 hi hai - Main wala Token. Alag Token kabhi nahi.
// FIX: Search se Doctor chun ke Book karo toh bhi chalegi - HospitalId Doctor se nikal lega

const express = require('express');
const Appointment = require('../../models/hospital/Appointment');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }

// POST /api/hospital/appointment/book - PROTECTED - Patient Book Karega
router.post('/book', authenticateToken, async (req, res) => {
  try{
    let { hospitalId, doctorId, date, time, reason, patientName, patientPhone, patientAge, patientGender } = req.body;
    // FIX - Search se sirf doctorId aaya toh bhi Book hogi - Pehle 400 aata tha
    if(!hospitalId && !doctorId) return res.status(400).json({ success: false, error: 'Hospital / Doctor chuno' });
    if(!date || !time) return res.status(400).json({ success: false, error: 'Date + Time dalo' });
    if(!patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Patient Naam + Phone dalo' });

    let h = null, d = null;
    try{ if(doctorId) d = await Doctor.findById(doctorId).lean(); }catch(e){}
    // FIX - HospitalId nahi hai toh Doctor ke hospitalId / clinicId se le lo
    if(!hospitalId && d) hospitalId = d.hospitalId || d.clinicId || '';
    try{ if(hospitalId) h = await Hospital.findById(hospitalId).lean(); }catch(e){}

    // Pehle se usi Doctor / Hospital pe usi Time pe koi Appointment toh nahi hai
    const dup = await Appointment.findOne({ hospitalId, doctorId: doctorId || '', date, time, status: { $in: ['pending','confirmed'] } });
    if(dup) return res.status(400).json({ success: false, error: 'Ye Time pehle se Book hai - Dusra Time chuno' });

    const ap = await Appointment.create({
      hospitalId: hospitalId || '', hospitalName: h ? h.name : '', hospitalKind: h ? h.kind : 'hospital',
      doctorId: doctorId || '', doctorName: d ? d.name : '', specialization: d ? d.specialization : 'General',
      patientName: patientName.trim(), patientPhone: normPhone(patientPhone),
      patientAge: Number(patientAge) || 0, patientGender: patientGender || '',
      userId: String(req.user._id || ''),
      date, time, reason: reason || '',
      fees: d ? (d.fees || 0) : 0, status: 'pending'
    });
    res.json({ success: true, appointment: ap, message: 'Appointment Request chali gayi - Hospital Confirm karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/appointment/my - PROTECTED - Meri Appointment - Patient Dekhega
router.get('/my', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user.phone);
    const list = await Appointment.find({ $or: [{ patientPhone: phone }, { userId: String(req.user._id) }] }).sort({ date: -1, createdAt: -1 }).lean();
    res.json({ success: true, appointments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/appointment/hospital?hospitalId=xxx - PROTECTED - Hospital Wala Dekhega Apni Appointment
// FIX - doctorId se bhi maang sakte ho - ?doctorId=xxx
router.get('/hospital', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, date, status, doctorId } = req.query;
    if(!hospitalId && !doctorId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const filter = {};
    if(hospitalId) filter.hospitalId = hospitalId;
    if(doctorId) filter.doctorId = doctorId;
    if(date) filter.date = date;
    if(status) filter.status = status;
    const list = await Appointment.find(filter).sort({ date: 1, time: 1 }).lean();
    res.json({ success: true, appointments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/appointment/status - PROTECTED - Hospital / Doctor Status Badlega
router.post('/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['pending','confirmed','completed','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const ap = await Appointment.findByIdAndUpdate(id, { status }, { new: true });
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    res.json({ success: true, appointment: ap });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;