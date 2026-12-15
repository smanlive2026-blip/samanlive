// LOCATION: server/routes/hospital/pharmacy.js - SEHATLIVE - V2 - REAL API
// RULE: Auth 1 hi hai - Main wala AuthCore Token. Alag Token kabhi nahi banega.
// RULE: Cart Server pe nahi hai, Cart Frontend pe hai. Server pe sirf Order jayega.
// RULE: Pharmacy ka alag Model nahi hai - Pharmacy Hospital me kind='pharmacy' hai - Isliye pharmacyId = Hospital wali ID hai
// CHANGE: Neeche 4 Nayi API jodi hai - Dawai Add / Stock / Delete / Manual Order - Purani 6 API same hai
const express = require('express');
const Medicine = require('../../models/hospital/Medicine');
const PharmacyOrder = require('../../models/hospital/PharmacyOrder');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\\D/g,'').slice(-10); }

// GET /api/hospital/pharmacy/medicines?q=&city=&pharmacyId= - PUBLIC - Dawai Search - Patient ke liye - Stock 0 wali mat dikhao
router.get('/medicines', async (req, res) => {
  try{
    const { q, city, pharmacyId, type, limit = 50 } = req.query;
    const filter = { status: 'approved' };
    if(city) filter.city = new RegExp(city, 'i');
    if(pharmacyId) filter.pharmacyId = pharmacyId;
    if(type) filter.type = type;
    if(q) filter.$or = [{ name: new RegExp(q, 'i') }, { company: new RegExp(q, 'i') }];
    filter.stock = { $gt: 0 };
    const list = await Medicine.find(filter).sort({ name: 1 }).limit(Number(limit)).lean();
    res.json({ success: true, medicines: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/pharmacy/medicine?id=xxx - PUBLIC - Ek Dawai ka Detail
router.get('/medicine', async (req, res) => {
  try{
    const m = await Medicine.findById(req.query.id).lean();
    if(!m) return res.status(404).json({ success: false, error: 'Dawai nahi mili' });
    res.json({ success: true, medicine: m });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/pharmacy/order - PROTECTED - Dawai Order Karo - Cart se aayega
router.post('/order', authenticateToken, async (req, res) => {
  try{
    const { items, address, city, area, pincode, buyerName, buyerPhone, paymentMode, pharmacyId, pharmacyName } = req.body;
    if(!items || !Array.isArray(items) || !items.length) return res.status(400).json({ success: false, error: 'Cart khali hai - Pehle Dawai add karo' });
    if(!buyerName || !buyerPhone) return res.status(400).json({ success: false, error: 'Naam + Phone dalo' });
    if(!address) return res.status(400).json({ success: false, error: 'Delivery Address dalo' });
    let total = 0;
    const cleanItems = [];
    for(const it of items){
      const m = await Medicine.findById(it.medicineId).lean().catch(() => null);
      if(!m) continue;
      if((m.stock || 0) < (it.qty || 1)) return res.status(400).json({ success: false, error: m.name + ' ka Stock kam hai - Sirf ' + m.stock + ' bacha hai' });
      const qty = Number(it.qty) || 1;
      total += (m.price || 0) * qty;
      cleanItems.push({ medicineId: String(m._id), name: m.name, company: m.company || '', power: m.power || '', type: m.type || 'Tablet', price: m.price || 0, mrp: m.mrp || 0, qty, photo: m.photo || '' });
    }
    if(!cleanItems.length) return res.status(400).json({ success: false, error: 'Koi Dawai valid nahi hai' });
    const deliveryCharge = total >= 500 ? 0 : 30;
    const orderId = 'SL-PH-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10);
    const order = await PharmacyOrder.create({
      orderId, userId: String(req.user._id || ''),
      buyerName: buyerName.trim(), buyerPhone: normPhone(buyerPhone),
      address, city: city || '', area: area || '', pincode: pincode || '',
      pharmacyId: pharmacyId || '', pharmacyName: pharmacyName || '',
      items: cleanItems, total, deliveryCharge, grandTotal: total + deliveryCharge,
      paymentMode: paymentMode || 'cash', status: 'pending'
    });
    for(const ci of cleanItems){
      await Medicine.findByIdAndUpdate(ci.medicineId, { $inc: { stock: -ci.qty } }).catch(() => {});
    }
    res.json({ success: true, order, message: 'Dawai Order ho gaya - Pharmacy Confirm karegi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/pharmacy/my-orders - PROTECTED - Meri Dawai Order
router.get('/my-orders', authenticateToken, async (req, res) => {
  try{
    const phone = normPhone(req.user.phone);
    const list = await PharmacyOrder.find({ $or: [{ buyerPhone: phone }, { userId: String(req.user._id) }] }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, orders: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/hospital/pharmacy/orders?pharmacyId=xxx - PROTECTED - Pharmacy wala apni Order dekhega
router.get('/orders', authenticateToken, async (req, res) => {
  try{
    const { pharmacyId, status } = req.query;
    if(!pharmacyId) return res.status(400).json({ success: false, error: 'pharmacyId dalo' });
    const filter = { pharmacyId };
    if(status) filter.status = status;
    const list = await PharmacyOrder.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, orders: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// POST /api/hospital/pharmacy/order/status - PROTECTED - Pharmacy wala Status badlega
router.post('/order/status', authenticateToken, async (req, res) => {
  try{
    const { id, status } = req.body;
    if(!['pending','confirmed','packed','out','delivered','cancelled','rejected'].includes(status)) return res.status(400).json({ success: false, error: 'Galat Status' });
    const o = await PharmacyOrder.findByIdAndUpdate(id, { status }, { new: true });
    if(!o) return res.status(404).json({ success: false, error: 'Order nahi mili' });
    res.json({ success: true, order: o });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 1 - GET /api/hospital/pharmacy/medicines/all?pharmacyId= - DASHBOARD ke liye - Stock 0 wali bhi dikhegi =====
router.get('/medicines/all', authenticateToken, async (req, res) => {
  try{
    const { pharmacyId, q } = req.query;
    if(!pharmacyId) return res.status(400).json({ success: false, error: 'pharmacyId dalo' });
    const filter = { pharmacyId };
    if(q) filter.$or = [{ name: new RegExp(q, 'i') }, { company: new RegExp(q, 'i') }];
    const list = await Medicine.find(filter).sort({ name: 1 }).limit(200).lean();
    res.json({ success: true, medicines: list });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 2 - POST /api/hospital/pharmacy/medicines/add - Dawai Add karega =====
router.post('/medicines/add', authenticateToken, async (req, res) => {
  try{
    const { pharmacyId, name, company, price, stock, expiry, type } = req.body;
    if(!pharmacyId || !name || price === undefined) return res.status(400).json({ success: false, error: 'Pharmacy + Dawai Naam + Price dalo' });
    const m = await Medicine.create({
      name: String(name).trim(), company: company || '', price: Number(price) || 0,
      stock: Number(stock) || 0, expiry: expiry || '', type: type || 'Tablet',
      pharmacyId, status: 'approved'
    });
    res.json({ success: true, medicine: m, message: 'Dawai Add ho gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 3 - POST /api/hospital/pharmacy/medicines/stock - Stock +10 / -1 karega =====
router.post('/medicines/stock', authenticateToken, async (req, res) => {
  try{
    const { id, add } = req.body;
    if(!id || add === undefined) return res.status(400).json({ success: false, error: 'Dawai + Kitna dalo' });
    const m = await Medicine.findByIdAndUpdate(id, { $inc: { stock: Number(add) } }, { new: true });
    if(!m) return res.status(404).json({ success: false, error: 'Dawai nahi mili' });
    res.json({ success: true, medicine: m });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 4 - DELETE /api/hospital/pharmacy/medicines/:id - Dawai Delete karega =====
router.delete('/medicines/:id', authenticateToken, async (req, res) => {
  try{
    const m = await Medicine.findByIdAndDelete(req.params.id);
    if(!m) return res.status(404).json({ success: false, error: 'Dawai nahi mili' });
    res.json({ success: true, message: 'Dawai Delete ho gayi' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

// ===== NAYI API - 5 - POST /api/hospital/pharmacy/manual-order - Counter wala Manual Order =====
router.post('/manual-order', authenticateToken, async (req, res) => {
  try{
    const { pharmacyId, buyerName, medName, amount } = req.body;
    if(!pharmacyId || !buyerName || !medName) return res.status(400).json({ success: false, error: 'Naam + Dawai dalo' });
    const amt = Number(amount) || 0;
    const orderId = 'SL-PH-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10);
    // Stock se bhi ghatao - Agar wahi Dawai Stock me hai toh
    var med = await Medicine.findOne({ pharmacyId, name: new RegExp('^'+String(medName).trim()+'$', 'i') }).catch(()=>null);
    if(med && (med.stock || 0) > 0) await Medicine.findByIdAndUpdate(med._id, { $inc: { stock: -1 } }).catch(()=>{});
    const order = await PharmacyOrder.create({
      orderId, userId: String(req.user._id || ''), buyerName: buyerName.trim(), buyerPhone: '',
      address: 'Counter', city: '', area: '', pincode: '', pharmacyId, pharmacyName: '',
      items: [{ medicineId: med ? String(med._id) : '', name: medName, company: med ? med.company : '', price: amt, qty: 1 }],
      total: amt, deliveryCharge: 0, grandTotal: amt, paymentMode: 'cash', status: 'delivered'
    });
    res.json({ success: true, order, message: 'Manual Order ho gaya - Kamai me jud gaya' });
  }catch(e){ res.status(500).json({ success: false, error: e.message }); }
});

module.exports = router;