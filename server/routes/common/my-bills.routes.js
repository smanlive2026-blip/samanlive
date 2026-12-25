// LOCATION: server/routes/common/my-bills.routes.js - V1 MY BILLS API - FULL CODE
// MOUNT: app.use('/api/my-bills', require('./routes/common/my-bills.routes'))
// Customer ke saare bill: Hotel, Shop, My Home, Hospital sab yahan milenge
// Bill userId ya customer ke mobile number dono se dhoondha jayega

const express = require('express');
const router = express.Router();

const CustomerBill = require('../../models/CustomerBill');
const { authenticateToken } = require('../../middleware/authenticateToken');

function phoneSaaf(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function customerFilter(req) {
  const phone = phoneSaaf(req.user?.phone);

  const filter = [
    { userId: req.userId }
  ];

  if (phone.length === 10) {
    filter.push({ customerPhone: phone });
  }

  return { $or: filter };
}

async function puraneBillAccountSeJodo(req) {
  const phone = phoneSaaf(req.user?.phone);

  if (phone.length !== 10) return;

  // Bill banne ke samay customer login nahi tha,
  // lekin mobile number account wala tha to ab bill account se jud jayega
  await CustomerBill.updateMany(
    {
      customerPhone: phone,
      $or: [
        { userId: null },
        { userId: { $exists: false } }
      ]
    },
    {
      $set: { userId: req.userId }
    }
  );
}

// 1. CUSTOMER: Mere saare bill
router.get('/', authenticateToken, async (req, res) => {
  try {
    await puraneBillAccountSeJodo(req);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 20)
    );

    const filter = customerFilter(req);

    const sourceType = String(req.query.sourceType || '').trim();
    if (sourceType && sourceType !== 'all') {
      filter.sourceType = sourceType;
    }

    const status = String(req.query.status || '').trim();
    if (status && status !== 'all') {
      filter.billStatus = status;
    }

    const search = String(req.query.search || '').trim();
    if (search) {
      filter.$and = [{
        $or: [
          { businessName: { $regex: search, $options: 'i' } },
          { billNo: { $regex: search, $options: 'i' } },
          { orderNo: { $regex: search, $options: 'i' } }
        ]
      }];
    }

    // month=2026-12 bhejne par usi mahine ke bill
    const month = String(req.query.month || '').trim();
    if (/^\d{4}-\d{2}$/.test(month)) {
      const start = new Date(month + '-01T00:00:00');
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);

      filter.issuedAt = {
        $gte: start,
        $lt: end
      };
    }

    const [bills, total, summary] = await Promise.all([
      CustomerBill.find(filter)
        .sort({ issuedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      CustomerBill.countDocuments(filter),

      CustomerBill.aggregate([
        { $match: customerFilter(req) },
        {
          $group: {
            _id: null,
            totalBills: { $sum: 1 },
            totalAmount: { $sum: '$totalAmount' },
            paidAmount: { $sum: '$paidAmount' },
            dueAmount: { $sum: '$dueAmount' }
          }
        }
      ])
    ]);

    const sourceCounts = await CustomerBill.aggregate([
      { $match: customerFilter(req) },
      {
        $group: {
          _id: '$sourceType',
          count: { $sum: 1 },
          amount: { $sum: '$totalAmount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: bills,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      summary: summary[0] || {
        totalBills: 0,
        totalAmount: 0,
        paidAmount: 0,
        dueAmount: 0
      },
      sourceCounts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 2. CUSTOMER: Ek bill ki poori detail
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    await puraneBillAccountSeJodo(req);

    const bill = await CustomerBill.findOne({
      _id: req.params.id,
      ...customerFilter(req)
    }).lean();

    if (!bill) {
      return res.status(404).json({
        success: false,
        error: 'Bill nahi mila'
      });
    }

    res.json({
      success: true,
      data: bill
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;