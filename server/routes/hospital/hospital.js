// LOCATION: server/routes/hospital/hospital.js - SEHATLIVE - HOSPITAL API - V5
// RULE 1: Hospital Only Accesses Its Own Data - Never Another Hospital's Data
// RULE 2: Hospital Identity Is Phone Number - Login User Phone Must Match Hospital Phone
// RULE 3: Doctor Association Requires Approval - Join Request Approve OR Invitation Accept - No Direct Add
// RULE 4: Professional Terminology Only - Income / Revenue / Consultation / Invitation / Emergency Alert
// RULE 5: All Amount Calculations On Server - Browser Never Calculates Income
// RULE 6: Profile Media - Logo + Cover Photo + Banner - Saved From Dashboard, Shown On Public Detail Page
// RULE 7: Remaining Profile Fields Sync From Main App User Profile - Hospital Never Types Them Twice
// FIX V2: 1) GET /doctor-requests/doctor - Doctor's Own Requests + Invitations - Doctor Dashboard Hospital Tab 2) GET /emergency-alerts/doctor - Doctor's Own Emergency Alerts - Doctor Dashboard Hospital Tab
// FIX V3: GET /public - Public Hospital Profile + Associated Doctors - No Login Required - Anyone Can View Hospital Profile - Only Public Fields Returned
// FIX V4: 1) POST /update - Now Saves Logo + Cover Photo + Banner + Full Profile 2) GET /prefill - Main App User Profile Prefill - Same Pattern As Doctor Register Prefill
// FIX V5: GET /appointments - Hospital Sees Only Requests Booked From Its Own Profile - Doctor Profile Requests Stay With The Doctor
// MOUNT: server.js - app.use('/api/hospital', require('./routes/hospital/hospital'));
// NOTE: If /api/hospital Is Already Mounted To Another File In server.js, Mount This File And Remove Duplicate Routes From The Old File

