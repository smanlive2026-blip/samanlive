// LOCATION: server/routes/hotel/stock.routes.js - V1 HOTEL SYSTEM - STOCK/KHARCHA/UDHAAR - FULL CODE
// MOUNT: app.use('/api/hotel/stock', require('./routes/hotel/stock.routes'))
const express = require('express');
const router = express.Router();
const StockItem = require('../../models/hotel/StockItem');
const Expense = require('../../models/hotel/Expense');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

// 1. STOCK LIST - kam wala upar dikhega
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const items = await StockItem.find({ hotelId:req.params.hotelId, isActive:true })
      .sort({ qty:1 }).lean();
    const kamWala = items.filter(i => i.qty <= i.lowQty);
    res.json({ success:true, count:items.length, kamWalaCount:kamWala.length,
               kamWala, data:items });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. STOCK ITEM BANAO
router.post('/add', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.body.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const item = new StockItem(req.body);
    await item.save();
    res.status(201).json({ success:true, data:item });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success:false, error:'Ye item stock me pehle se hai' });
    res.status(400).json({ success:false, error:err.message });
  }
});

// 3. SAMAAN AAYA - stock badhega + kharcha/udhaar bhi jud jayega, ek hi click me
router.post('/purchase', authenticateToken, async (req, res) => {
  try {
    const { hotelId, stockItemId, name, qty, unit, amount, paidAmount,
            supplierName, supplierPhone, paymentMode } = req.body;
    if (!await apnaHotel(hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    if (!name || !amount)
      return res.status(400).json({ success:false, error:'Samaan ka naam aur paisa jaruri hai' });

    let item = stockItemId ? await StockItem.findById(stockItemId)
      : await StockItem.findOne({ hotelId, name:new RegExp('^'+name+'$','i') });
    if (!item) item = new StockItem({ hotelId, name, unit:unit||'kg' });
    item.qty += Number(qty) || 0;
    if (qty && amount) item.purchasePrice = Math.round(amount / qty);
    if (supplierName) item.supplierName = supplierName;
    if (supplierPhone) item.supplierPhone = supplierPhone;
    await item.save();

    const kharcha = new Expense({
      hotelId, type:'purchase', title:(qty?qty+(unit||'kg')+' ':'')+name,
      amount, paidAmount:paidAmount ?? (paymentMode==='udhaar' ? 0 : amount),
      paymentMode:paymentMode||'cash', supplierName, supplierPhone,
      stockItemId:item._id, qty, unit, addedBy:req.userId
    });
    await kharcha.save();
    res.status(201).json({ success:true, stock:item, kharcha,
      udhaar:Math.max(0, kharcha.amount - kharcha.paidAmount) });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 4. SAMAAN KHARCH HUA - stock ghatao
router.post('/:id/use', authenticateToken, async (req, res) => {
  try {
    const item = await StockItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success:false, error:'Item nahi mila' });
    if (!await apnaHotel(item.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye item tumhara nahi hai' });
    item.qty = Math.max(0, item.qty - (Number(req.body.qty) || 0));
    await item.save();
    res.json({ success:true, data:item, kamHai:item.qty <= item.lowQty });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 5. KHARCHA JODO - bijli, gas, rent, chai pani
router.post('/expense/add', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.body.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const kharcha = new Expense({ ...req.body, addedBy:req.userId });
    await kharcha.save();
    res.status(201).json({ success:true, data:kharcha });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 6. KHARCHA LIST - mahina / type se
router.get('/expense/:hotelId', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const query = { hotelId:req.params.hotelId };
    if (req.query.type) query.type = req.query.type;
    if (req.query.month) { // 2026-12
      const [y,m] = req.query.month.split('-').map(Number);
      query.date = { $gte:new Date(y,m-1,1), $lt:new Date(y,m,1) };
    }
    const list = await Expense.find(query).sort({ date:-1 }).limit(500).lean();
    const total = list.reduce((s,e)=>s+e.amount,0);
    const udhaar = list.reduce((s,e)=>s+Math.max(0,e.amount-e.paidAmount),0);
    res.json({ success:true, count:list.length, totalKharcha:total,
               supplierUdhaar:udhaar, data:list });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 7. SUPPLIER KA UDHAAR CHUKTA
router.post('/expense/:id/pay', authenticateToken, async (req, res) => {
  try {
    const kharcha = await Expense.findById(req.params.id);
    if (!kharcha) return res.status(404).json({ success:false, error:'Entry nahi mili' });
    if (!await apnaHotel(kharcha.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye entry tumhari nahi hai' });
    kharcha.paidAmount += Number(req.body.amount) ||
      Math.max(0, kharcha.amount - kharcha.paidAmount);
    if (kharcha.paidAmount >= kharcha.amount) kharcha.paymentMode = 'cash';
    await kharcha.save();
    res.json({ success:true, data:kharcha,
      baki:Math.max(0, kharcha.amount - kharcha.paidAmount) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;