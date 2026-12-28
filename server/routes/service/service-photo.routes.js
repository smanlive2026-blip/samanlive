// LOCATION: server/routes/service/service-photo.routes.js - V1 - PHASE 1 PHOTO - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/service-photo', require('./routes/service/service-photo.routes'));
// Service ka apna photo system hai. Dukaan (shop-templates) se koi lena dena nahi.
// Photo Cloudinary par jayegi, folder: samanlive/service/<shopId>

const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticateToken } = require('../../middleware/authenticateToken');
const { ServiceShop } = require('../../models/service/ServiceShop');

let uploadToCloudinary = null;
try {
  uploadToCloudinary = require('../../utils/cloudinary').uploadToCloudinary;
} catch (e) { uploadToCloudinary = null; }

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Sirf photo chalegi'), false);
  }
});

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}

// Dukaan lao aur malik check karo
async function meriDukaan(req, res) {
  const shop = await ServiceShop.findById(req.params.shopId);
  if (!shop) {
    res.status(404).json({ success: false, error: 'Dukaan nahi mili' });
    return null;
  }
  if (String(shop.ownerId) !== String(req.userId)) {
    res.status(403).json({ success: false, error: 'Ye tumhari dukaan nahi hai' });
    return null;
  }
  return shop;
}

async function photoChadhao(file, shopId, kind) {
  if (!uploadToCloudinary) throw new Error('Photo wala system load nahi hua');
  const folder = 'samanlive/service/' + shopId + '/' + kind;
  const result = await uploadToCloudinary(file.buffer, folder, {});
  if (!result || !result.success || !result.url) {
    throw new Error((result && result.error) || 'Photo upload nahi hui');
  }
  return result.url;
}

// =====================================================
// 1. PHOTO LAGAO - logo / banner / owner / gallery / verification
//    POST /api/service-photo/:shopId/logo
//    POST /api/service-photo/:shopId/banner
//    POST /api/service-photo/:shopId/owner
//    POST /api/service-photo/:shopId/gallery    (caption bhi bhej sakte ho)
//    POST /api/service-photo/:shopId/verification (docType, docNumber)
//    Form me file ka naam: photo
// =====================================================
router.post('/:shopId/:kind', authenticateToken, upload.single('photo'),
  async (req, res) => {
    try {
      const kind = req.params.kind;
      if (!['logo', 'banner', 'owner', 'gallery', 'verification'].includes(kind)) {
        return res.status(400).json({ success: false, error: 'Galat photo type hai' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'Photo bhejo pehle' });
      }

      const shop = await meriDukaan(req, res);
      if (!shop) return;

      if (kind === 'gallery' && shop.gallery.length >= 10) {
        return res.status(400).json({
          success: false,
          error: 'Gallery me 10 photo ho gayi, pehle ek hatao'
        });
      }

      const url = await photoChadhao(req.file, shop._id, kind);

      if (kind === 'logo') { shop.logo = url; shop.photo = url; }
      if (kind === 'banner') shop.banner = url;
      if (kind === 'owner') shop.ownerPhoto = url;
      if (kind === 'gallery') {
        shop.gallery.push({
          url,
          caption: String(req.body.caption || '').trim(),
          kaam: String(req.body.kaam || '').trim()
        });
      }
      if (kind === 'verification') {
        shop.verification.docPhoto = url;
        shop.verification.docType = String(req.body.docType || '').trim();
        shop.verification.docNumber = String(req.body.docNumber || '').trim();
        shop.verification.status = 'pending';
        shop.verification.wajah = '';
      }

      await shop.save();
      res.json({
        success: true,
        message: 'Photo lag gayi',
        url,
        data: {
          logo: shop.logo, banner: shop.banner,
          ownerPhoto: shop.ownerPhoto, gallery: shop.gallery,
          verification: shop.verification
        }
      });
    } catch (err) { galti(res, err); }
  });

// =====================================================
// 2. GALLERY KI PHOTO HATAO
//    DELETE /api/service-photo/:shopId/gallery/:photoId
// =====================================================
router.delete('/:shopId/gallery/:photoId', authenticateToken, async (req, res) => {
  try {
    const shop = await meriDukaan(req, res);
    if (!shop) return;
    shop.gallery = shop.gallery.filter(
      g => String(g._id) !== String(req.params.photoId)
    );
    await shop.save();
    res.json({ success: true, message: 'Photo hata di', data: shop.gallery });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. PHOTO HATAO - logo / banner / owner
//    DELETE /api/service-photo/:shopId/logo
// =====================================================
router.delete('/:shopId/:kind', authenticateToken, async (req, res) => {
  try {
    const kind = req.params.kind;
    if (!['logo', 'banner', 'owner'].includes(kind)) {
      return res.status(400).json({ success: false, error: 'Galat photo type hai' });
    }
    const shop = await meriDukaan(req, res);
    if (!shop) return;
    if (kind === 'logo') { shop.logo = ''; shop.photo = ''; }
    if (kind === 'banner') shop.banner = '';
    if (kind === 'owner') shop.ownerPhoto = '';
    await shop.save();
    res.json({ success: true, message: 'Photo hata di' });
  } catch (err) { galti(res, err); }
});

module.exports = router;