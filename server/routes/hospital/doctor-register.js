// LOCATION: server/routes/hospital/doctor-register.js - SEHATLIVE - V1 - DOCTOR REGISTER
// RULE: Register Public hai - Bina Login ke hoga - Baaki sab Admin / Doctor ka hai
// RULE: Ek Phone pe ek Doctor - Dobara Register nahi hoga - Pehle wala dikhega
// FIX V2: Prefill joda - Main App ke User se Naam / Photo / City / Address Auto bharega - Doctor ko dobara type nahi karna padega
// FIX V3: Prefill + Register me coverPhoto (Banner) joda - Main App ke User ka Banner bhi Auto aayega - Dashboard me dobara lagane ki zaroorat nahi
// MOUNT: server.js me - app.use('/api/hospital/doctor', require('./routes/hospital/doctor-register'));

const express = require('express');
const Doctor = require('../../models/hospital/Doctor');
const User = require('../../models/User');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
function cleanSpec(v){ var list = ['General','Child','Skin','Heart','Bone','Eye','Dental','Women','Physio','Other']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Other'; }

// GET /api/hospital/doctor/register/prefill - LOGIN WALA - Main App ke User se Data lao - Form Auto bharega
router.get('/register/prefill', authenticateToken, async (req, res) => {
  try{
    var myPhone = normPhone(req.user && req.user.phone);
    var u = null;
    if(req.user && req.user._id) u = await User.findById(req.user._id).lean().catch(() => null);
    if(!u && myPhone) u = await User.findOne({ phone: myPhone }).lean();
    if(!u) return res.json({ success: true, prefill: null, message: 'Main App me Profile nahi mila - Haath se bharo' });
    // Default Address nikalo - Wahan Location bhi hai
    var addr = null;
    if(u.addresses && u.addresses.length) addr = u.addresses.find(function(a){ return a.isDefault; }) || u.addresses[0];
    var lat = 0, lng = 0;
    if(addr && addr.location && addr.location.coordinates && addr.location.coordinates.length === 2){ lng = addr.location.coordinates[0]; lat = addr.location.coordinates[1]; }
    if(!lat && u.currentLocation && u.currentLocation.coordinates && u.currentLocation.coordinates.length === 2){ lng = u.currentLocation.coordinates[0]; lat = u.currentLocation.coordinates[1]; }
    res.json({ success: true, prefill: {
      name: u.name || '',
      phone: normPhone(u.phone || ''),
      photo: u.photo || u.profilePic || u.avatar || '',
      coverPhoto: u.coverPhoto || '',
      city: (addr && addr.city) || u.city || '',
      area: (addr && addr.line2) || u.area || '',
      address: (addr && ((addr.line1 || '') + (addr.line2 ? ', ' + addr.line2 : ''))) || '',
      state: (addr && addr.state) || u.state || '',
      pincode: (addr && addr.pincode) || u.pincode || '',
      lat: lat, lng: lng
    }});
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/register - PUBLIC - Doctor khud Register karega - Bina Hospital ke
router.post('/register', async (req, res) => {
  try{
    var b = req.body || {};
    var name = String(b.name || '').trim();
    var phone = normPhone(b.phone);
    if(!name) return res.status(400).json({ success: false, error: 'Doctor ka Naam dalo' });
    if(phone.length !== 10) return res.status(400).json({ success: false, error: '10 digit Phone dalo' });
    var old = await Doctor.findOne({ phone: phone }).lean();
    if(old){
      if(old.status === 'approved') return res.status(400).json({ success: false, error: 'Is Phone se Doctor pehle se bana hua hai - Login karke Dashboard kholo', doctor: old });
      if(old.status === 'pending') return res.status(400).json({ success: false, error: 'Tumhara Register pehle se pending hai - Admin Approve karega', doctor: old });
      if(old.status === 'rejected') return res.status(400).json({ success: false, error: 'Tumhara Register Reject hua tha - Wajah: ' + (old.rejectReason || 'Admin se baat karo'), doctor: old });
      return res.status(400).json({ success: false, error: 'Is Phone se Doctor pehle se hai', doctor: old });
    }
    // Photo + Banner sirf http URL hogi - Base64 kabhi nahi - Main App wala hi Rule
    var photo = String(b.photo || '');
    if(photo && !photo.startsWith('http')) photo = '';
    var coverPhoto = String(b.coverPhoto || '');
    if(coverPhoto && !coverPhoto.startsWith('http')) coverPhoto = '';
    var d = await Doctor.create({
      name: name,
      phone: phone,
      specialization: cleanSpec(b.specialization),
      qualification: String(b.qualification || '').trim(),
      experienceYears: Number(b.experienceYears) || 0,
      fees: Number(b.fees) || 0,
      photo: photo,
      coverPhoto: coverPhoto,
      about: String(b.about || '').trim(),
      city: String(b.city || '').trim(),
      area: String(b.area || '').trim(),
      address: String(b.address || '').trim(),
      state: String(b.state || '').trim(),
      pincode: String(b.pincode || '').trim(),
      location: { lat: Number(b.lat) || 0, lng: Number(b.lng) || 0 },
      availableTime: String(b.availableTime || '10:00 - 13:00'),
      availableDays: Array.isArray(b.availableDays) ? b.availableDays.map(function(x){ return String(x); }) : ['Mon','Tue','Wed','Thu','Fri','Sat'],
      hospitalId: '',
      clinicId: '',
      isOnline: true,
      status: 'pending'
    });
    res.json({ success: true, doctor: d, message: 'Register ho gaya - Admin Approve karega - Phir Login karke Dashboard khulega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/status?phone=9876543210 - PUBLIC - Doctor apna Status check karega
router.get('/status', async (req, res) => {
  try{
    var phone = normPhone(req.query.phone);
    if(phone.length !== 10) return res.status(400).json({ success: false, error: '10 digit Phone dalo' });
    var d = await Doctor.findOne({ phone: phone }).lean();
    if(!d) return res.status(404).json({ success: false, error: 'Is Phone se koi Register nahi mila - Pehle Register karo' });
    res.json({ success: true, doctor: d, status: d.status, message: d.status === 'pending' ? 'Admin Approve karega - Thoda wait karo' : d.status === 'approved' ? 'Approved ho gaya - Login karke Dashboard kholo' : 'Reject ho gaya - Wajah: ' + (d.rejectReason || 'Admin se baat karo') });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/doctor/admin/pending - ADMIN - Kaun-kaun Doctor Approve hone ke liye khada hai
router.get('/admin/pending', authenticateToken, async (req, res) => {
  try{
    if(!(req.user && (req.user.role === 'admin' || req.user.isAdmin))) return res.status(403).json({ success: false, error: 'Sirf Admin dekh sakta hai' });
    var list = await Doctor.find({ status: 'pending' }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, doctors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/doctor/admin/approve - ADMIN - Doctor Approve / Reject karega
router.post('/admin/approve', authenticateToken, async (req, res) => {
  try{
    if(!(req.user && (req.user.role === 'admin' || req.user.isAdmin))) return res.status(403).json({ success: false, error: 'Sirf Admin kar sakta hai' });
    var id = req.body.id; var status = req.body.status; var reason = req.body.reason || '';
    if(!['approved','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    var d = await Doctor.findByIdAndUpdate(id, { status: status, rejectReason: status === 'rejected' ? reason : '' }, { new: true });
    if(!d) return res.status(404).json({ success: false, error: 'Doctor nahi mila' });
    res.json({ success: true, doctor: d, message: status === 'approved' ? 'Doctor Approved ho gaya' : 'Doctor Reject ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;