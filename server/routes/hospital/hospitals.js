// LOCATION: server/routes/hospital/dashboard.js - SEHATLIVE - V2 - PART 1 - OPD + BED + DOCTOR
// RULE: Auth 1 hi hai - Main wala Token.
// MOUNT: server.js me ye Line jodni hai - app.use('/api/hospital/dashboard', require('./routes/hospital/dashboard'));
const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const Bed = require('../../models/hospital/Bed');
const OpdToken = require('../../models/hospital/OpdToken');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }

// ===== STATS - Home ke 8 Box =====
router.get('/stats', authenticateToken, async (req, res) => {
  try{
    const { hospitalId } = req.query;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const beds = await Bed.find({ hospitalId }).lean();
    const opd = await OpdToken.find({ hospitalId, date: todayStr() }).lean();
    const docs = await Doctor.find({ $or: [{ hospitalId }, { clinicId: hospitalId }], status: 'approved' }).lean();
    res.json({ success: true, stats: {
      totalBed: beds.length, freeBed: beds.filter(b=>b.status==='free').length,
      fullBed: beds.filter(b=>b.status==='full').length, icuFull: beds.filter(b=>b.type==='ICU' && b.status==='full').length,
      todayOpd: opd.length, waitingOpd: opd.filter(o=>o.status==='waiting').length,
      doneOpd: opd.filter(o=>o.status==='done').length, doctors: docs.length,
      todayEarn: opd.filter(o=>o.status==='done').reduce((a,b)=>a+Number(b.fees||0),0)
    }});
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== BED - List / Add / Status / Allot =====
router.get('/beds', authenticateToken, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Bed.find({ hospitalId: req.query.hospitalId }).sort({ bedNo: 1 }).lean();
    res.json({ success: true, beds: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/beds/add', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, bedNo, type, ward } = req.body;
    if(!hospitalId || !bedNo) return res.status(400).json({ success: false, error: 'Hospital + Bed No dalo' });
    const old = await Bed.findOne({ hospitalId, bedNo: String(bedNo).trim() });
    if(old) return res.status(400).json({ success: false, error: 'Ye Bed No pehle se hai' });
    const b = await Bed.create({ hospitalId, bedNo: String(bedNo).trim(), type: type || 'General', ward: ward || '', status: 'free' });
    res.json({ success: true, bed: b, message: 'Bed Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/beds/status', authenticateToken, async (req, res) => {
  try{
    const { id, status, patientName, patientPhone } = req.body;
    if(!['free','full','cleaning'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const upd = { status };
    if(status === 'full'){ upd.patientName = patientName || ''; upd.patientPhone = normPhone(patientPhone || ''); upd.admitDate = todayStr(); }
    else { upd.patientName = ''; upd.patientPhone = ''; upd.admitDate = ''; }
    const b = await Bed.findByIdAndUpdate(id, upd, { new: true });
    if(!b) return res.status(404).json({ success: false, error: 'Bed nahi mila' });
    res.json({ success: true, bed: b });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.delete('/beds/:id', authenticateToken, async (req, res) => {
  try{
    const b = await Bed.findByIdAndDelete(req.params.id);
    if(!b) return res.status(404).json({ success: false, error: 'Bed nahi mila' });
    res.json({ success: true, message: 'Bed Delete ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== DOCTOR - List / Add / Delete - Server pe, localStorage pe nahi =====
router.get('/doctors', authenticateToken, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Doctor.find({ $or: [{ hospitalId: req.query.hospitalId }, { clinicId: req.query.hospitalId }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, doctors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/doctors/add', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, name, specialization, fees, phone, qualification } = req.body;
    if(!hospitalId || !name) return res.status(400).json({ success: false, error: 'Hospital + Doctor Naam dalo' });
    const h = await Hospital.findById(hospitalId).lean().catch(() => null);
    const d = await Doctor.create({
      name: String(name).trim(), phone: normPhone(phone || (h ? h.phone : '') || '9999999999'),
      specialization: specialization || 'General', qualification: qualification || '',
      fees: Number(fees) || 0, hospitalId, city: h ? h.city : '', status: 'approved'
    });
    res.json({ success: true, doctor: d, message: 'Doctor Add ho gaya - Patient ko dikhega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.delete('/doctors/:id', authenticateToken, async (req, res) => {
  try{
    const d = await Doctor.findByIdAndDelete(req.params.id);
    if(!d) return res.status(404).json({ success: false, error: 'Doctor nahi mila' });
    res.json({ success: true, message: 'Doctor Remove ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== OPD - Token List / Naya Token / Status =====
router.get('/opd', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, date } = req.query;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await OpdToken.find({ hospitalId, date: date || todayStr() }).sort({ tokenNo: 1 }).lean();
    res.json({ success: true, tokens: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/opd/token', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, patientName, patientPhone, patientAge, reason, doctorId, department } = req.body;
    if(!hospitalId || !patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Hospital + Patient Naam + Phone dalo' });
    const h = await Hospital.findById(hospitalId).lean().catch(() => null);
    let doc = null;
    if(doctorId) doc = await Doctor.findById(doctorId).lean().catch(() => null);
    const last = await OpdToken.findOne({ hospitalId, date: todayStr() }).sort({ tokenNo: -1 }).lean();
    const tokenNo = (last ? last.tokenNo : 0) + 1;
    const t = await OpdToken.create({
      hospitalId, hospitalName: h ? h.name : '', tokenNo, date: todayStr(),
      doctorId: doctorId || '', doctorName: doc ? doc.name : '', department: department || (doc ? doc.specialization : 'General'),
      patientName: patientName.trim(), patientPhone: normPhone(patientPhone), patientAge: Number(patientAge) || 0,
      reason: reason || '', fees: doc ? (doc.fees || 0) : 0, status: 'waiting'
    });
    res.json({ success: true, token: t, message: 'Token ' + tokenNo + ' ban gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/opd/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['waiting','in-room','done','cancelled'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const t = await OpdToken.findByIdAndUpdate(id, { status }, { new: true });
    if(!t) return res.status(404).json({ success: false, error: 'Token nahi mila' });
    res.json({ success: true, token: t });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== HOSPITAL UPDATE - Settings Real - Pehle sirf Alert aata tha =====
router.post('/update', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, name, city, address, phone } = req.body;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const h = await Hospital.findByIdAndUpdate(hospitalId, { name, city, address, phone: normPhone(phone || '') }, { new: true });
    if(!h) return res.status(404).json({ success: false, error: 'Hospital nahi mila' });
    res.json({ success: true, hospital: h, message: 'Settings Save ho gayi - Server pe' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;