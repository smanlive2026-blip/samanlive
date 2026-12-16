// LOCATION: server/routes/hospital/doctor.js - SEHATLIVE - V1 - DOCTOR SELF API
// RULE: Doctor sirf apna Data dekhega / badlega - Dusre Doctor ka kabhi nahi
// RULE: Doctor ki pehchan uska Phone hai - Login wale ka Phone Doctor ke Phone se match hona chahiye
// FIX V2: /update me Photo + About + Address + State + Pincode + Location joda - Dashboard ke Profile se bhi badal payega - Patient ko poora Profile dikhega
// FIX V3: /update me coverPhoto (Banner) joda - Main App ke User jaisa - Patient ke Profile me upar wali badi Photo alag dikhegi
// FIX V4: 1) /prescriptions/patient joda - Patient apni Prescription dekhega - Pehle wala /prescriptions Route loadMyDoctor mangta tha, Patient ko 403 deta tha 2) /leave joda - Doctor Chhutti lega toh Save hogi - Doctor Model me leaveDates field chahiye 3) /update me slotDuration joda - 15 / 30 / 60 Min ka Slot
// FIX V5: 1) POST /prescription me appointmentId joda - Prescription Appointment se chipkegi - Appointment se likhi toh Naam + Phone Appointment se lega, Doctor haath se Phone nahi likhega 2) GET /prescriptions/patient me Appointment wali bhi + purani Phone wali bhi - Dono milengi
// FIX V6: POST /prescription me hospitalId ka Fallback - Standalone Doctor ka hospitalId khali hota hai - Khali gaya toh Model required fail karke 'hospitalId is required' Error deta tha - Ab pehle Appointment se, phir Doctor ke Hospital se, aakhir me Doctor ki apni ID - Khali kabhi nahi jayega
// MOUNT: server.js me - app.use('/api/hospital/doctor', require('./routes/hospital/doctor'));

