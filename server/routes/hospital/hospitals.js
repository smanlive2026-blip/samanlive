// LOCATION: server/routes/hospital/hospitals.js - SEHATLIVE - V2 - FULL CODE - RESTORED - ENUM FIX
// RULE: Ye Dashboard wali File NAHI hai - Ye Hospital ki List / Detail / Request wali File hai
// RULE: /list + /detail + /doctors PUBLIC hai - Patient bina Login ke Hospital dekh sake
// RULE: /request + /my-hospitals PROTECTED hai - Sirf Login wala Request bhejega / Apna Hospital dekhega
// FIX: Enum wali Value galat aayi toh 500 mat do - Safe Value bana do
const express = require('express');
const Hospital = require('../../models/hospital/Hospital');
const Doctor = require('../../models/hospital/Doctor');
const { BloodBank } = require('../../models/hospital/BloodBank');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }
// FIX - Enum Safe - Jo List me hai wahi, nahi toh Default
function cleanSpec(v){ var list = ['General','Child','Skin','Heart','Bone','Eye','Dental','Women','Physio','Other']; var s = String(v || '').trim(); return list.includes(s) ? s : 'Other'; }
function cleanKind(v){ var list = ['hospital','clinic','pharmacy','diagnostics']; var s = String(v || '').trim(); return list.includes(s) ? s : 'hospital'; }

