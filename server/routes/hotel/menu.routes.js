// LOCATION: server/routes/hotel/menu.routes.js - V1 HOTEL SYSTEM - MENU ADD/EDIT - FULL CODE
// MOUNT: app.use('/api/hotel/menu', require('./routes/hotel/menu.routes'))
const express = require('express');
const router = express.Router();
const MenuItem = require('../../models/hotel/MenuItem');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

// Malik ka hotel hai ya nahi, har baar check
async function apnaHotel(hotelId, userId) {
  return Hotel.findOne({ _id:hotelId, ownerId:userId }).select('_id');
}

// 1. MENU DEKHO - customer ke liye, bina login
router.get('/:hotelId', async (req, res) => {
  try {
    const { category, foodType, search } = req.query;
    const query = { hotelId:req.params.hotelId, isAvailable:true };
    if (category) query.category = category;
    if (foodType) query.foodType = foodType;
    if (search) query.name = new RegExp(search, 'i');
    const items = await MenuItem.find(query).sort({ category:1, sortOrder:1, name:1 }).lean();

    // Category wise group karke bhejo, customer page asaan padega
    const grouped = {};
    items.forEach(i => { (grouped[i.category] = grouped[i.category] || []).push(i); });
    res.json({ success:true, count:items.length, data:items, grouped });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. MALIK KA PURA MENU - band wala item bhi dikhega
router.get('/:hotelId/all', authenticateToken, async (req, res) => {
  try {
    if (!await apnaHotel(req.params.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    const items = await MenuItem.find({ hotelId:req.params.hotelId })
      .sort({ category:1, sortOrder:1, name:1 });
    res.json({ success:true, count:items.length, data:items });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 3. ITEM JODO - ek ek karke
router.post('/add', authenticateToken, async (req, res) => {
  try {
    const { hotelId, name, price } = req.body;
    if (!hotelId || !name || price === undefined)
      return res.status(400).json({ success:false, error:'Hotel, item ka naam aur price jaruri hai' });
    if (!await apnaHotel(hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });

    const item = new MenuItem(req.body);
    await item.save();
    res.status(201).json({ success:true, data:item });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 4. EK SAATH BAHUT ITEM - naya dhaba khule toh pura menu ek baar me
router.post('/bulk-add', authenticateToken, async (req, res) => {
  try {
    const { hotelId, items } = req.body;
    if (!hotelId || !Array.isArray(items) || !items.length)
      return res.status(400).json({ success:false, error:'Hotel aur items ki list bhejo' });
    if (!await apnaHotel(hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });

    const saaf = items.filter(i => i.name && i.price !== undefined)
      .map((i, n) => ({ ...i, hotelId, sortOrder:i.sortOrder ?? n }));
    const saved = await MenuItem.insertMany(saaf);
    res.status(201).json({ success:true, count:saved.length, data:saved });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 5. ITEM BADLO - price, naam, photo
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success:false, error:'Item nahi mila' });
    if (!await apnaHotel(item.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye item tumhara nahi hai' });
    delete req.body.hotelId;
    Object.assign(item, req.body);
    await item.save();
    res.json({ success:true, data:item });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 6. AAJ KHATAM HO GAYA - available on/off, ek click
router.patch('/:id/available', authenticateToken, async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success:false, error:'Item nahi mila' });
    if (!await apnaHotel(item.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye item tumhara nahi hai' });
    item.isAvailable = req.body.isAvailable !== undefined ? !!req.body.isAvailable : !item.isAvailable;
    await item.save();
    const io = req.app.get('io');
    if (io) io.emit('menu-changed', { hotelId:item.hotelId, itemId:item._id, isAvailable:item.isAvailable });
    res.json({ success:true, isAvailable:item.isAvailable,
      message: item.isAvailable ? item.name+' chalu ho gaya' : item.name+' aaj khatam' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 7. ITEM HATAO
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success:false, error:'Item nahi mila' });
    if (!await apnaHotel(item.hotelId, req.userId))
      return res.status(403).json({ success:false, error:'Ye item tumhara nahi hai' });
    await item.deleteOne();
    res.json({ success:true, message:'Item hata diya' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;