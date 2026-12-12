// LOCATION: server/routes/hospital/pharmacy.js - SEHATLIVE - V1
// RULE: Auth 1 hi hai - Main wala AuthCore Token. Alag Token kabhi nahi banega.
// RULE: Cart Server pe nahi hai, Cart Frontend pe hai - pharmacy-core.js me. Server pe sirf Order jayega.

const express = require('express');
const Medicine = require('../../models/hospital/Medicine');
const PharmacyOrder = require('../../models/hospital/PharmacyOrder');
const { authenticateToken } = require('../../middleware/authenticateToken');
const router = express.Router();

function normPhone(p){ return String(p || '').replace(/\D/g,'').slice(-10); }

// GET /api/hospital/pharmacy/medicines?q=&city=&pharmacyId= - PUBLIC - Dawai Search
router.get('/medicines', async (req, res) => {
  try{
    const { q, city, pharmacyId, type, limit = 50 } = req.query;
    const filter = { status: 'approved' };
    if(city) filter.city = new RegExp(city, 'i');
    if(pharmacyId) filter.pharmacyId = pharmacyId;
    if(type) filter.type = type;
    if(q) filter.$or = [{ name: new RegExp(q, 'i') }, { company: new RegExp(q, 'i') }];
    // Stock 0 wali Dawai mat dikhao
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

    // Total Server pe dobara nikalenge - Frontend wale Total pe bharosa nahi karenge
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

    const deliveryCharge = total >= 500 ? 0 : 30; // 500 se upar Free Delivery
    const orderId = 'SL-PH-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10);

    const order = await PharmacyOrder.create({
      orderId, userId: String(req.user._id || ''),
      buyerName: buyerName.trim(), buyerPhone: normPhone(buyerPhone),
      address, city: city || '', area: area || '', pincode: pincode || '',
      pharmacyId: pharmacyId || (cleanItems[0] && ''), pharmacyName: pharmacyName || '',
      items: cleanItems, total, deliveryCharge, grandTotal: total + deliveryCharge,
      paymentMode: paymentMode || 'cash', status: 'pending'
    });

    // Stock kam karo - Order ho gaya toh Stock ghatna chahiye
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

module.exports = router;