// ===== 1 - GET /api/hospital/list?city=&type=&q=&limit= - PUBLIC - Patient Hospital dekhega =====
// type: hospital / clinic / pharmacy / diagnostics / blood
// Example: /api/hospital/list?limit=10
// Example: /api/hospital/list?type=pharmacy&limit=50
// Example: /api/hospital/list?city=Surat&type=hospital
router.get('/list', async (req, res) => {
  try{
    const { city, type, q, limit } = req.query;
    // type=blood ho toh BloodBank se, baaki Hospital se
    if(type === 'blood' || type === 'blood_bank'){
      const f = { status: 'approved' };
      if(city) f.city = new RegExp(city, 'i');
      if(q) f.name = new RegExp(q, 'i');
      const list = await BloodBank.find(f).sort({ createdAt: -1 }).limit(Number(limit) || 50).lean();
      return res.json({ success: true, hospitals: list, bloodBanks: list });
    }
    const filter = { status: 'approved' };
    if(type && ['hospital','clinic','pharmacy','diagnostics'].includes(type)) filter.kind = type;
    if(city) filter.city = new RegExp(city, 'i');
    if(q) filter.name = new RegExp(q, 'i');
    const list = await Hospital.find(filter).sort({ createdAt: -1 }).limit(Number(limit) || 50).lean();
    res.json({ success: true, hospitals: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 2 - GET /api/hospital/detail?id=xxx - PUBLIC - Detail Page + Dashboard dono isko bulate hai =====
// Detail Page bina Login ke khulta hai, isliye ye PUBLIC hai
// Dashboard bhi isi se Hospital ka Naam / City / Phone lata hai
router.get('/detail', async (req, res) => {
  try{
    if(!req.query.id) return res.status(400).json({ success: false, error: 'Hospital ID dalo' });
    const h = await Hospital.findById(req.query.id).lean().catch(() => null);
    if(!h) return res.status(404).json({ success: false, error: 'Hospital nahi mila' });
    const doctors = await Doctor.find({ $or: [{ hospitalId: String(h._id) }, { clinicId: String(h._id) }], status: 'approved' }).lean().catch(() => []);
    res.json({ success: true, hospital: h, doctors });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 3 - GET /api/hospital/doctors?q=&specialization=&city= - PUBLIC - Search me Doctor dhoondhega =====
// Example: /api/hospital/doctors?q=Ramesh
// Example: /api/hospital/doctors?specialization=Child
router.get('/doctors', async (req, res) => {
  try{
    const { q, specialization, city } = req.query;
    const filter = { status: 'approved' };
    if(q) filter.name = new RegExp(q, 'i');
    if(specialization) filter.specialization = cleanSpec(specialization);
    if(city) filter.city = new RegExp(city, 'i');
    const list = await Doctor.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, doctors: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 4 - POST /api/hospital/request - PROTECTED - Hospital / Clinic / Pharmacy / Doctor / Blood ki Request =====
// Body - request.html se aata hai:
// Hospital: { name: 'Sharma Hospital', kind: 'hospital', ownerName: 'Ramesh', ownerPhone: '987...', city: 'Surat', area: 'Adajan', address: '', phone: '987...', message: '' }
// Clinic: { name: 'Sharma Clinic', kind: 'clinic', ... }
// Pharmacy: { name: 'Sharma Medical', kind: 'pharmacy', ... }
// Doctor: { name: 'Dr. Ramesh', kind: 'doctor', ownerName: 'Ramesh', ownerPhone: '987...', city: 'Surat', message: '... | Specialization: General' }
// Blood: { name: 'Sharma Blood Bank', kind: 'blood', ... }
router.post('/request', authenticateToken, async (req, res) => {
  try{
    const { name, kind, ownerName, ownerPhone, city, area, address, phone, message, specialization } = req.body;
    if(!name || !ownerName || !ownerPhone) return res.status(400).json({ success: false, error: 'Naam + Owner Naam + Phone dalo' });
    // Doctor ki Request - Doctor Model me jayegi - Admin wahan se Approve karega
    if(kind === 'doctor'){
      // Specialization Message me bhi aa sakta hai - '... | Specialization: General' - Wahan se bhi nikal lo
      var spec = specialization || 'General';
      if(message && message.indexOf('Specialization:') > -1){
        var m = message.split('Specialization:')[1];
        if(m) spec = m.trim();
      }
      const d = await Doctor.create({ name: String(name).trim(), phone: normPhone(phone || ownerPhone), specialization: cleanSpec(spec), city: city || '', area: area || '', status: 'pending' });
      return res.json({ success: true, data: d, message: 'Doctor Request chali gayi - Admin Approve karega' });
    }
    // Blood Bank ki Request - BloodBank Model me jayegi - Admin wahan se Approve karega
    if(kind === 'blood' || kind === 'blood_bank'){
      const b = await BloodBank.create({ name: String(name).trim(), ownerName: ownerName.trim(), ownerPhone: normPhone(ownerPhone), phone: normPhone(phone || ownerPhone), city: city || '', area: area || '', address: address || '', status: 'pending' });
      return res.json({ success: true, data: b, message: 'Blood Bank Request chali gayi - Admin Approve karega' });
    }
    // Baaki sab - Hospital Model me - kind se pata chalega Hospital hai ya Clinic ya Pharmacy
    // Pehle se isi Phone + Naam pe Pending hai toh dobara mat banao - Dobara Request ka Spam band
    const old = await Hospital.findOne({ name: String(name).trim(), ownerPhone: normPhone(ownerPhone), status: 'pending' });
    if(old) return res.json({ success: true, data: old, message: 'Request pehle se Pending hai - Admin Approve karega' });
    const h = await Hospital.create({ name: String(name).trim(), kind: cleanKind(kind), ownerName: ownerName.trim(), ownerPhone: normPhone(ownerPhone), phone: normPhone(phone || ownerPhone), city: city || '', area: area || '', address: address || '', status: 'pending' });
    res.json({ success: true, data: h, message: 'Request chali gayi - Admin Approve karega' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 5 - GET /api/hospital/my-hospitals - PROTECTED - Mera Hospital / Clinic / Pharmacy - Profile se =====
// Profile / Business Page ko apne Hospital chahiye toh ye API bulayega
// Phone se dhoondte hai - Kyunki ek Phone pe ek se zyada Hospital ho sakta hai
router.get('/my-hospitals', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user && req.user.phone);
    if(!phone) return res.json({ success: true, hospitals: [] });
    const list = await Hospital.find({ $or: [{ ownerPhone: phone }, { phone: phone }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, hospitals: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== 6 - POST /api/hospital/update - PROTECTED - Hospital ka Naam / City / Phone badlega =====
// Dashboard ke Settings se bhi yahi bulaya ja sakta hai - Dashboard wale /update se takrayega nahi, kyunki rasta alag hai
router.post('/update', authenticateToken, async (req, res) => {
  try{
    const { hospitalId, name, city, area, address, phone } = req.body;
    if(!hospitalId) return res.status(400).json({ success: false, error: 'hospitalId dalo' });
    // FIX - Sirf bheja hua Field Update hoga - Khali bheja toh purana udd nahi jayega
    var upd = {};
    if(name !== undefined && String(name).trim()) upd.name = String(name).trim();
    if(city !== undefined) upd.city = city || '';
    if(area !== undefined) upd.area = area || '';
    if(address !== undefined) upd.address = address || '';
    if(phone !== undefined && String(phone).trim()) upd.phone = normPhone(phone);
    const h = await Hospital.findByIdAndUpdate(hospitalId, upd, { new: true });
    if(!h) return res.status(404).json({ success: false, error: 'Hospital nahi mila' });
    res.json({ success: true, hospital: h, message: 'Hospital Update ho gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;