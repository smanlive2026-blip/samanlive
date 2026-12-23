// LOCATION: server/routes/hotel/photo.routes.js - V1 HOTEL SYSTEM - PHOTO GALLERY - FULL CODE
// MOUNT: app.use('/api/hotel/photo', require('./routes/hotel/photo.routes'))
// RULE: Photo sirf Cloudinary pe, disk pe kabhi nahi. Malik ka apna photo main profile se aayega, yahan nahi.
const express = require('express');
const router = express.Router();
const multer = require('multer');
const Hotel = require('../../models/hotel/Hotel');
const { authenticateToken } = require('../../middleware/authenticateToken');
const { cloudinary } = require('../../utils/cloudinary');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Sirf photo chalegi'), false);
  }
});

// 1. PHOTO DALO - type: banner / logo / gallery
router.post('/upload', authenticateToken, upload.single('photo'), async (req, res) => {
  try {
    const { hotelId, type } = req.body;
    if (!req.file) return res.status(400).json({ success:false, error:'Photo nahi aayi' });
    const hotel = await Hotel.findOne({ _id:hotelId, ownerId:req.userId });
    if (!hotel) return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    if (type === 'gallery' && hotel.gallery.length >= 20)
      return res.status(400).json({ success:false, error:'20 photo ho gayi, pehle purani hatao' });

    const dataURI = 'data:' + req.file.mimetype + ';base64,' +
                    Buffer.from(req.file.buffer).toString('base64');
    const result = await cloudinary.uploader.upload(dataURI, {
      folder: 'samanlive/hotels/' + hotelId,
      resource_type: 'image',
      transformation: [
        { width:1400, height:1000, crop:'limit' },
        { quality:'auto:good', fetch_format:'auto' }
      ]
    });
    const url = result.secure_url;

    if (type === 'banner') hotel.banner = url;
    else if (type === 'logo') hotel.logo = url;
    else {
      hotel.gallery.push(url);
      if (!hotel.banner) hotel.banner = url; // pehli photo hi banner ban jaye
    }
    await hotel.save();
    res.json({ success:true, url, banner:hotel.banner,
               logo:hotel.logo, gallery:hotel.gallery,
               message:'Photo lag gayi 📸' });
  } catch (err) {
    console.error('Hotel photo error:', err);
    res.status(500).json({ success:false, error:err.message });
  }
});

// 2. GALLERY SE PHOTO HATAO
router.delete('/:hotelId/gallery', authenticateToken, async (req, res) => {
  try {
    const hotel = await Hotel.findOne({ _id:req.params.hotelId, ownerId:req.userId });
    if (!hotel) return res.status(403).json({ success:false, error:'Ye hotel tumhara nahi hai' });
    hotel.gallery = hotel.gallery.filter(u => u !== req.body.url);
    if (hotel.banner === req.body.url) hotel.banner = hotel.gallery[0] || '';
    await hotel.save();
    res.json({ success:true, banner:hotel.banner, gallery:hotel.gallery,
               message:'Photo hata di' });
  } catch (err) { res.status(500).json({ success:false, error:err.message }); }
});

module.exports = router;