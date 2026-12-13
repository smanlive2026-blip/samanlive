// LOCATION: server/routes/hospital/admin.js - FULL - V4 - SEHATLIVE ADMIN - MAIN ADMIN SE JUDA - NO LOGIN
// RULE: Main Admin me koi Login nahi hai, toh isme bhi koi Login nahi hoga
// RULE: Admin Request NAHI bhejega - Admin sirf Approve / Reject karega
// RULE: 401 Fix - Backend ab Token nahi maangega, isliye 401 aayega hi nahi

const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const Lab = require('../../models/hospital/Lab');
const Medicine = require('../../models/hospital/Medicine');
const Appointment = require('../../models/hospital/Appointment');
const LabBooking = require('../../models/hospital/LabBooking');
const PharmacyOrder = require('../../models/hospital/PharmacyOrder');
const Ambulance = require('../../models/hospital/Ambulance');
const { BloodBank, BloodRequest } = require('../../models/hospital/BloodBank');
const DiagnosticTest = require('../../models/hospital/DiagnosticTest');
const router = express.Router();

// NO LOGIN - Main Admin se juda hai toh alag Login kyu?
// Pehle yahan authenticateToken + ADMIN_PHONES wala Check tha - Wahi 401 de raha tha
// Ab adminAuth sirf aage bhej dega - Koi Token Check nahi, Koi Phone Check nahi
function adminAuth(req, res, next){
  req.user = { role:'admin', isAdmin:true };
  return next();
}

function isAdmin(req, res){
  // Main Admin me koi Login nahi hai, toh yahan bhi hamesha Admin maan lo
  return true;
}

