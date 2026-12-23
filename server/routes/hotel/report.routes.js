// LOCATION: server/routes/hotel/report.routes.js - V1 HOTEL SYSTEM - BIKRI/KHARCHA/MUNAFA - FULL CODE
// MOUNT: app.use('/api/hotel/report', require('./routes/hotel/report.routes'))
const express = require('express');
const router = express.Router();
const FoodOrder = require('../../models/hotel/FoodOrder');
const Expense = require('../../models/hotel/Expense');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function apnaHotel(hotelId, userId){
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id hotelName gstNo');
}
function dateRange(req){
  if (req.query.month) {
    const [y,m] = req.query.month.split('-').map(Number);
    return { $gte:new Date(y,m-1,1), $lt:new Date(y,m,1) };
  }
  const din = req.query.date ? new Date(req.query.date) : new Date();
  const shuru = new Date(din); shuru.setHours(0,0,0,0);
  const khatam = new Date(shuru); khatam.setDate(khatam.getDate()+1);
  return { $gte:shuru, $lt:khatam };
}

// 1. MAIN REPORT - bikri, kharcha, munafa, udhaar sab ek jagah
router.get('/:hotelId', authenticateToken, async (req, res) => {
  try {
    const hotel = await apnaHotel(req.params.hotelId, req.userId);
    if (!hotel) return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const range = dateRange(req);

    const orders = await FoodOrder.find({ hotelId:req.params.hotelId,
      createdAt:range, status:'complete' }).lean();
    const kharche = await Expense.find({ hotelId:req.params.hotelId, date:range }).lean();

    const bikri = orders.reduce((s,o)=>s+o.totalAmount,0);
    const cashAaya = orders.filter(o=>o.paymentMode==='cash')
      .reduce((s,o)=>s+o.paidAmount,0);
    const upiAaya = orders.filter(o=>['upi','online','card'].includes(o.paymentMode))
      .reduce((s,o)=>s+o.paidAmount,0);
    const grahakUdhaar = orders.filter(o=>o.paymentStatus==='udhaar')
      .reduce((s,o)=>s+(o.totalAmount-o.paidAmount),0);
    const gst = orders.reduce((s,o)=>s+o.gstAmount,0);
    const totalKharcha = kharche.reduce((s,e)=>s+e.amount,0);
    const supplierUdhaar = kharche.reduce((s,e)=>s+Math.max(0,e.amount-e.paidAmount),0);

    res.json({ success:true, hotelName:hotel.hotelName,
      period:req.query.month || req.query.date || 'aaj',
      totalOrder:orders.length, bikri, cashAaya, upiAaya,
      grahakUdhaar, gst, totalKharcha, supplierUdhaar,
      munafa:bikri - totalKharcha,
      haathMeAaya:cashAaya + upiAaya - kharche.reduce((s,e)=>s+e.paidAmount,0) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. KAUNSA ITEM SABSE JYADA BIKA
router.get('/:hotelId/top-items', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const orders = await FoodOrder.find({ hotelId:req.params.hotelId,
      createdAt:dateRange(req), status:'complete' }).lean();
    const ginati = {};
    orders.forEach(o => o.items.forEach(i => {
      if (i.kotStatus === 'cancel') return;
      if (!ginati[i.name]) ginati[i.name] = { name:i.name, qty:0, paisa:0 };
      ginati[i.name].qty += i.qty;
      ginati[i.name].paisa += i.price * i.qty;
    }));
    const list = Object.values(ginati).sort((a,b)=>b.qty-a.qty).slice(0,20);
    res.json({ success:true, data:list });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. TABLE / PARCEL / ONLINE - kahan se kitna aaya
router.get('/:hotelId/order-type', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const orders = await FoodOrder.find({ hotelId:req.params.hotelId,
      createdAt:dateRange(req), status:'complete' }).lean();
    const hisab = {};
    orders.forEach(o => {
      if (!hisab[o.orderType]) hisab[o.orderType] = { type:o.orderType, order:0, bikri:0 };
      hisab[o.orderType].order++;
      hisab[o.orderType].bikri += o.totalAmount;
    });
    res.json({ success:true, data:Object.values(hisab) });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 4. PICHLE 7 DIN KA GRAPH - dashboard ke liye
router.get('/:hotelId/last7days', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const din = new Date(); din.setDate(din.getDate()-i); din.setHours(0,0,0,0);
      const agla = new Date(din); agla.setDate(agla.getDate()+1);
      const orders = await FoodOrder.find({ hotelId:req.params.hotelId,
        createdAt:{ $gte:din, $lt:agla }, status:'complete' }).lean();
      const kharche = await Expense.find({ hotelId:req.params.hotelId,
        date:{ $gte:din, $lt:agla } }).lean();
      data.push({ date:din.toISOString().slice(0,10),
        bikri:orders.reduce((s,o)=>s+o.totalAmount,0),
        kharcha:kharche.reduce((s,e)=>s+e.amount,0),
        order:orders.length });
    }
    res.json({ success:true, data });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;