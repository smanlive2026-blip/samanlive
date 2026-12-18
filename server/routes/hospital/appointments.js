// LOCATION: server/routes/hospital/appointments.js - SEHATLIVE - V3
// RULE: Auth 1 hi hai - Main wala Token. Alag Token kabhi nahi.
// FIX V2: Token / POST / / paymentMode / fees / Reschedule / Cancel
// FIX V3: FLOW BADLA - Customer jiski profile se Book karega, Request usi ko jayegi
// RULE V3: Doctor ki profile se Book = Request Doctor ko, Hospital ko nahi jayegi
// RULE V3: Hospital ki profile se Book = Request Hospital ko, Doctor khaali rahega,
//          Hospital decide karega konsa Doctor dekhega - POST /assign se Doctor chunege
// RULE V3: Purana Book Page sourceType na bheje toh khud samajh lega - doctorId hai toh Doctor, nahi toh Hospital

const express = require('express');
const Appointment = require('../../models/hospital/Appointment');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function makeToken(){ return 'SL-' + String(Date.now()).slice(-6) + String(Math.floor(Math.random() * 90) + 10); }

// POST /api/hospital/appointment/book - PROTECTED - Patient Book Karega
async function bookHandler(req, res){
  try{
    let { hospitalId, doctorId, sourceType, sourceId, date, time, reason, patientName, patientPhone, patientAge, patientGender, paymentMode, fees } = req.body;
    if(!hospitalId && !doctorId && !sourceId) return res.status(400).json({ success: false, error: 'Hospital / Doctor chuno' });
    if(!date || !time) return res.status(400).json({ success: false, error: 'Date + Time dalo' });
    if(!patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Patient Naam + Phone dalo' });

    // FIX V3 - Customer kahan se aaya - Book Page na bataye toh khud samajh lo
    if(!['doctor','hospital','clinic'].includes(sourceType)){
      sourceType = doctorId ? 'doctor' : 'hospital';
    }
    if(!sourceId) sourceId = sourceType === 'doctor' ? (doctorId || '') : (hospitalId || '');

    let h = null, d = null;

    if(sourceType === 'doctor'){
      // Doctor ki profile se aaya - Request sirf Doctor ko
      doctorId = sourceId || doctorId;
      if(!doctorId) return res.status(400).json({ success: false, error: 'Doctor chuno' });
      try{ d = await Doctor.findById(doctorId).lean(); }catch(e){}
      if(!d) return res.status(404).json({ success: false, error: 'Doctor nahi mila' });
      // Hospital sirf jaankari ke liye likha jayega, Request Hospital ko nahi jayegi
      hospitalId = d.hospitalId || d.clinicId || hospitalId || '';
      try{ if(hospitalId) h = await Hospital.findById(hospitalId).lean(); }catch(e){}
    } else {
      // Hospital / Clinic ki profile se aaya - Request Hospital ko, Doctor Hospital decide karega
      hospitalId = sourceId || hospitalId;
      if(!hospitalId) return res.status(400).json({ success: false, error: 'Hospital chuno' });
      try{ h = await Hospital.findById(hospitalId).lean(); }catch(e){}
      if(!h) return res.status(404).json({ success: false, error: 'Hospital nahi mila' });
      sourceType = h.kind === 'clinic' ? 'clinic' : 'hospital';
      // Customer ne andar Doctor dekha ho tab bhi Doctor khaali rahega - Faisla Hospital ka hoga
      doctorId = '';
      d = null;
    }

    // Usi jagah usi Time pe pehle se koi hai toh roko
    const dupFilter = sourceType === 'doctor'
      ? { sourceType: 'doctor', sourceId: String(doctorId), date, time, status: { $in: ['pending','confirmed'] } }
      : { sourceType: sourceType, sourceId: String(hospitalId), doctorId: '', date, time, status: { $in: ['pending','confirmed'] } };
    const dup = await Appointment.findOne(dupFilter);
    if(dup) return res.status(400).json({ success: false, error: 'Ye Time pehle se Book hai - Dusra Time chuno' });

    const ap = await Appointment.create({
      sourceType: sourceType,
      sourceId: String(sourceId),
      hospitalId: hospitalId || '', hospitalName: h ? h.name : '', hospitalKind: h ? (h.kind || 'hospital') : 'hospital',
      doctorId: doctorId || '', doctorName: d ? d.name : '', specialization: d ? d.specialization : (req.body.specialization || 'General'),
      assignedDoctorId: '', assignedDoctorName: '', assignedAt: null,
      patientName: patientName.trim(), patientPhone: normPhone(patientPhone),
      patientAge: Number(patientAge) || 0, patientGender: patientGender || '',
      userId: String(req.user._id || ''),
      date, time, reason: reason || '',
      fees: (d && d.fees) ? d.fees : (Number(fees) || 0),
      paymentMode: ['cash','upi','online'].includes(paymentMode) ? paymentMode : 'cash',
      token: makeToken(),
      status: 'pending'
    });
    res.json({
      success: true, appointment: ap, token: ap.token,
      message: sourceType === 'doctor'
        ? 'Appointment Request Doctor ko chali gayi - Doctor Confirm karega'
        : 'Appointment Request Hospital ko chali gayi - Hospital Doctor chun ke Confirm karega'
    });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
}
router.post('/book', authenticateToken, bookHandler);
router.post('/', authenticateToken, bookHandler);

// GET /api/hospital/appointment/my - PROTECTED - Meri Appointment - Patient Dekhega
router.get('/my', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user.phone);
    const list = await Appointment.find({ $or: [{ patientPhone: phone }, { userId: String(req.user._id) }] }).sort({ date: -1, createdAt: -1 }).lean();
    res.json({ success: true, appointments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/appointment/hospital?hospitalId=xxx - Hospital apni Request dekhega
// GET /api/hospital/appointment/hospital?doctorId=xxx - Doctor apni Request dekhega
// FIX V3: Doctor ko sirf wahi dikhegi jo uski profile se aayi, ya Hospital ne use chuna ho
// FIX V3: Hospital ko sirf wahi dikhegi jo uski profile se aayi
router.get('/hospital', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, date, status, doctorId } = req.query;
    if(!hospitalId && !doctorId) return res.status(400).json({ success: false, error: 'hospitalId / doctorId dalo' });
    let filter = {};
    if(doctorId){
      filter = { $or: [
        { sourceType: 'doctor', sourceId: String(doctorId) },
        { assignedDoctorId: String(doctorId) },
        // Purani Appointment jisme source likha hi nahi tha
        { doctorId: String(doctorId), sourceId: { $in: ['', null] } }
      ]};
    } else {
      filter = { $or: [
        { sourceType: { $in: ['hospital','clinic'] }, sourceId: String(hospitalId) },
        // Purani Appointment jisme source likha hi nahi tha
        { hospitalId: String(hospitalId), sourceId: { $in: ['', null] } }
      ]};
    }
    if(date) filter.date = date;
    if(status) filter.status = status;
    const list = await Appointment.find(filter).sort({ date: 1, time: 1 }).lean();
    res.json({ success: true, appointments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/appointment/assign - PROTECTED - Hospital Doctor chunega
// Body: { id, doctorId } - Sirf Hospital wali Request par chalega
router.post('/assign', authenticateToken, async (req, res) => {
  try{
    const { id, doctorId } = req.body;
    if(!id || !doctorId) return res.status(400).json({ success: false, error: 'Appointment + Doctor chuno' });
    const ap = await Appointment.findById(id);
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    if(ap.sourceType === 'doctor') return res.status(400).json({ success: false, error: 'Ye Request Doctor ki profile se aayi hai - Hospital Doctor nahi badal sakta' });
    let d = null;
    try{ d = await Doctor.findById(doctorId).lean(); }catch(e){}
    if(!d) return res.status(404).json({ success: false, error: 'Doctor nahi mila' });
    ap.assignedDoctorId = String(d._id);
    ap.assignedDoctorName = d.name || '';
    ap.assignedAt = new Date();
    ap.doctorId = String(d._id);
    ap.doctorName = d.name || '';
    ap.specialization = d.specialization || ap.specialization;
    if(d.fees) ap.fees = d.fees;
    ap.status = 'confirmed';
    await ap.save();
    res.json({ success: true, appointment: ap, message: 'Doctor chun liya - Appointment Confirm ho gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/appointment/status - PROTECTED - Jiski profile se aayi hai wahi Status badlega
router.post('/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['pending','confirmed','completed','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const ap = await Appointment.findByIdAndUpdate(id, { status }, { new: true });
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    res.json({ success: true, appointment: ap });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/appointment/reschedule - PROTECTED - Patient apni Appointment ki Date / Time badlega
router.post('/reschedule', authenticateToken, async (req, res) => {
  try{
    const { id, date, time } = req.body;
    if(!id || !date || !time) return res.status(400).json({ success: false, error: 'Date + Time dalo' });
    const ap = await Appointment.findById(id);
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    const myPhone = normPhone(req.user.phone);
    const mine = (ap.patientPhone === myPhone) || (String(ap.userId || '') === String(req.user._id || ''));
    if(!mine) return res.status(403).json({ success: false, error: 'Ye Appointment tumhari nahi hai' });
    if(!['pending','confirmed'].includes(ap.status)) return res.status(400).json({ success: false, error: 'Ye Appointment ab badal nahi sakti - Status: ' + ap.status });
    const dup = await Appointment.findOne({ _id: { $ne: ap._id }, sourceType: ap.sourceType, sourceId: ap.sourceId, date, time, status: { $in: ['pending','confirmed'] } });
    if(dup) return res.status(400).json({ success: false, error: 'Ye Time pehle se Book hai - Dusra Time chuno' });
    ap.date = date; ap.time = time; ap.status = 'pending';
    await ap.save();
    res.json({ success: true, appointment: ap, message: 'Appointment nayi Date pe chali gayi - Dobara Confirm karna padega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/appointment/cancel - PROTECTED - Patient apni Appointment Cancel karega
router.post('/cancel', authenticateToken, async (req, res) => {
  try{
    const { id } = req.body;
    const ap = await Appointment.findById(id);
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    const myPhone = normPhone(req.user.phone);
    const mine = (ap.patientPhone === myPhone) || (String(ap.userId || '') === String(req.user._id || ''));
    if(!mine) return res.status(403).json({ success: false, error: 'Ye Appointment tumhari nahi hai' });
    if(!['pending','confirmed'].includes(ap.status)) return res.status(400).json({ success: false, error: 'Ye Appointment ab Cancel nahi ho sakti - Status: ' + ap.status });
    ap.status = 'cancelled';
    await ap.save();
    res.json({ success: true, appointment: ap, message: 'Appointment Cancel ho gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;