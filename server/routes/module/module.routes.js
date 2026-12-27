// LOCATION: server/routes/module/module.routes.js - V1 - MODULE PASAND - FULL CODE
// server.js me ye line jodni hai:
// app.use('/api/modules', require('./routes/module/module.routes'));

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const ModuleUse = require('../../models/module/ModuleUse');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}

// =====================================================
// 1. MODULE KHULA, GIN LO (LOGIN WALA)
//    POST /api/modules/use/khana
// =====================================================
router.post('/use/:moduleId', authenticateToken, async (req, res) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim().toLowerCase();

    // Sirf chhote akshar, number aur beech me dash. Faltu naam andar nahi jayega.
    if (!/^[a-z0-9-]{1,40}$/.test(moduleId)) {
      return res.status(400).json({ success: false, error: 'Galat module naam hai' });
    }

    const record = await ModuleUse.ginLo(req.userId, moduleId);

    res.json({
      success: true,
      moduleId: record.moduleId,
      kitniBaar: record.kitniBaar
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. MERI PASAND (LOGIN WALA)
//    GET /api/modules/my-pasand
//    Sabse zyada khulne wale pehle, main app ke 8 button ke liye
// =====================================================
router.get('/my-pasand', authenticateToken, async (req, res) => {
  try {
    const pasand = await ModuleUse.meriPasand(req.userId, 8);
    res.json({ success: true, data: pasand });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. SABSE ZYADA CHALNE WALE (PUBLIC)
//    GET /api/modules/trending
//    Pichhle 7 din me sab logo ne kya sabse zyada khola
//    Naya banda aaye to main app par yahi dikhega
// =====================================================
router.get('/trending', async (req, res) => {
  try {
    const saatDinPehle = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const list = await ModuleUse.aggregate([
      { $match: { aakhriBaar: { $gte: saatDinPehle } } },
      { $group: {
          _id: '$moduleId',
          kulBaar: { $sum: '$kitniBaar' },
          kitneLog: { $sum: 1 }
      } },
      { $sort: { kulBaar: -1 } },
      { $limit: 12 }
    ]);

    res.json({
      success: true,
      data: list.map(x => ({
        moduleId: x._id,
        kulBaar: x.kulBaar,
        kitneLog: x.kitneLog
      }))
    });
  } catch (err) { galti(res, err); }
});

module.exports = router;