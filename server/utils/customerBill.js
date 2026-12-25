// LOCATION: server/utils/customerBill.js - V1 COMMON MY BILLS HELPER - FULL CODE
// Hotel, Shop, My Home, Hospital jahan bhi bill bane,
// wahan se saveCustomerBill() call karne par bill
// customer ke My Bills me save ho jayega

const CustomerBill = require('../models/CustomerBill');
const User = require('../models/User');

function phoneSaaf(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function number(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function saveCustomerBill(data) {
  try {
    const customerPhone = phoneSaaf(data.customerPhone);

    // Mobile number nahi hai to bill customer account se jud nahi payega
    if (customerPhone.length !== 10) return null;
    if (!data.sourceType || !data.sourceId) return null;
    if (!data.businessName || !data.billNo) return null;

    let userId = data.userId || null;

    // Login wala userId nahi mila to mobile number se account dhoondo
    if (!userId) {
      const user = await User.findOne({ phone: customerPhone })
        .select('_id')
        .lean();

      if (user) userId = user._id;
    }

    const items = (data.items || []).map(item => {
      const qty = number(item.qty ?? item.quantity) || 1;
      const rate = number(item.rate ?? item.price);
      const amount =
        item.amount !== undefined
          ? number(item.amount)
          : rate * qty;

      return {
        name: String(item.name || item.label || 'Item').trim(),
        qty,
        unit: String(item.unit || ''),
        rate,
        amount,
        note: String(item.note || '')
      };
    });

    const totalAmount = number(data.totalAmount ?? data.total);
    const paidAmount = number(data.paidAmount ?? data.paid);

    const billData = {
      userId,
      customerName: String(data.customerName || '').trim(),
      customerPhone,

      sourceType: data.sourceType,
      sourceId: String(data.sourceId),
      sourceLabel: String(data.sourceLabel || ''),

      businessId: String(data.businessId || ''),
      businessName: String(data.businessName).trim(),
      businessPhone: phoneSaaf(data.businessPhone),
      businessAddress: String(data.businessAddress || ''),
      businessLogo: String(data.businessLogo || ''),
      gstNo: String(data.gstNo || ''),
      fssaiNo: String(data.fssaiNo || ''),

      billNo: String(data.billNo),
      orderNo: String(data.orderNo || ''),
      tableNo: String(data.tableNo || ''),
      roomNo: String(data.roomNo || ''),

      items,

      subTotal: number(data.subTotal),
      discount: number(data.discount),
      gstPercent: number(data.gstPercent),
      gstAmount: number(data.gstAmount),
      deliveryCharge: number(data.deliveryCharge),
      otherCharge: number(data.otherCharge),

      totalAmount,
      paidAmount,
      dueAmount: Math.max(0, totalAmount - paidAmount),

      paymentMode: data.paymentMode || '',
      paymentStatus:
        data.paymentStatus ||
        (paidAmount >= totalAmount && totalAmount > 0
          ? 'paid'
          : paidAmount > 0
            ? 'partial'
            : 'pending'),

      paymentReference: String(data.paymentReference || ''),
      paymentAt: data.paymentAt || null,

      billStatus:
        data.billStatus ||
        (paidAmount >= totalAmount && totalAmount > 0
          ? 'paid'
          : paidAmount > 0
            ? 'partial'
            : 'generated'),

      issuedAt: data.issuedAt || new Date(),
      completedAt: data.completedAt || null,
      note: String(data.note || ''),
      meta: data.meta || {}
    };

    const bill = await CustomerBill.findOneAndUpdate(
      {
        sourceType: billData.sourceType,
        sourceId: billData.sourceId
      },
      { $set: billData },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return bill;
  } catch (error) {
    // My Bills save na ho to asli order/payment nahi rukna chahiye
    console.error('Customer bill save error:', error.message);
    return null;
  }
}

module.exports = {
  saveCustomerBill,
  phoneSaaf
};