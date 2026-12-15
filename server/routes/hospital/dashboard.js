// LOCATION: server/routes/hospital/dashboard.js - SEHATLIVE - V2 - PART 1 + 2 + 3 - ENUM FIX
// PART 1: OPD + BED + DOCTOR - PART 2: IPD + BILLING + EMERGENCY - PART 3: STAFF + DEPARTMENT + OT + REPORT
// MOUNT: server.js me - app.use('/api/hospital/dashboard', require('./routes/hospital/dashboard'));
// FIX: Enum wali Value galat aayi toh 500 mat do - Safe Value bana do - Doctor ka Spec galat likha toh Other, Bed ka Type galat toh General
// FIX SECURITY: Owner Check - Sirf Hospital ka Malik hi uska Dashboard chala payega - Dusre ka hospitalId daal ke koi Data dekh / badal nahi payega
const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const Bed = require('../../models/hospital/Bed');
const OpdToken = require('../../models/hospital/OpdToken');
const IpdAdmission = require('../../models/hospital/IpdAdmission');
const Bill = require('../../models/hospital/Bill');
const EmergencyCase = require('../../models/hospital/EmergencyCase');
const Staff = require('../../models/hospital/Staff');
const Department = require('../../models/hospital/Department');
const Surgery = require('../../models/hospital/Surgery');
const MedicalReport = require('../../models/hospital/MedicalReport');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
// FIX - Enum Safe - Jo List me hai wahi, nahi toh Default - Warna Mongoose 500 dega
function cleanSpec(v){ var list = ['General','Child','Skin','Heart','Bone','Eye','Dental','Women','Physio','Other']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Other'; }
function cleanBedType(v){ var list = ['General','Private','ICU','Emergency','NICU','Day Care']; var s = String(v || '').trim(); return list.includes(s) ? s : 'General'; }
function cleanPayMode(v){ var list = ['cash','upi','card','insurance']; var s = String(v || '').trim(); return list.includes(s) ? s : 'cash'; }
function cleanSeverity(v){ var list = ['red','yellow','green']; var s = String(v || '').trim(); return list.includes(s) ? s : 'red'; }
function cleanStaffRole(v){ var list = ['Nurse','Reception','Ward Boy','Lab Tech','Pharmacist','Security','Housekeeping','Accountant','Other']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Nurse'; }
function cleanShift(v){ var list = ['Morning','Evening','Night']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Morning'; }
function cleanReportType(v){ var list = ['prescription','discharge']; var s = String(v || '').trim(); return list.includes(s) ? s : 'prescription'; }

// ===== SECURITY - OWNER CHECK =====
// Hospital me owner ka userId nahi hai - ownerPhone hai - Isliye Login wale ka Phone Hospital ke ownerPhone / phone se match karenge
async function isHospitalOwner(req, hospitalId){
  if(!hospitalId) return false;
  try{
    var h = await Hospital.findById(hospitalId).lean();
    if(!h) return false;
    // Admin ko sab allowed hai
    if(req.user && (req.user.role === 'admin' || req.user.isAdmin)) return true;
    var myPhone = normPhone(req.user && req.user.phone);
    // Purane Hospital jisme ownerPhone khali hai - Unko Lock mat karo
    if(!h.ownerPhone && !h.phone) return true;
    if(myPhone && h.ownerPhone && normPhone(h.ownerPhone) === myPhone) return true;
    if(myPhone && h.phone && normPhone(h.phone) === myPhone) return true;
    return false;
  }catch(e){ return false; }
}
// Query / Body me hospitalId aaya toh Owner Check karo - Nahi aaya toh aage jaane do (ID wali API apna Check khud karegi)
async function checkHospitalOwner(req, res, next){
  var hospitalId = (req.query && req.query.hospitalId) || (req.body && req.body.hospitalId) || '';
  if(!hospitalId) return next();
  var ok = await isHospitalOwner(req, hospitalId);
  if(!ok) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
  next();
}

// ===== STATS =====
router.get('/stats', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId } = req.query;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const beds = await Bed.find({ hospitalId }).lean();
    const opd = await OpdToken.find({ hospitalId, date: todayStr() }).lean();
    const docs = await Doctor.find({ $or: [{ hospitalId }, { clinicId: hospitalId }], status: 'approved' }).lean();
    const ipd = await IpdAdmission.find({ hospitalId, status: 'admitted' }).lean();
    const emg = await EmergencyCase.find({ hospitalId, date: todayStr() }).lean();
    const bills = await Bill.find({ hospitalId, date: todayStr() }).lean();
    const staff = await Staff.find({ hospitalId, duty: 'on-duty' }).lean();
    const surg = await Surgery.find({ hospitalId, date: todayStr() }).lean();
    res.json({ success: true, stats: {
      totalBed: beds.length, freeBed: beds.filter(b=>b.status==='free').length,
      fullBed: beds.filter(b=>b.status==='full').length, icuFull: beds.filter(b=>b.type==='ICU' && b.status==='full').length,
      todayOpd: opd.length, waitingOpd: opd.filter(o=>o.status==='waiting').length,
      doneOpd: opd.filter(o=>o.status==='done').length, doctors: docs.length,
      todayEarn: opd.filter(o=>o.status==='done').reduce((a,b)=>a+Number(b.fees||0),0) + bills.filter(b=>b.status==='paid').reduce((a,b)=>a+Number(b.total||0),0),
      ipdAdmitted: ipd.length, emgPending: emg.filter(e=>e.status==='incoming' || e.status==='in-treatment').length,
      billDue: bills.reduce((a,b)=>a+Number(b.due||0),0), totalPatients: opd.length + ipd.length,
      staffOnDuty: staff.length, todaySurgery: surg.length
    }});
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== BED =====
router.get('/beds', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Bed.find({ hospitalId: req.query.hospitalId }).sort({ bedNo: 1 }).lean();
    res.json({ success: true, beds: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/beds/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, bedNo, type, ward } = req.body;
    if(!hospitalId || !bedNo) return res.status(400).json({ success: false, error: 'Hospital + Bed No dalo' });
    const old = await Bed.findOne({ hospitalId, bedNo: String(bedNo).trim() });
    if(old) return res.status(400).json({ success: false, error: 'Ye Bed No pehle se hai' });
    const b = await Bed.create({ hospitalId, bedNo: String(bedNo).trim(), type: cleanBedType(type), ward: ward || '', status: 'free' });
    res.json({ success: true, bed: b, message: 'Bed Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/beds/status', authenticateToken, async (req, res) => {
  try{
    const { id, status, patientName, patientPhone } = req.body;
    if(!['free','full','cleaning'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const bed0 = await Bed.findById(id).lean();
    if(!bed0) return res.status(404).json({ success: false, error: 'Bed nahi mila' });
    if(!(await isHospitalOwner(req, bed0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    const upd = { status };
    if(status === 'full'){ upd.patientName = patientName || ''; upd.patientPhone = normPhone(patientPhone || ''); upd.admitDate = todayStr(); }
    else { upd.patientName = ''; upd.patientPhone = ''; upd.admitDate = ''; }
    const b = await Bed.findByIdAndUpdate(id, upd, { new: true });
    res.json({ success: true, bed: b });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.delete('/beds/:id', authenticateToken, async (req, res) => {
  try{
    const bed0 = await Bed.findById(req.params.id).lean();
    if(!bed0) return res.status(404).json({ success: false, error: 'Bed nahi mila' });
    if(!(await isHospitalOwner(req, bed0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    await Bed.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Bed Delete ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== DOCTOR =====
router.get('/doctors', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Doctor.find({ $or: [{ hospitalId: req.query.hospitalId }, { clinicId: req.query.hospitalId }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, doctors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/doctors/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, name, specialization, fees, phone, qualification } = req.body;
    if(!hospitalId || !name) return res.status(400).json({ success: false, error: 'Hospital + Doctor Naam dalo' });
    const h = await Hospital.findById(hospitalId).lean().catch(() => null);
    const d = await Doctor.create({ name: String(name).trim(), phone: normPhone(phone || (h ? h.phone : '') || '9999999999'), specialization: cleanSpec(specialization), qualification: qualification || '', fees: Number(fees) || 0, hospitalId, city: h ? h.city : '', status: 'approved' });
    res.json({ success: true, doctor: d, message: 'Doctor Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.delete('/doctors/:id', authenticateToken, async (req, res) => {
  try{
    const doc0 = await Doctor.findById(req.params.id).lean();
    if(!doc0) return res.status(404).json({ success: false, error: 'Doctor nahi mila' });
    if(!(await isHospitalOwner(req, doc0.hospitalId || doc0.clinicId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    await Doctor.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Doctor Remove ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== OPD =====
router.get('/opd', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, date } = req.query;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await OpdToken.find({ hospitalId, date: date || todayStr() }).sort({ tokenNo: 1 }).lean();
    res.json({ success: true, tokens: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/opd/token', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, patientName, patientPhone, patientAge, reason, doctorId, department } = req.body;
    if(!hospitalId || !patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Hospital + Patient Naam + Phone dalo' });
    const h = await Hospital.findById(hospitalId).lean().catch(() => null);
    let doc = null;
    if(doctorId) doc = await Doctor.findById(doctorId).lean().catch(() => null);
    const last = await OpdToken.findOne({ hospitalId, date: todayStr() }).sort({ tokenNo: -1 }).lean();
    const tokenNo = (last ? last.tokenNo : 0) + 1;
    const t = await OpdToken.create({ hospitalId, hospitalName: h ? h.name : '', tokenNo, date: todayStr(), doctorId: doctorId || '', doctorName: doc ? doc.name : '', department: department || (doc ? doc.specialization : 'General'), patientName: patientName.trim(), patientPhone: normPhone(patientPhone), patientAge: Number(patientAge) || 0, reason: reason || '', fees: doc ? (doc.fees || 0) : 0, status: 'waiting' });
    res.json({ success: true, token: t, message: 'Token ' + tokenNo + ' ban gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/opd/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['waiting','in-room','done','cancelled'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const t0 = await OpdToken.findById(id).lean();
    if(!t0) return res.status(404).json({ success: false, error: 'Token nahi mila' });
    if(!(await isHospitalOwner(req, t0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    const t = await OpdToken.findByIdAndUpdate(id, { status }, { new: true });
    res.json({ success: true, token: t });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== IPD =====
router.get('/ipd', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const filter = { hospitalId: req.query.hospitalId };
    if(req.query.status) filter.status = req.query.status;
    const list = await IpdAdmission.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, admissions: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/ipd/admit', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, patientName, patientPhone, patientAge, bedId, department, doctorId, diagnosis } = req.body;
    if(!hospitalId || !patientName || !patientPhone || !bedId) return res.status(400).json({ success: false, error: 'Hospital + Patient + Bed dalo' });
    const bed = await Bed.findById(bedId);
    if(!bed) return res.status(404).json({ success: false, error: 'Bed nahi mila' });
    if(bed.status === 'full') return res.status(400).json({ success: false, error: 'Ye Bed pehle se Full hai' });
    let doc = null;
    if(doctorId) doc = await Doctor.findById(doctorId).lean().catch(() => null);
    const adm = await IpdAdmission.create({ hospitalId, bedId, bedNo: bed.bedNo, patientName: patientName.trim(), patientPhone: normPhone(patientPhone), patientAge: Number(patientAge) || 0, department: department || 'General', doctorId: doctorId || '', doctorName: doc ? doc.name : '', diagnosis: diagnosis || '', admitDate: todayStr(), status: 'admitted' });
    await Bed.findByIdAndUpdate(bedId, { status: 'full', patientName: patientName.trim(), patientPhone: normPhone(patientPhone), admitDate: todayStr() });
    res.json({ success: true, admission: adm, message: 'Patient Admit ho gaya - Bed ' + bed.bedNo });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/ipd/discharge', authenticateToken, async (req, res) => {
  try{
    const { id } = req.body;
    const adm = await IpdAdmission.findById(id);
    if(!adm) return res.status(404).json({ success: false, error: 'Admission nahi mili' });
    if(!(await isHospitalOwner(req, adm.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    if(adm.status !== 'admitted') return res.status(400).json({ success: false, error: 'Ye Patient pehle se Discharge hai' });
    adm.status = 'discharged'; adm.dischargeDate = todayStr(); await adm.save();
    if(adm.bedId) await Bed.findByIdAndUpdate(adm.bedId, { status: 'cleaning', patientName: '', patientPhone: '', admitDate: '' });
    res.json({ success: true, admission: adm, message: 'Discharge ho gaya - Bed Cleaning pe chala gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== BILLING =====
router.get('/bills', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Bill.find({ hospitalId: req.query.hospitalId }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, bills: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/bills/create', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, patientName, patientPhone, admissionId, items, paymentMode } = req.body;
    if(!hospitalId || !patientName) return res.status(400).json({ success: false, error: 'Hospital + Patient Naam dalo' });
    if(!items || !Array.isArray(items) || !items.length) return res.status(400).json({ success: false, error: 'Kam se kam 1 Item dalo' });
    const clean = items.map(i => ({ label: String(i.label || ''), amount: Number(i.amount) || 0 }));
    const total = clean.reduce((a,b)=>a+Number(b.amount||0),0);
    const billNo = 'SL-BILL-' + Date.now().toString().slice(-6);
    const b = await Bill.create({ hospitalId, billNo, patientName: patientName.trim(), patientPhone: normPhone(patientPhone || ''), admissionId: admissionId || '', items: clean, total, paid: 0, due: total, paymentMode: cleanPayMode(paymentMode), status: 'pending', date: todayStr() });
    res.json({ success: true, bill: b, message: 'Bill ban gaya - ' + billNo });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/bills/pay', authenticateToken, async (req, res) => {
  try{
    const { id, amount, paymentMode } = req.body;
    const b = await Bill.findById(id);
    if(!b) return res.status(404).json({ success: false, error: 'Bill nahi mila' });
    if(!(await isHospitalOwner(req, b.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    const pay = Number(amount) || 0;
    if(pay <= 0) return res.status(400).json({ success: false, error: 'Amount dalo' });
    b.paid = Number(b.paid || 0) + pay;
    b.due = Math.max(0, Number(b.total || 0) - Number(b.paid));
    b.status = b.due === 0 ? 'paid' : 'partial';
    if(paymentMode) b.paymentMode = cleanPayMode(paymentMode);
    await b.save();
    res.json({ success: true, bill: b, message: b.due === 0 ? 'Bill Full Paid ho gaya' : '₹' + pay + ' jama hua - Baki ₹' + b.due });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== EMERGENCY =====
router.get('/emergency', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await EmergencyCase.find({ hospitalId: req.query.hospitalId }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, cases: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/emergency/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, patientName, patientPhone, condition, severity, from } = req.body;
    if(!hospitalId || !patientName || !patientPhone) return res.status(400).json({ success: false, error: 'Hospital + Patient Naam + Phone dalo' });
    const d = new Date();
    const c = await EmergencyCase.create({ hospitalId, patientName: patientName.trim(), patientPhone: normPhone(patientPhone), condition: condition || '', severity: cleanSeverity(severity), from: from || '', status: 'incoming', date: todayStr(), time: d.toTimeString().slice(0,5) });
    res.json({ success: true, emergency: c, message: 'Emergency Case aa gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/emergency/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['incoming','in-treatment','admitted','discharged','cancelled'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const c0 = await EmergencyCase.findById(id).lean();
    if(!c0) return res.status(404).json({ success: false, error: 'Emergency Case nahi mila' });
    if(!(await isHospitalOwner(req, c0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    const c = await EmergencyCase.findByIdAndUpdate(id, { status }, { new: true });
    res.json({ success: true, emergency: c });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== PART 3 - STAFF =====
router.get('/staff', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Staff.find({ hospitalId: req.query.hospitalId }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, staff: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/staff/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, name, phone, role, department, shift, salary } = req.body;
    if(!hospitalId || !name || !phone) return res.status(400).json({ success: false, error: 'Hospital + Staff Naam + Phone dalo' });
    const s = await Staff.create({ hospitalId, name: name.trim(), phone: normPhone(phone), role: cleanStaffRole(role), department: department || 'General', shift: cleanShift(shift), salary: Number(salary) || 0, duty: 'on-duty' });
    res.json({ success: true, staff: s, message: 'Staff Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/staff/duty', authenticateToken, async (req, res) => {
  try{
    const { id, duty } = req.body;
    if(!['on-duty','off-duty','leave'].includes(duty)) return res.status(400).json({ success: false, error: 'Galat Duty' });
    const s0 = await Staff.findById(id).lean();
    if(!s0) return res.status(404).json({ success: false, error: 'Staff nahi mila' });
    if(!(await isHospitalOwner(req, s0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    const s = await Staff.findByIdAndUpdate(id, { duty }, { new: true });
    res.json({ success: true, staff: s });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.delete('/staff/:id', authenticateToken, async (req, res) => {
  try{
    const s0 = await Staff.findById(req.params.id).lean();
    if(!s0) return res.status(404).json({ success: false, error: 'Staff nahi mila' });
    if(!(await isHospitalOwner(req, s0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    await Staff.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Staff Remove ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== PART 3 - DEPARTMENT =====
router.get('/departments', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Department.find({ hospitalId: req.query.hospitalId }).sort({ name: 1 }).lean();
    res.json({ success: true, departments: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/departments/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, name, headDoctor, fees, description } = req.body;
    if(!hospitalId || !name) return res.status(400).json({ success: false, error: 'Hospital + Department Naam dalo' });
    const old = await Department.findOne({ hospitalId, name: String(name).trim() });
    if(old) return res.status(400).json({ success: false, error: 'Ye Department pehle se hai' });
    const d = await Department.create({ hospitalId, name: String(name).trim(), headDoctor: headDoctor || '', fees: Number(fees) || 0, description: description || '', isActive: true });
    res.json({ success: true, department: d, message: 'Department Add ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.delete('/departments/:id', authenticateToken, async (req, res) => {
  try{
    const d0 = await Department.findById(req.params.id).lean();
    if(!d0) return res.status(404).json({ success: false, error: 'Department nahi mila' });
    if(!(await isHospitalOwner(req, d0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    await Department.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Department Delete ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== PART 3 - OT / SURGERY =====
router.get('/surgeries', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const list = await Surgery.find({ hospitalId: req.query.hospitalId }).sort({ date: 1, time: 1 }).lean();
    res.json({ success: true, surgeries: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/surgeries/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, patientName, patientPhone, surgeryType, doctorId, otNo, date, time, notes } = req.body;
    if(!hospitalId || !patientName || !patientPhone || !surgeryType || !date) return res.status(400).json({ success: false, error: 'Hospital + Patient + Surgery + Date dalo' });
    let doc = null;
    if(doctorId) doc = await Doctor.findById(doctorId).lean().catch(() => null);
    // Ek OT me ek Time pe ek hi Surgery - Double Book mat hone do
    const dup = await Surgery.findOne({ hospitalId, otNo: otNo || 'OT-1', date, time: time || '10:00', status: { $in: ['scheduled','in-progress'] } });
    if(dup) return res.status(400).json({ success: false, error: 'Ye OT is Time pe pehle se Book hai - Dusra Time / OT chuno' });
    const s = await Surgery.create({ hospitalId, patientName: patientName.trim(), patientPhone: normPhone(patientPhone), surgeryType: surgeryType.trim(), doctorId: doctorId || '', doctorName: doc ? doc.name : '', otNo: otNo || 'OT-1', date, time: time || '10:00', notes: notes || '', status: 'scheduled' });
    res.json({ success: true, surgery: s, message: 'Surgery Book ho gayi - ' + s.otNo });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/surgeries/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['scheduled','in-progress','completed','cancelled'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const s0 = await Surgery.findById(id).lean();
    if(!s0) return res.status(404).json({ success: false, error: 'Surgery nahi mili' });
    if(!(await isHospitalOwner(req, s0.hospitalId))) return res.status(403).json({ success: false, error: 'Ye Hospital tumhara nahi hai - Apna Hospital kholo' });
    const s = await Surgery.findByIdAndUpdate(id, { status }, { new: true });
    res.json({ success: true, surgery: s });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== PART 3 - REPORT - Prescription + Discharge Summary =====
router.get('/reports', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    if(!req.query.hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const filter = { hospitalId: req.query.hospitalId };
    if(req.query.phone) filter.patientPhone = normPhone(req.query.phone);
    const list = await MedicalReport.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, reports: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});
router.post('/reports/add', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, type, patientName, patientPhone, doctorName, diagnosis, medicines, advice } = req.body;
    if(!hospitalId || !patientName) return res.status(400).json({ success: false, error: 'Hospital + Patient Naam dalo' });
    if(!diagnosis) return res.status(400).json({ success: false, error: 'Diagnosis dalo - Kya hua hai' });
    const r = await MedicalReport.create({ hospitalId, type: cleanReportType(type), patientName: patientName.trim(), patientPhone: normPhone(patientPhone || ''), doctorName: doctorName || '', diagnosis: diagnosis.trim(), medicines: medicines || '', advice: advice || '', date: todayStr() });
    res.json({ success: true, report: r, message: 'Report ban gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== HOSPITAL UPDATE =====
router.post('/update', authenticateToken, checkHospitalOwner, async (req, res) => {
  try{
    const { hospitalId, name, city, address, phone } = req.body;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    const h = await Hospital.findByIdAndUpdate(hospitalId, { name, city, address, phone: normPhone(phone || '') }, { new: true });
    if(!h) return res.status(404).json({ success: false, error: 'Hospital nahi mila' });
    res.json({ success: true, hospital: h, message: 'Settings Save ho gayi - Server pe' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;