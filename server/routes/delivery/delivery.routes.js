// LOCATION: server/routes/delivery/delivery.routes.js - V2 - CUSTOMER TRACKING - FULL CODE
// server.js me ye line honi chahiye:
// app.use('/api/delivery', require('./routes/delivery/delivery.routes'));

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../../middleware/authenticateToken');
const DeliveryBoy = require('../../models/delivery/DeliveryBoy');
const DeliveryRequest = require('../../models/delivery/DeliveryRequest');

function galti(res, err) {
  console.error(err);
  res.status(500).json({ success: false, error: err.message });
}
function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}
async function meraAccount(userId) {
  return DeliveryBoy.findOne({ ownerId: userId });
}

// =====================================================
// 1. MERA DELIVERY PARTNER ACCOUNT
// =====================================================
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    res.json({ success: true, data: boy || null });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 2. CUSTOMER KE APNE ORDER - Delivery page par flow ke liye
//    GET /api/delivery/my-orders
//    Pehchan ya to customerId se, ya mobile number se
// =====================================================
router.get('/my-orders', authenticateToken, async (req, res) => {
  try {
    const phone = phoneSaaf(req.user && req.user.phone);
    const list = await DeliveryRequest.customerKeOrder(req.userId, phone);
    res.json({ success: true, total: list.length, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 3. PARTNER ACCOUNT BANAO - bante hi pending, admin approve karega
// =====================================================
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { name, phone, city, area, address, vehicle, vehicleNumber, photo } = req.body;

    if (!name || phoneSaaf(phone).length !== 10 || !city) {
      return res.status(400).json({
        success: false,
        error: 'Name, mobile number and city are required'
      });
    }

    const pehleSe = await meraAccount(req.userId);
    if (pehleSe) {
      return res.status(400).json({
        success: false,
        error: 'Your delivery account already exists',
        data: pehleSe
      });
    }

    const boy = await DeliveryBoy.create({
      ownerId: req.userId,
      name,
      phone: phoneSaaf(phone),
      city: String(city).trim(),
      area: area || '',
      address: address || '',
      vehicle: vehicle || 'bike',
      vehicleNumber: vehicleNumber || '',
      photo: photo || '',
      status: 'pending',
      online: false
    });

    res.json({
      success: true,
      message: 'Account created. Admin approval is pending.',
      data: boy,
      dashboard: '/delivery/dashboard.html'
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 4. JANKARI BADLO
// =====================================================
router.put('/my', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    if (!boy) return res.status(404).json({ success: false, error: 'Account not found' });

    ['name', 'city', 'area', 'address', 'vehicle', 'vehicleNumber', 'photo']
      .forEach(k => { if (req.body[k] !== undefined) boy[k] = req.body[k]; });
    if (req.body.phone) boy.phone = phoneSaaf(req.body.phone);

    await boy.save();
    res.json({ success: true, message: 'Saved', data: boy });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 5. ONLINE / OFFLINE
// =====================================================
router.patch('/online', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    if (!boy) return res.status(404).json({ success: false, error: 'Account not found' });

    if (boy.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: boy.status === 'pending'
          ? 'Admin approval is pending'
          : 'Your account is not active'
      });
    }

    boy.online = req.body.online !== undefined ? !!req.body.online : !boy.online;
    boy.lastSeenAt = new Date();
    if (req.body.lat && req.body.lng) {
      boy.location = {
        type: 'Point',
        coordinates: [Number(req.body.lng), Number(req.body.lat)]
      };
    }
    await boy.save();

    res.json({
      success: true,
      online: boy.online,
      message: boy.online ? 'You are online' : 'You are offline'
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 6. BUSINESS REQUEST BHEJE - shop, hotel, service sab yahin
// =====================================================
router.post('/request', authenticateToken, async (req, res) => {
  try {
    const { businessType, businessId, businessName, orderId, city,
            pickup, customerId, customer, customerPhone, drop, items, note,
            distanceKm, deliveryCharge, boyEarning, collectAmount,
            paymentMode } = req.body;

    if (!businessType || !businessId || !city || !customer ||
        phoneSaaf(customerPhone).length !== 10) {
      return res.status(400).json({
        success: false,
        error: 'Business, city, customer name and mobile number are required'
      });
    }

    const request = await DeliveryRequest.create({
      businessType, businessId,
      businessName: businessName || '',
      orderId: orderId || '',
      city: String(city).trim(),
      pickup: pickup || {},
      customerId: customerId || null,
      customer,
      customerPhone: phoneSaaf(customerPhone),
      drop: drop || {},
      items: items || '',
      note: note || '',
      distanceKm: Number(distanceKm || 0),
      deliveryCharge: Number(deliveryCharge || 0),
      boyEarning: Number(boyEarning || deliveryCharge || 0),
      collectAmount: Number(collectAmount || 0),
      paymentMode: paymentMode || 'cod'
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('delivery-request-new', {
        requestId: String(request._id),
        requestNo: request.requestNo,
        city: request.city,
        businessType: request.businessType,
        businessName: request.businessName
      });
    }

    res.json({
      success: true,
      message: 'Delivery request sent',
      requestNo: request.requestNo,
      otp: request.otp,
      data: request
    });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 7. NAYI REQUEST DEKHO - sirf apne sheher ki, online ho tab
// =====================================================
router.get('/requests', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    if (!boy) return res.status(404).json({ success: false, error: 'Account not found' });
    if (boy.status !== 'active') {
      return res.status(403).json({ success: false, error: 'Admin approval is pending' });
    }
    if (!boy.online) {
      return res.json({ success: true, online: false, data: [] });
    }

    const list = await DeliveryRequest.sheherKiNayi(boy.city);
    res.json({ success: true, online: true, city: boy.city, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 8. PARTNER KE APNE KAAM
// =====================================================
router.get('/my-requests', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    if (!boy) return res.status(404).json({ success: false, error: 'Account not found' });

    const list = await DeliveryRequest.mereKaam(boy._id, req.query.status);
    res.json({ success: true, data: list });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 9. REQUEST ACCEPT KARO - jo pehle karega, kaam uska
// =====================================================
router.post('/requests/:id/accept', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    if (!boy || boy.status !== 'active' || !boy.online) {
      return res.status(403).json({ success: false, error: 'Go online to accept requests' });
    }

    // Ek hi baar me check aur accept, taaki 2 boy ek kaam na le lein
    const request = await DeliveryRequest.findOneAndUpdate(
      { _id: req.params.id, status: 'new' },
      { status: 'accepted', assignedBoy: boy._id, acceptedAt: new Date() },
      { new: true }
    );

    if (!request) {
      return res.status(400).json({
        success: false,
        error: 'This request was already accepted by someone else'
      });
    }

    res.json({ success: true, message: 'Request accepted', data: request });
  } catch (err) { galti(res, err); }
});

// =====================================================
// 10. STATUS BADLO - picked, phir OTP se delivered
// =====================================================
router.patch('/requests/:id/status', authenticateToken, async (req, res) => {
  try {
    const boy = await meraAccount(req.userId);
    if (!boy) return res.status(404).json({ success: false, error: 'Account not found' });

    const request = await DeliveryRequest.findOne({
      _id: req.params.id,
      assignedBoy: boy._id
    }).select('+otp');
    if (!request) return res.status(404).json({ success: false, error: 'Request not found' });

    const status = req.body.status;

    if (status === 'picked') {
      if (request.status !== 'accepted') {
        return res.status(400).json({ success: false, error: 'Accept the request first' });
      }
      request.status = 'picked';
      request.pickedAt = new Date();
    } else if (status === 'delivered') {
      if (request.status !== 'picked') {
        return res.status(400).json({ success: false, error: 'Pick up the order first' });
      }
      if (String(req.body.otp || '') !== request.otp) {
        return res.status(400).json({ success: false, error: 'Wrong OTP' });
      }
      request.status = 'delivered';
      request.deliveredAt = new Date();

      boy.totalDelivery += 1;
      boy.totalEarning += request.boyEarning || 0;
      boy.lastSeenAt = new Date();
      await boy.save();
    } else if (status === 'cancel') {
      if (request.status === 'delivered') {
        return res.status(400).json({ success: false, error: 'Already delivered' });
      }
      request.status = 'cancel';
      request.cancelWajah = req.body.cancelWajah || '';
    } else {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    await request.save();
    res.json({ success: true, message: 'Updated', data: request });
  } catch (err) { galti(res, err); }
});

module.exports = router;