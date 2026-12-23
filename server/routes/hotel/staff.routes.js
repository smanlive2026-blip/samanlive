// LOCATION: server/routes/hotel/staff.routes.js - V1 HOTEL SYSTEM - STAFF/HAZIRI/SALARY - FULL CODE
// MOUNT: app.use('/api/hotel/staff', require('./routes/hotel/staff.routes'))
const express = require('express');
const router = express.Router();
const HotelStaff = require('../../models/hotel/HotelStaff');
const Expense = require('../../models/hotel/Expense');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}
const aajKiDate = () => new Date().toISOString().slice(0,10); // 2026-12-23

// 1. STAFF LIST - aaj hazir hai ya nahi, saath me
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const staff = await HotelStaff.find({ hotelId:req.params.hotelId, isActive:true })
      .select('-pin').lean();
    const aaj = aajKiDate();
    staff.forEach(s => {
      const entry = (s.attendance||[]).find(a => a.date === aaj);
      s.aajStatus = entry ? entry.status : 'nahi-lagi';
      s.totalAdvance = (s.advances||[]).filter(a=>!a.settled)
        .reduce((sum,a)=>sum+a.amount,0);
    });
    res.json({ success:true, count:staff.length, data:staff });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. STAFF JODO
router.post('/add', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.body.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    if (!req.body.name)
      return res.status(400).json({ success:false, error:'Staff ka naam jaruri hai' });
    const staff = new HotelStaff(req.body);
    await staff.save();
    res.status(201).json({ success:true, data:staff });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 3. HAZIRI LAGAO - ek click, dobara lagaye toh badal jayegi
router.post('/:id/haziri', authenticateToken, async (req, res) => {
  try {
    const staff = await HotelStaff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success:false, error:'Staff nahi mila' });
    if (!await apnaHotel(staff.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye staff tumhara nahi hai' });
    const date = req.body.date || aajKiDate();
    const status = req.body.status || 'present';
    const purani = staff.attendance.find(a => a.date === date);
    if (purani) purani.status = status;
    else staff.attendance.push({ date, status });
    await staff.save();
    res.json({ success:true, name:staff.name, date, status });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 4. SABKI HAZIRI EK SAATH - subah ek screen se
router.post('/haziri/all', authenticateToken, async (req, res) => {
  try {
    const { hotelId, list } = req.body; // list: [{staffId, status}]
    if (!await apnaHotel(hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const date = req.body.date || aajKiDate();
    for (const row of (list || [])) {
      const staff = await HotelStaff.findOne({ _id:row.staffId, hotelId });
      if (!staff) continue;
      const purani = staff.attendance.find(a => a.date === date);
      if (purani) purani.status = row.status || 'present';
      else staff.attendance.push({ date, status:row.status || 'present' });
      await staff.save();
    }
    res.json({ success:true, message:'Haziri lag gayi', date });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 5. ADVANCE DIYA
router.post('/:id/advance', authenticateToken, async (req, res) => {
  try {
    const staff = await HotelStaff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success:false, error:'Staff nahi mila' });
    if (!await apnaHotel(staff.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye staff tumhara nahi hai' });
    const amount = Number(req.body.amount);
    if (!amount) return res.status(400).json({ success:false, error:'Paisa kitna diya, wo bhejo' });
    staff.advances.push({ amount, note:req.body.note || '' });
    await staff.save();
    const total = staff.advances.filter(a=>!a.settled).reduce((s,a)=>s+a.amount,0);
    res.json({ success:true, name:staff.name, totalAdvance:total });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 6. SALARY KA HISAB - mahine ka, haziri ke hisaab se
router.get('/:id/salary', authenticateToken, async (req, res) => {
  try {
    const staff = await HotelStaff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success:false, error:'Staff nahi mila' });
    if (!await apnaHotel(staff.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye staff tumhara nahi hai' });

    const month = req.query.month || aajKiDate().slice(0,7); // 2026-12
    const [y,m] = month.split('-').map(Number);
    const mahineKeDin = new Date(y, m, 0).getDate();
    const entries = staff.attendance.filter(a => a.date.startsWith(month));
    const present = entries.filter(a=>a.status==='present').length;
    const half = entries.filter(a=>a.status==='half').length;
    const absent = entries.filter(a=>a.status==='absent').length;
    const kaamKeDin = present + (half * 0.5);
    const perDay = staff.monthlySalary / mahineKeDin;
    const bantiSalary = Math.round(perDay * kaamKeDin);
    const advance = staff.advances.filter(a=>!a.settled).reduce((s,a)=>s+a.amount,0);

    res.json({ success:true, name:staff.name, month, mahineKeDin,
      present, half, absent, monthlySalary:staff.monthlySalary,
      bantiSalary, advanceKatega:advance,
      denaHai:Math.max(0, bantiSalary - advance) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 7. SALARY DE DI - kharche me bhi jud jayegi, advance kat jayega
router.post('/:id/salary-pay', authenticateToken, async (req, res) => {
  try {
    const staff = await HotelStaff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success:false, error:'Staff nahi mila' });
    if (!await apnaHotel(staff.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye staff tumhara nahi hai' });

    const month = req.body.month || aajKiDate().slice(0,7);
    const amount = Number(req.body.amount);
    if (!amount) return res.status(400).json({ success:false, error:'Salary kitni di, wo bhejo' });

    staff.salaryPaid.push({ month, amount, mode:req.body.mode || 'cash' });
    staff.advances.forEach(a => a.settled = true);
    await staff.save();

    await new Expense({ hotelId:staff.hotelId, type:'salary',
      title:staff.name+' salary '+month, amount, paidAmount:amount,
      paymentMode:req.body.mode || 'cash', staffId:staff._id,
      addedBy:req.userId }).save();

    res.json({ success:true, message:staff.name+' ki salary ho gayi', amount });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 8. STAFF HATAO
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const staff = await HotelStaff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success:false, error:'Staff nahi mila' });
    if (!await apnaHotel(staff.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye staff tumhara nahi hai' });
    staff.isActive = false;
    await staff.save();
    res.json({ success:true, message:'Staff hata diya' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;