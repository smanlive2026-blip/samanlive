// LOCATION: server/routes/hotel/review.routes.js - V1 HOTEL SYSTEM - RATING/REVIEW - FULL CODE
// MOUNT: app.use('/api/hotel/review', require('./routes/hotel/review.routes'))
const express = require('express');
const router = express.Router();
const HotelReview = require('../../models/hotel/HotelReview');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');

async function ratingTaazaKaro(hotelId){
  const sab = await HotelReview.find({ hotelId, isVisible:true }).select('rating');
  const kul = sab.length;
  const avg = kul ? Math.round((sab.reduce((s,r)=>s+r.rating,0)/kul)*10)/10 : 0;
  await Hotel.findByIdAndUpdate(hotelId, { rating:avg, totalReviews:kul });
  return { rating:avg, totalReviews:kul };
}

// 1. REVIEW LIST + HISAB - customer ko dikhega, bina login
router.get('/:hotelId', async (req, res) => {
  try {
    const reviews = await HotelReview.find({ hotelId:req.params.hotelId, isVisible:true })
      .sort({ createdAt:-1 }).limit(100).lean();
    const ginati = { 5:0, 4:0, 3:0, 2:0, 1:0 };
    reviews.forEach(r => ginati[r.rating]++);
    const avg = reviews.length
      ? Math.round((reviews.reduce((s,r)=>s+r.rating,0)/reviews.length)*10)/10 : 0;
    const hisaab = k => {
      const wale = reviews.filter(r => r[k] > 0);
      return wale.length
        ? Math.round((wale.reduce((s,r)=>s+r[k],0)/wale.length)*10)/10 : 0;
    };
    res.json({ success:true, rating:avg, totalReviews:reviews.length, ginati,
      foodRating:hisaab('foodRating'), serviceRating:hisaab('serviceRating'),
      cleanRating:hisaab('cleanRating'), data:reviews });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

// 2. REVIEW DO - bina login bhi chalega, naam phone star jaruri
router.post('/create', async (req, res) => {
  try {
    const { hotelId, customerName, customerPhone, rating } = req.body;
    if (!hotelId || !customerName || !customerPhone || !rating)
      return res.status(400).json({ success:false, error:'Naam, phone aur star jaruri hai' });
    const hotel = await Hotel.findById(hotelId);
    if (!hotel || !hotel.isLive)
      return res.status(404).json({ success:false, error:'Hotel live nahi hai' });
    if (String(customerPhone).replace(/\D/g,'').slice(-10) ===
        String(hotel.phone).replace(/\D/g,'').slice(-10))
      return res.status(400).json({ success:false, error:'Apne hi dhabe ko rating nahi de sakte' });

    const phone = String(customerPhone).replace(/\D/g,'').slice(-10);
    const review = await HotelReview.findOneAndUpdate(
      { hotelId, customerPhone:phone },
      { ...req.body, customerPhone:phone, isVisible:true },
      { upsert:true, new:true, runValidators:true });
    const taaza = await ratingTaazaKaro(hotelId);
    res.status(201).json({ success:true, data:review, ...taaza,
      message:'Rating ke liye dhanyavaad ⭐' });
  } catch (err) { res.status(400).json({ success:false, error:err.message }); }
});

// 3. MALIK JAWAB DE
router.patch('/:id/reply', authenticateToken, async (req, res) => {
  try {
    const review = await HotelReview.findById(req.params.id);
    if (!review) return res.status(404).json({ success:false, error:'Review nahi mila' });
    const hotel = await Hotel.findOne({ _id:review.hotelId, ownerId:req.userId });
    if (!hotel) return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    review.ownerReply = req.body.reply || '';
    review.ownerReplyAt = new Date();
    await review.save();
    res.json({ success:true, data:review });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;