const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const Appointment = require('../../models/hospital/Appointment');
const OpdToken = require('../../models/hospital/OpdToken');
const DoctorHospitalRequest = require('../../models/hospital/DoctorHospitalRequest');
const EmergencyAlert = require('../../models/hospital/EmergencyAlert');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function timeStr(){ var d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
// Media URL is valid only if it is an absolute link, a site path, or an uploaded image
function isMediaUrl(v){ var s = String(v || '').trim(); return s.startsWith('http') || s.startsWith('/') || s.startsWith('data' + ':image'); }

// ===== HOSPITAL AUTH - Every API First - Login User Must Be This Hospital =====
async function loadMyHospital(req, res, next){
  try{
    var myPhone = normPhone(req.user && req.user.phone);
    if(!myPhone) return res.status(403).json({ success: false, error: 'Hospital Phone Not Found - Please Login' });
    var hospitalId = (req.query && req.query.hospitalId) || (req.body && req.body.hospitalId) || '';
    var hosp = null;
    if(hospitalId){
      hosp = await Hospital.findById(hospitalId).lean().catch(() => null);
      if(hosp && normPhone(hosp.phone) !== myPhone) return res.status(403).json({ success: false, error: 'This Hospital Does Not Belong To You' });
    }
    if(!hosp) hosp = await Hospital.findOne({ phone: myPhone }).lean();
    if(!hosp) return res.status(403).json({ success: false, error: 'Hospital Account Not Found - Please Register Or Contact Support' });
    req.hospital = hosp;
    next();
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
}

// ===== DOCTOR AUTH - For Doctor-Side Actions - Join Request Send / Invitation Respond =====
async function loadMyDoctor(req, res, next){
  try{
    var myPhone = normPhone(req.user && req.user.phone);
    if(!myPhone) return res.status(403).json({ success: false, error: 'Doctor Phone Not Found - Please Login' });
    var doctorId = (req.body && req.body.doctorId) || '';
    var doc = null;
    if(doctorId){
      doc = await Doctor.findById(doctorId).lean().catch(() => null);
      if(doc && normPhone(doc.phone) !== myPhone) return res.status(403).json({ success: false, error: 'This Doctor Does Not Belong To You' });
    }
    if(!doc) doc = await Doctor.findOne({ phone: myPhone }).lean();
    if(!doc) return res.status(404).json({ success: false, error: 'Doctor Account Not Found - Please Register First' });
    req.doctor = doc;
    next();
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
}

// ===== HOSPITAL PROFILE =====
// GET /api/hospital/me - Hospital Profile - Dashboard Opens With This API
router.get('/me', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    res.json({ success: true, hospital: req.hospital });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/prefill - Main App User Profile Prefill - Dashboard Profile Tab Uses This
// RULE: Remaining Profile Fields Come From Main App - Hospital Never Types Them Twice
// RULE: Dashboard Fills Only Empty Fields - Filled Fields Are Never Overwritten
router.get('/prefill', authenticateToken, async (req, res) => {
  try{
    const User = require('../../models/User');
    const u = await User.findById(req.user._id || req.user.id).lean();
    if(!u) return res.json({ success: true, prefill: {} });
    res.json({ success: true, prefill: {
      name: u.name || '',
      photo: u.photo || u.avatar || '',
      coverPhoto: u.coverPhoto || u.banner || u.cover || '',
      city: u.city || '',
      area: u.area || '',
      address: u.address || '',
      state: u.state || '',
      pincode: u.pincode || '',
      phone: u.phone || ''
    }});
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/update - Update Hospital Profile - Name / Address / Beds / Emergency Number / Logo / Banner
router.post('/update', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var b = req.body;
    var upd = {};
    if(b.name) upd.name = String(b.name).trim();
    if(b.about !== undefined) upd.about = String(b.about || '');
    if(b.address !== undefined) upd.address = String(b.address || '');
    if(b.city !== undefined) upd.city = String(b.city || '');
    if(b.area !== undefined) upd.area = String(b.area || '');
    if(b.state !== undefined) upd.state = String(b.state || '');
    if(b.pincode !== undefined) upd.pincode = String(b.pincode || '');
    if(b.phone !== undefined) upd.phone = String(b.phone || '');
    if(b.totalBeds !== undefined) upd.totalBeds = Number(b.totalBeds) || 0;
    if(b.emergencyNumber !== undefined) upd.emergencyNumber = String(b.emergencyNumber || '');
    if(b.photo !== undefined && isMediaUrl(b.photo)) upd.photo = String(b.photo);
    if(b.logo !== undefined && isMediaUrl(b.logo)) upd.logo = String(b.logo);
    if(b.cover !== undefined && isMediaUrl(b.cover)) upd.cover = String(b.cover);
    if(b.coverPhoto !== undefined && isMediaUrl(b.coverPhoto)) upd.coverPhoto = String(b.coverPhoto);
    if(b.banner !== undefined && isMediaUrl(b.banner)) upd.banner = String(b.banner);
    // Banner and Cover Photo stay in sync - Customer page reads either one
    if(upd.coverPhoto && !upd.banner) upd.banner = upd.coverPhoto;
    if(upd.banner && !upd.coverPhoto) upd.coverPhoto = upd.banner;
    var h = await Hospital.findByIdAndUpdate(req.hospital._id, upd, { new: true });
    res.json({ success: true, hospital: h, message: 'Profile Saved Successfully' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== ASSOCIATED DOCTORS =====
// GET /api/hospital/doctors - Approved Doctors Only - Associated With This Hospital
router.get('/doctors', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var list = await Doctor.find({ hospitalId: String(req.hospital._id) }).sort({ name: 1 }).lean();
    res.json({ success: true, doctors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/remove - Remove Doctor From Hospital - Doctor Becomes Standalone Again
router.post('/doctor/remove', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var doctorId = req.body.doctorId;
    if(!doctorId) return res.status(400).json({ success: false, error: 'Doctor ID Required' });
    var d = await Doctor.findById(doctorId);
    if(!d) return res.status(404).json({ success: false, error: 'Doctor Not Found' });
    if(String(d.hospitalId) !== String(req.hospital._id)) return res.status(403).json({ success: false, error: 'This Doctor Is Not Associated With Your Hospital' });
    d.hospitalId = '';
    await d.save();
    res.json({ success: true, message: 'Doctor Removed From Hospital' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== JOIN REQUESTS + INVITATIONS =====
// GET /api/hospital/doctor-requests - All Join Requests + Invitations For This Hospital
router.get('/doctor-requests', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var list = await DoctorHospitalRequest.find({ hospitalId: String(req.hospital._id) }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, requests: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor-request - DOCTOR Sends Join Request To Hospital - Doctor Side API
// RULE: Doctor Can Work At Any Hospital, But Hospital Approval Is Required - Request Stays Pending Until Hospital Approves
// RULE: One Pending Request Per Doctor + Hospital - Duplicate Request Blocked
router.post('/doctor-request', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var hospitalId = String(req.body.hospitalId || '');
    if(!hospitalId) return res.status(400).json({ success: false, error: 'Hospital ID Required' });
    var hosp = await Hospital.findById(hospitalId).lean();
    if(!hosp) return res.status(404).json({ success: false, error: 'Hospital Not Found' });
    if(String(req.doctor.hospitalId) === hospitalId) return res.status(400).json({ success: false, error: 'Doctor Is Already Associated With This Hospital' });
    var existing = await DoctorHospitalRequest.findOne({ doctorId: String(req.doctor._id), hospitalId: hospitalId, status: 'pending' }).lean();
    if(existing) return res.status(400).json({ success: false, error: 'Join Request Already Pending - Please Wait For Hospital Approval' });
    var r = await DoctorHospitalRequest.create({
      hospitalId: hospitalId,
      hospitalName: hosp.name || '',
      doctorId: String(req.doctor._id),
      doctorName: req.doctor.name || '',
      doctorPhone: normPhone(req.doctor.phone),
      specialization: req.doctor.specialization || 'General',
      type: 'join-request',
      status: 'pending',
      message: String(req.body.message || 'Doctor requests to join this Hospital.'),
      date: todayStr()
    });
    res.json({ success: true, request: r, message: 'Join Request Sent - Hospital Approval Required' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/invite - HOSPITAL Invites Doctor By Mobile Number - Hospital Side API
// RULE: Hospital Can Invite Any Doctor - Doctor Accepts / Rejects From Doctor Side - Invitation Stays Pending Until Doctor Responds
router.post('/doctor/invite', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var phone = normPhone(req.body.doctorPhone);
    if(phone.length !== 10) return res.status(400).json({ success: false, error: 'Valid 10 Digit Doctor Mobile Number Required' });
    var doc = await Doctor.findOne({ phone: phone }).lean();
    if(!doc) return res.status(404).json({ success: false, error: 'Doctor Not Found With This Mobile Number - Doctor Must Register First' });
    if(String(doc.hospitalId) === String(req.hospital._id)) return res.status(400).json({ success: false, error: 'Doctor Is Already Associated With This Hospital' });
    var existing = await DoctorHospitalRequest.findOne({ doctorId: String(doc._id), hospitalId: String(req.hospital._id), status: 'pending' }).lean();
    if(existing) return res.status(400).json({ success: false, error: 'Invitation / Request Already Pending For This Doctor' });
    var r = await DoctorHospitalRequest.create({
      hospitalId: String(req.hospital._id),
      hospitalName: req.hospital.name || '',
      doctorId: String(doc._id),
      doctorName: doc.name || '',
      doctorPhone: phone,
      specialization: String(req.body.specialization || doc.specialization || 'General'),
      type: 'invitation',
      status: 'pending',
      message: String(req.body.message || 'Hospital invites you to join as a Consultant.'),
      date: todayStr()
    });
    res.json({ success: true, request: r, message: 'Invitation Sent To Doctor' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor-request/action - HOSPITAL Approves / Rejects A JOIN REQUEST - Hospital Side API
// RULE: Only Join Requests Can Be Actioned Here - Invitations Are Answered By Doctor, Not Hospital
// RULE: Approve = Doctor hospitalId Set To This Hospital - Doctor Becomes Associated Immediately
router.post('/doctor-request/action', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var id = req.body.id; var status = req.body.status;
    if(!['approved','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Invalid Status' });
    var r = await DoctorHospitalRequest.findById(id);
    if(!r) return res.status(404).json({ success: false, error: 'Request Not Found' });
    if(String(r.hospitalId) !== String(req.hospital._id)) return res.status(403).json({ success: false, error: 'This Request Does Not Belong To Your Hospital' });
    if(r.type !== 'join-request') return res.status(400).json({ success: false, error: 'Only Join Requests Can Be Actioned By Hospital - Invitations Are Answered By Doctor' });
    if(r.status !== 'pending') return res.status(400).json({ success: false, error: 'Request Already Actioned' });
    r.status = status;
    await r.save();
    if(status === 'approved'){
      await Doctor.findByIdAndUpdate(r.doctorId, { hospitalId: String(req.hospital._id) });
    }
    res.json({ success: true, request: r, message: status === 'approved' ? 'Join Request Approved - Doctor Is Now Associated' : 'Join Request Rejected' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor-request/respond - DOCTOR Accepts / Rejects An INVITATION - Doctor Side API
// RULE: Only Invitations Can Be Answered Here - Join Requests Are Answered By Hospital, Not Doctor
// RULE: Accept = Doctor hospitalId Set To This Hospital - Doctor Becomes Associated Immediately
router.post('/doctor-request/respond', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var id = req.body.id; var status = req.body.status;
    if(!['accepted','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Invalid Status' });
    var r = await DoctorHospitalRequest.findById(id);
    if(!r) return res.status(404).json({ success: false, error: 'Invitation Not Found' });
    if(String(r.doctorId) !== String(req.doctor._id)) return res.status(403).json({ success: false, error: 'This Invitation Does Not Belong To You' });
    if(r.type !== 'invitation') return res.status(400).json({ success: false, error: 'Only Invitations Can Be Answered By Doctor - Join Requests Are Answered By Hospital' });
    if(r.status !== 'pending') return res.status(400).json({ success: false, error: 'Invitation Already Answered' });
    r.status = status;
    await r.save();
    if(status === 'accepted'){
      await Doctor.findByIdAndUpdate(req.doctor._id, { hospitalId: String(r.hospitalId) });
    }
    res.json({ success: true, request: r, message: status === 'accepted' ? 'Invitation Accepted - You Are Now Associated With This Hospital' : 'Invitation Rejected' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== APPOINTMENTS - Hospital Profile Requests =====
// GET /api/hospital/appointments?date=&status= - Requests Booked From This Hospital Profile
// RULE: Hospital Sees Only Its Own Profile Requests - Hospital Then Assigns The Doctor
// RULE: Requests Booked From A Doctor Profile Stay With That Doctor, Never Shown Here
// RULE: Old Appointments Without Source Stay Visible Through hospitalId
router.get('/appointments', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var hid = String(req.hospital._id);
    var filter = { $or: [
      { sourceType: { $in: ['hospital','clinic'] }, sourceId: hid },
      { hospitalId: hid, sourceId: { $in: ['', null] } }
    ]};
    if(req.query.date) filter.date = req.query.date;
    if(req.query.status) filter.status = req.query.status;
    var list = await Appointment.find(filter).sort({ date: 1, time: 1 }).lean();
    res.json({ success: true, appointments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== EMERGENCY ALERTS =====
// GET /api/hospital/emergency-alerts - Emergency Alert History Of This Hospital
router.get('/emergency-alerts', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var list = await EmergencyAlert.find({ hospitalId: String(req.hospital._id) }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, alerts: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/emergency-alert - HOSPITAL Sends Emergency Alert To Doctor - Emergency Case API
// RULE: Emergency Alert Goes To Associated Doctor Only - Doctor Receives It Immediately
// RULE: Case Details Are Mandatory - Doctor Must Know What The Emergency Is
router.post('/emergency-alert', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var doctorId = String(req.body.doctorId || '');
    var type = String(req.body.type || 'Other');
    var message = String(req.body.message || '').trim();
    if(!doctorId) return res.status(400).json({ success: false, error: 'Doctor ID Required' });
    if(!message) return res.status(400).json({ success: false, error: 'Case Details Required - Doctor Must Know What The Emergency Is' });
    var doc = await Doctor.findById(doctorId).lean();
    if(!doc) return res.status(404).json({ success: false, error: 'Doctor Not Found' });
    if(String(doc.hospitalId) !== String(req.hospital._id)) return res.status(403).json({ success: false, error: 'Doctor Is Not Associated With Your Hospital' });
    var a = await EmergencyAlert.create({
      hospitalId: String(req.hospital._id),
      hospitalName: req.hospital.name || '',
      doctorId: doctorId,
      doctorName: doc.name || '',
      doctorPhone: normPhone(doc.phone),
      type: type,
      message: message,
      status: 'sent',
      date: todayStr(),
      time: timeStr()
    });
    res.json({ success: true, alert: a, message: 'Emergency Alert Sent To Doctor' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/emergency-alert/acknowledge - DOCTOR Acknowledges Emergency Alert - Doctor Side API
router.post('/emergency-alert/acknowledge', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var id = req.body.id;
    var a = await EmergencyAlert.findById(id);
    if(!a) return res.status(404).json({ success: false, error: 'Emergency Alert Not Found' });
    if(String(a.doctorId) !== String(req.doctor._id)) return res.status(403).json({ success: false, error: 'This Emergency Alert Does Not Belong To You' });
    a.status = 'acknowledged';
    await a.save();
    res.json({ success: true, alert: a, message: 'Emergency Alert Acknowledged' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== INCOME - Professional Revenue Summary - Server Calculated =====
// GET /api/hospital/income - Revenue From Appointments + OPD Of Associated Doctors
router.get('/income', authenticateToken, loadMyHospital, async (req, res) => {
  try{
    var docs = await Doctor.find({ hospitalId: String(req.hospital._id) }).select('_id').lean();
    var ids = docs.map(function(d){ return String(d._id); });
    var today = todayStr();
    var month = today.slice(0, 7);
    var appts = await Appointment.find({ doctorId: { $in: ids }, status: { $in: ['confirmed','completed'] } }).lean();
    var opds = await OpdToken.find({ doctorId: { $in: ids }, status: 'done' }).lean();
    var sum = function(list){ return list.reduce(function(s,x){ return s + Number(x.fees || 0); }, 0); };
    var apptToday = sum(appts.filter(function(a){ return a.date === today; }));
    var apptMonth = sum(appts.filter(function(a){ return String(a.date || '').slice(0,7) === month; }));
    var opdToday = sum(opds.filter(function(t){ return t.date === today; }));
    var opdMonth = sum(opds.filter(function(t){ return String(t.date || '').slice(0,7) === month; }));
    var transactions = appts.concat(opds).sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); }).slice(0,20).map(function(x){ return { title: 'Appointment Payment', date: x.date || '', patientName: x.patientName || '', amount: Number(x.fees || 0), reason: 'consultation' }; });
    res.json({ success: true, income: {
      today: apptToday + opdToday,
      month: apptMonth + opdMonth,
      total: sum(appts) + sum(opds),
      consultations: appts.filter(function(a){ return a.status === 'completed'; }).length + opds.length,
      totalAppointments: appts.length
    }, transactions: transactions });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== FIX V2 - DOCTOR SIDE GET APIs - Doctor Dashboard Hospital Tab =====
// RULE: Doctor Only Sees His Own Requests + Alerts - Never Another Doctor's Data

// GET /api/hospital/doctor-requests/doctor - DOCTOR's Own Requests + Invitations - Doctor Side API
// RULE: Doctor Sees All His Requests - Join Requests He Sent + Invitations Hospital Sent - Pending + Answered, All Visible
router.get('/doctor-requests/doctor', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var list = await DoctorHospitalRequest.find({ doctorId: String(req.doctor._id) }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, requests: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/emergency-alerts/doctor - DOCTOR's Own Emergency Alerts - Doctor Side API
// RULE: Doctor Sees Only Alerts Sent To Him - Other Doctors' Alerts Of The Same Hospital Never Visible
router.get('/emergency-alerts/doctor', authenticateToken, loadMyDoctor, async (req, res) => {
  try{
    var list = await EmergencyAlert.find({ doctorId: String(req.doctor._id) }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, alerts: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== FIX V3 - PUBLIC API - No Login Required - Anyone Can View Hospital Profile =====
// RULE: Public Endpoint - No authenticateToken - Patient / Doctor / Visitor - Anyone Can View
// RULE: Only Public Fields Returned - No Internal / Sensitive Data
// RULE: Associated Doctors Only - Doctor Profile Is Public, Anyone Can View It

// GET /api/hospital/public?id= - PUBLIC Hospital Profile + Associated Doctors - No Login Required
router.get('/public', async (req, res) => {
  try{
    var id = String(req.query.id || req.query.hospitalId || '');
    if(!id) return res.status(400).json({ success: false, error: 'Hospital ID Required' });
    var hosp = await Hospital.findById(id).lean().catch(() => null);
    if(!hosp) return res.status(404).json({ success: false, error: 'Hospital Not Found' });
    // RULE: Associated Doctors - Public Fields Only - No Phone / Internal Data Of Doctor
    var docs = await Doctor.find({ hospitalId: String(hosp._id) }).select('name specialization qualification experienceYears fees city area photo coverPhoto about isOnline availableDays availableTime').sort({ name: 1 }).lean();
    res.json({ success: true, hospital: {
      _id: hosp._id,
      name: hosp.name || '',
      about: hosp.about || '',
      address: hosp.address || '',
      city: hosp.city || '',
      area: hosp.area || '',
      state: hosp.state || '',
      pincode: hosp.pincode || '',
      phone: hosp.phone || '',
      emergencyNumber: hosp.emergencyNumber || '',
      totalBeds: hosp.totalBeds || 0,
      photo: hosp.photo || '',
      logo: hosp.logo || '',
      cover: hosp.cover || '',
      coverPhoto: hosp.coverPhoto || hosp.banner || '',
      banner: hosp.banner || hosp.coverPhoto || ''
    }, doctors: docs });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;