const express = require('express');
const Doctor = require('../../models/hospital/Doctor');
const Appointment = require('../../models/hospital/Appointment');
const OpdToken = require('../../models/hospital/OpdToken');
const MedicalReport = require('../../models/hospital/MedicalReport');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function cleanSpec(v){ var list = ['General','Child','Skin','Heart','Bone','Eye','Dental','Women','Physio','Other']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Other'; }

// ===== DOCTOR AUTH - Har API se pehle - Login wala hi Doctor hai ya nahi =====
async function loadMyDoctor(req, res, next){
  try{
    var myPhone = normPhone(req.user && req.user.phone);
    if(!myPhone) return res.status(403).json({ success: false, error: 'Doctor ka Phone nahi mila - Login karo' });
    var doctorId = (req.query && req.query.doctorId) || (req.body && req.body.doctorId) || '';
    var doc = null;
    if(doctorId){
      // Ek Phone pe ek se zyada Doctor ho sakta hai (2 Clinic) - Isliye doctorId diya toh wahi wala, par Phone match hona chahiye
      doc = await Doctor.findById(doctorId).lean().catch(() => null);
      if(doc && normPhone(doc.phone) !== myPhone) return res.status(403).json({ success: false, error: 'Ye Doctor tumhara nahi hai' });
    }
    if(!doc) doc = await Doctor.findOne({ phone: myPhone }).lean();
    if(!doc) return res.status(403).json({ success: false, error: 'Doctor Account nahi mila - Pehle Register karo ya Hospital se Add karwao' });
    req.doctor = doc;
    next();
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
}

// GET /api/hospital/doctor/me - Mera Profile - Dashboard khulte hi ye chalegi
router.get('/me', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    // Aaj ki Appointment ka Count bhi saath me - Dashboard ke upar wale Card ke liye
    var today = todayStr();
    var todayAppt = await Appointment.countDocuments({ doctorId: String(req.doctor._id), date: today, status: { $in: ['pending','confirmed'] } });
    var pending = await Appointment.countDocuments({ doctorId: String(req.doctor._id), status: 'pending' });
    var done = await Appointment.countDocuments({ doctorId: String(req.doctor._id), status: 'completed' });
    res.json({ success: true, doctor: req.doctor, counts: { todayAppt: todayAppt, pending: pending, done: done } });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/appointments?date=&status= - Meri Appointment - Sirf Meri
router.get('/appointments', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var filter = { doctorId: String(req.doctor._id) };
    if(req.query.date) filter.date = req.query.date;
    if(req.query.status) filter.status = req.query.status;
    var list = await Appointment.find(filter).sort({ date: 1, time: 1 }).lean();
    res.json({ success: true, appointments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/appointment/status - Meri Appointment ka Status - Confirm / Reject / Complete / Cancel
router.post('/appointment/status', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var id = req.body.id; var status = req.body.status;
    if(!['pending','confirmed','completed','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    var ap = await Appointment.findById(id);
    if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
    if(String(ap.doctorId) !== String(req.doctor._id)) return res.status(403).json({ success: false, error: 'Ye Appointment tumhari nahi hai' });
    ap.status = status; await ap.save();
    res.json({ success: true, appointment: ap, message: 'Appointment ' + status });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/online - Online / Offline - Server pe Save hoga
router.post('/online', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var isOnline = req.body.isOnline === true || req.body.isOnline === 'true' || req.body.isOnline === 1;
    var d = await Doctor.findByIdAndUpdate(req.doctor._id, { isOnline: isOnline }, { new: true });
    res.json({ success: true, doctor: d, message: isOnline ? '🟢 Online ho - Patient Appointment bhej payega' : '⚫ Offline ho - Patient Appointment nahi bhej payega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// FIX V4 - GET /api/hospital/doctor/leave - Meri Chhutti wali Dates - Dashboard khulte hi ye chalegi
router.get('/leave', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    res.json({ success: true, leaveDates: req.doctor.leaveDates || [] });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// FIX V4 - POST /api/hospital/doctor/leave - Chhutti Lo / Chhutti Hatayo - Sirf apni wali
// RULE: Body: { date: '2026-12-20', action: 'add' ya 'remove' } - add = us Din Patient Book nahi kar payega - remove = wapas khul jayega - Us Din ki pehle se Book Appointment khud Cancel nahi hogi, Doctor ko alag se Cancel karni padegi
router.post('/leave', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var date = String(req.body.date || '');
    var action = String(req.body.action || 'add');
    if(!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ success: false, error: 'Sahi Date dalo - Jaise 2026-12-20' });
    var upd = action === 'remove' ? { $pull: { leaveDates: date } } : { $addToSet: { leaveDates: date } };
    var d = await Doctor.findByIdAndUpdate(req.doctor._id, upd, { new: true });
    res.json({ success: true, leaveDates: d.leaveDates || [], message: action === 'remove' ? '✅ Chhutti hat gayi - Us Din Book hoga' : '✅ Chhutti lag gayi - Us Din Book nahi hoga' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/update - Mera Profile Update - Fees / Spec / Timing / Degree / Photo / Banner / Address / Location
router.post('/update', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var b = req.body;
    var upd = {};
    if(b.name) upd.name = String(b.name).trim();
    if(b.specialization) upd.specialization = cleanSpec(b.specialization);
    if(b.qualification !== undefined) upd.qualification = String(b.qualification || '');
    if(b.experienceYears !== undefined) upd.experienceYears = Number(b.experienceYears) || 0;
    if(b.fees !== undefined) upd.fees = Number(b.fees) || 0;
    if(b.city !== undefined) upd.city = String(b.city || '');
    if(b.area !== undefined) upd.area = String(b.area || '');
    if(b.availableTime !== undefined) upd.availableTime = String(b.availableTime || '');
    if(Array.isArray(b.availableDays)) upd.availableDays = b.availableDays.map(function(x){ return String(x); });
    // FIX V4 - Slot Duration - Ek Patient kitne Min ka - Sirf 15 / 30 / 60 chalega - Galat aaya toh 30
    if(b.slotDuration !== undefined){ var sd = Number(b.slotDuration) || 30; upd.slotDuration = [15,30,60].includes(sd) ? sd : 30; }
    // ===== V2 - Photo / About / Address / Location - Patient ko poora Profile dikhega =====
    if(b.photo !== undefined && String(b.photo).startsWith('http')) upd.photo = String(b.photo);
    if(b.about !== undefined) upd.about = String(b.about || '');
    if(b.address !== undefined) upd.address = String(b.address || '');
    if(b.state !== undefined) upd.state = String(b.state || '');
    if(b.pincode !== undefined) upd.pincode = String(b.pincode || '');
    if(b.lat !== undefined || b.lng !== undefined) upd.location = { lat: Number(b.lat) || 0, lng: Number(b.lng) || 0 };
    // ===== V3 - Banner (coverPhoto) - Main App ke User jaisa - Upar wali badi Photo alag dikhegi =====
    if(b.coverPhoto !== undefined && String(b.coverPhoto).startsWith('http')) upd.coverPhoto = String(b.coverPhoto);
    var d = await Doctor.findByIdAndUpdate(req.doctor._id, upd, { new: true });
    res.json({ success: true, doctor: d, message: 'Profile Save ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/patients - Mere Patient - Appointment + OPD - Ek jagah
router.get('/patients', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var myId = String(req.doctor._id);
    var appts = await Appointment.find({ doctorId: myId }).sort({ date: -1 }).lean();
    var opds = await OpdToken.find({ doctorId: myId }).sort({ date: -1 }).lean();
    // Ek hi Patient 2 jagah ho toh ek baar dikhao - Phone se pehchano
    var seen = {};
    var patients = [];
    appts.forEach(function(a){
      var key = normPhone(a.patientPhone) || a.patientName;
      if(!seen[key]){ seen[key] = 1; patients.push({ name: a.patientName, phone: a.patientPhone, age: a.patientAge, lastVisit: a.date + ' ' + a.time, source: 'Appointment', reason: a.reason || '', status: a.status }); }
    });
    opds.forEach(function(t){
      var key = normPhone(t.patientPhone) || t.patientName;
      if(!seen[key]){ seen[key] = 1; patients.push({ name: t.patientName, phone: t.patientPhone, age: t.patientAge, lastVisit: t.date, source: 'OPD', reason: t.reason || '', status: t.status }); }
    });
    res.json({ success: true, patients: patients, total: patients.length });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// FIX V6 - POST /api/hospital/doctor/prescription - Prescription Banao - APPOINTMENT SE CHIPKEGI + hospitalId KABHI KHALI NAHI JAYEGA
// RULE: Appointment se likhi toh Naam + Phone Appointment se lega - Doctor haath se Phone nahi likhega, isliye galat Phone ka sawaal hi nahi - Walk-in Patient ke liye appointmentId khali hoga, tab purana Phone wala tareeka chalega
// RULE: hospitalId pehle Appointment se lega, nahi mila toh Doctor ke Hospital se, wo bhi khali hai toh Doctor ki apni ID - Standalone Doctor ka hospitalId khali hota hai, khali gaya toh Model required fail karke 'hospitalId is required' Error deta tha
router.post('/prescription', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var b = req.body;
    if(!b.diagnosis) return res.status(400).json({ success: false, error: 'Diagnosis dalo - Kya hua hai' });
    var apptId = String(b.appointmentId || '');
    var ap = null;
    var pName = String(b.patientName || '').trim();
    var pPhone = normPhone(b.patientPhone || '');
    if(apptId){
      ap = await Appointment.findById(apptId);
      if(!ap) return res.status(404).json({ success: false, error: 'Appointment nahi mili' });
      if(String(ap.doctorId) !== String(req.doctor._id)) return res.status(403).json({ success: false, error: 'Ye Appointment tumhari nahi hai' });
      pName = ap.patientName; pPhone = normPhone(ap.patientPhone);
    }
    if(!pName) return res.status(400).json({ success: false, error: 'Patient ka Naam dalo' });
    var r = await MedicalReport.create({
      hospitalId: (ap && ap.hospitalId) || req.doctor.hospitalId || String(req.doctor._id),
      type: 'prescription',
      appointmentId: apptId,
      patientName: pName,
      patientPhone: pPhone,
      doctorName: req.doctor.name,
      diagnosis: String(b.diagnosis).trim(),
      medicines: String(b.medicines || ''),
      advice: String(b.advice || ''),
      date: todayStr()
    });
    res.json({ success: true, report: r, message: 'Prescription ban gayi - Patient ki Appointment me chali gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// FIX V5 - GET /api/hospital/doctor/prescriptions/patient - PATIENT apni Prescription dekhega - My Booking se ye chalega
// RULE: Ab 2 tareeke se milegi - 1) Jiski appointmentId Patient ki kisi Appointment se judi hai 2) Purani wali - Jiska Phone match hota hai - Dono milengi, koi Prescription chhutegi nahi - Phone Login wale Token se lega, URL se nahi
router.get('/prescriptions/patient', authenticateToken, async (req, res) => {
  try{
    var phone = normPhone(req.user.phone);
    var uid = String((req.user && (req.user._id || req.user.id)) || '');
    var ors = [{ patientPhone: phone }];
    if(uid) ors.push({ userId: uid });
    var myAppts = await Appointment.find({ $or: ors }).select('_id').lean();
    var ids = myAppts.map(function(a){ return String(a._id); });
    var list = await MedicalReport.find({ type: 'prescription', $or: [{ appointmentId: { $in: ids } }, { patientPhone: phone }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, prescriptions: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/prescriptions - Meri Prescription - Sab - DOCTOR wala - Pehle jaisa hi hai
router.get('/prescriptions', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var filter = { doctorName: req.doctor.name };
    if(req.query.phone) filter.patientPhone = normPhone(req.query.phone);
    var list = await MedicalReport.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, prescriptions: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/earnings - Meri Kamai - Real wali - Appointment + OPD se
router.get('/earnings', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var myId = String(req.doctor._id);
    var today = todayStr();
    var month = today.slice(0, 7);
    var appts = await Appointment.find({ doctorId: myId, status: { $in: ['confirmed','completed'] } }).lean();
    var opds = await OpdToken.find({ doctorId: myId, status: 'done' }).lean();
    var apptToday = appts.filter(function(a){ return a.date === today; }).reduce(function(s,a){ return s + Number(a.fees || 0); }, 0);
    var apptTotal = appts.reduce(function(s,a){ return s + Number(a.fees || 0); }, 0);
    var apptMonth = appts.filter(function(a){ return String(a.date || '').slice(0,7) === month; }).reduce(function(s,a){ return s + Number(a.fees || 0); }, 0);
    var opdToday = opds.filter(function(t){ return t.date === today; }).reduce(function(s,t){ return s + Number(t.fees || 0); }, 0);
    var opdTotal = opds.reduce(function(s,t){ return s + Number(t.fees || 0); }, 0);
    res.json({ success: true, earnings: {
      today: apptToday + opdToday,
      month: apptMonth + opds.filter(function(t){ return String(t.date || '').slice(0,7) === month; }).reduce(function(s,t){ return s + Number(t.fees || 0); }, 0),
      total: apptTotal + opdTotal,
      todayAppt: appts.filter(function(a){ return a.date === today; }).length,
      totalAppt: appts.length,
      donePatients: appts.filter(function(a){ return a.status === 'completed'; }).length + opds.length
    }});
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;