// GET /api/hospital/admin/stats
router.get('/stats', adminAuth, async (req, res) => {
  try{
    if(!isAdmin(req, res)) return;
    const [
      totalHosp, pendingHosp, totalDoctors, pendingDoctors,
      totalLabs, pendingLabs, totalAppt, pendingAppt,
      totalOrders, pendingOrders, totalTests, totalBookings,
      totalAmbulance, totalBloodBank, pendingBloodReq
    ] = await Promise.all([
      Hospital.countDocuments(), Hospital.countDocuments({ status:'pending' }),
      Doctor.countDocuments(), Doctor.countDocuments({ status:'pending' }),
      Lab.countDocuments(), Lab.countDocuments({ status:'pending' }),
      Appointment.countDocuments(), Appointment.countDocuments({ status:'pending' }),
      PharmacyOrder.countDocuments(), PharmacyOrder.countDocuments({ status:'pending' }),
      DiagnosticTest.countDocuments(), LabBooking.countDocuments(),
      Ambulance.countDocuments(), BloodBank.countDocuments(),
      BloodRequest.countDocuments({ status:'pending' }),
    ]);
    res.json({ success:true, stats:{
      hospitals:{ total:totalHosp, pending:pendingHosp },
      doctors:{ total:totalDoctors, pending:pendingDoctors },
      labs:{ total:totalLabs, pending:pendingLabs },
      appointments:{ total:totalAppt, pending:pendingAppt },
      pharmacyOrders:{ total:totalOrders, pending:pendingOrders },
      tests:{ total:totalTests },
      labBookings:{ total:totalBookings },
      ambulances:{ total:totalAmbulance },
      bloodBanks:{ total:totalBloodBank },
      bloodRequests:{ pending:pendingBloodReq },
    }});
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// GET /api/hospital/admin/requests?type=hospital - Sab Pending Request - Ek hi jagah se
router.get('/requests', adminAuth, async (req, res) => {
  try{
    if(!isAdmin(req, res)) return;
    const type = req.query.type || 'all';
    const out = {};
    if(type === 'all' || type === 'hospital') out.hospitals = await Hospital.find({ status:'pending' }).sort({ createdAt:-1 }).lean();
    if(type === 'all' || type === 'doctor') out.doctors = await Doctor.find({ status:'pending' }).sort({ createdAt:-1 }).lean();
    if(type === 'all' || type === 'lab') out.labs = await Lab.find({ status:'pending' }).sort({ createdAt:-1 }).lean();
    if(type === 'all' || type === 'ambulance') out.ambulances = await Ambulance.find({ status:'pending' }).sort({ createdAt:-1 }).lean();
    if(type === 'all' || type === 'blood') out.bloodBanks = await BloodBank.find({ status:'pending' }).sort({ createdAt:-1 }).lean();
    if(type === 'all' || type === 'medicine') out.medicines = await Medicine.find({ status:'pending' }).sort({ createdAt:-1 }).lean();
    if(out.hospitals){
      if(type === 'clinic') out.hospitals = out.hospitals.filter(h => h.kind === 'clinic');
      if(type === 'pharmacy') out.hospitals = out.hospitals.filter(h => h.kind === 'pharmacy');
      if(type === 'hospital') out.hospitals = out.hospitals.filter(h => !h.kind || h.kind === 'hospital');
    }
    res.json({ success:true, ...out });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// POST /api/hospital/admin/approve - body: { type, id }
router.post('/approve', adminAuth, async (req, res) => {
  try{
    if(!isAdmin(req, res)) return;
    const { type, id } = req.body;
    if(!type || !id) return res.status(400).json({ success:false, error:'type + id dalo' });
    let Model = null;
    if(type === 'hospital' || type === 'clinic' || type === 'pharmacy' || type === 'diagnostics') Model = Hospital;
    else if(type === 'doctor') Model = Doctor;
    else if(type === 'lab') Model = Lab;
    else if(type === 'ambulance') Model = Ambulance;
    else if(type === 'blood') Model = BloodBank;
    else if(type === 'medicine') Model = Medicine;
    else return res.status(400).json({ success:false, error:'Galat type' });
    const doc = await Model.findByIdAndUpdate(id, { status:'approved', rejectReason:'' }, { new:true });
    if(!doc) return res.status(404).json({ success:false, error:'Nahi mila' });
    res.json({ success:true, data:doc, message: type + ' Approve ho gaya' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// POST /api/hospital/admin/reject - body: { type, id, reason }
router.post('/reject', adminAuth, async (req, res) => {
  try{
    if(!isAdmin(req, res)) return;
    const { type, id, reason } = req.body;
    if(!type || !id) return res.status(400).json({ success:false, error:'type + id dalo' });
    let Model = null;
    if(type === 'hospital' || type === 'clinic' || type === 'pharmacy' || type === 'diagnostics') Model = Hospital;
    else if(type === 'doctor') Model = Doctor;
    else if(type === 'lab') Model = Lab;
    else if(type === 'ambulance') Model = Ambulance;
    else if(type === 'blood') Model = BloodBank;
    else if(type === 'medicine') Model = Medicine;
    else return res.status(400).json({ success:false, error:'Galat type' });
    const doc = await Model.findByIdAndUpdate(id, { status:'rejected', rejectReason: reason || '' }, { new:true });
    if(!doc) return res.status(404).json({ success:false, error:'Nahi mila' });
    res.json({ success:true, data:doc, message: type + ' Reject ho gaya' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

// POST /api/hospital/admin/block - body: { type, id }
router.post('/block', adminAuth, async (req, res) => {
  try{
    if(!isAdmin(req, res)) return;
    const { type, id } = req.body;
    let Model = null;
    if(type === 'hospital' || type === 'clinic' || type === 'pharmacy' || type === 'diagnostics') Model = Hospital;
    else if(type === 'doctor') Model = Doctor;
    else if(type === 'lab') Model = Lab;
    else if(type === 'ambulance') Model = Ambulance;
    else if(type === 'blood') Model = BloodBank;
    else if(type === 'medicine') Model = Medicine;
    else return res.status(400).json({ success:false, error:'Galat type' });
    const doc = await Model.findByIdAndUpdate(id, { status:'blocked' }, { new:true });
    if(!doc) return res.status(404).json({ success:false, error:'Nahi mila' });
    res.json({ success:true, data:doc, message: type + ' Block ho gaya' });
  }catch(e){ res.status(500).json({ success:false, error:e.message }); }
});

module.exports = router;