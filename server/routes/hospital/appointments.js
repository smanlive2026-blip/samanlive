// LOCATION: server/routes/hospital/appointments.js - SEHATLIVE - V1
// RULE: Auth 1 hi hai - Main wala Token. Alag Token kabhi nahi.
// FIX: Search se Doctor chun ke Book karo toh bhi chalegi - HospitalId Doctor se nikal lega
// FIX V2: 1) Book hote hi SL-XXXXXX Token banega - Clinic Slip isi se chalegi 2) POST / bhi chalega - Book Page /api/hospital/appointment pe bhejta hai, /book pe nahi - Pehle 404 aata tha 3) paymentMode + fees ab Body se Save hoga - Pehle Route inko padhta hi nahi tha 4) Reschedule + Cancel Route - My Booking se Date badlegi aur Cancel hogi

const express = require('express');
const Appointment = require('../../models/hospital/Appointment');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
// FIX V2 - Token banane wala - SL-XXXXXX - Clinic pe dikhane ke liye
function makeToken(){ return 'SL-' + String(Date.now()).slice(-6) + String(Math.floor(Math.random() * 90) + 10); }

// POST /api/hospital/appointment/book - PROTECTED - Patient Book Karega
// FIX V2 - POST /api/hospital/appointment (bina /book) pe bhi yahi chalega - Neeche router.post('/', bookHandler) dekho
async function bookHandler(req, res){
  try{
    let { hospitalId, doctorId, date, time, reason, patientName, patientPhone, patientAge, patientGender, paymentMode, fees } = req.body;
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
      // FIX V2 - Fees Doctor se, nahi toh Book Page se aayi Fees - Pehle Body wali Fees padhi hi nahi jati thi
      fees: (d && d.fees) ? d.fees : (Number(fees) || 0),
      // FIX V2 - paymentMode Body se - cash / upi / online - Nahi aaya toh cash
      paymentMode: ['cash','upi','online'].includes(paymentMode) ? paymentMode : 'cash',
      // FIX V2 - Token yahin banega - Slip pe yahi Token dikhega
      token: makeToken(),
      status: 'pending'
    });
    res.json({ success: true, appointment: ap, token: ap.token, message: 'Appointment Request chali gayi - Hospital Confirm karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
}
router.post('/book', authenticateToken, bookHandler);
// FIX V2 - Book Page /api/hospital/appointment pe bhejta hai - Isliye / pe bhi wahi Handler - Nahi toh 404 aata tha
router.post('/', authenticateToken, bookHandler);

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

// FIX V2 - POST /api/hospital/appointment/reschedule - PROTECTED - Patient apni Appointment ki Date / Time badlega
// RULE: Sirf pending / confirmed wali badlegi - completed / cancelled wali nahi - Nayi Date pe woh Slot khali hona chahiye - Token wahi rahega, badlega nahi
router.post('/reschedule', authenticateToken, async (req, res) => {
  try{
    const { id, date, time } = req.body;
    if(!id || !date || !time) return res.status(400).json({ success: false, error: 'Date + Time dalo' });
    const ap = await Appointment.findById(id);
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    // Sirf apni Appointment - Dusre ka Phone / UserId match hona chahiye
    const myPhone = normPhone(req.user.phone);
    const mine = (ap.patientPhone === myPhone) || (String(ap.userId || '') === String(req.user._id || ''));
    if(!mine) return res.status(403).json({ success: false, error: 'Ye Appointment tumhari nahi hai' });
    if(!['pending','confirmed'].includes(ap.status)) return res.status(400).json({ success: false, error: 'Ye Appointment ab badal nahi sakti - Status: ' + ap.status });
    // Nayi Date / Time pe koi aur toh nahi hai
    const dup = await Appointment.findOne({ _id: { $ne: ap._id }, doctorId: ap.doctorId, hospitalId: ap.hospitalId, date, time, status: { $in: ['pending','confirmed'] } });
    if(dup) return res.status(400).json({ success: false, error: 'Ye Time pehle se Book hai - Dusra Time chuno' });
    ap.date = date; ap.time = time; ap.status = 'pending'; // Dobara Confirm karna padega - Doctor ko pata chalega Date badli hai
    await ap.save();
    res.json({ success: true, appointment: ap, message: 'Appointment nayi Date pe chali gayi - Doctor dobara Confirm karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// FIX V2 - POST /api/hospital/appointment/cancel - PROTECTED - Patient apni Appointment Cancel karega
// RULE: Sirf apni wali - pending / confirmed wali hi Cancel hogi - Cash wali me Refund ka sawaal hi nahi, UPI wali me Clinic se baat karo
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