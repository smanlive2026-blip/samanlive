// LOCATION: server/utils/directUpi.js - V2 COMMON SYSTEM - DIRECT UPI PAYMENT - FULL CODE
// V2: UPI app link se merchant reference "tr" hataya gaya
// Kuch UPI apps tr wale link ko merchant payment samajhkar
// personal/soundbox UPI par "limit reached" error de dete the
// QR aur UPI app dono ke liye simple payment link banega

function saafUpiId(value) {
  return String(value || '').trim().toLowerCase();
}

function sahiUpiId(value) {
  const upiId = saafUpiId(value);
  return /^[a-z0-9._-]{2,}@[a-z][a-z0-9._-]{1,}$/i.test(upiId);
}

function saafReference(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 35);
}

function saafNote(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

function amountFormat(amount) {
  const number = Number(amount);

  if (!Number.isFinite(number) || number <= 0) {
    throw new Error('Payment amount sahi nahi hai');
  }

  return number.toFixed(2);
}

// Simple Direct UPI link
// Isme "tr" nahi bhejna hai, warna kuch UPI apps
// ise merchant transaction samajhkar rok dete hain
function upiPaymentLink({
  upiId,
  upiName,
  amount,
  note
}) {
  const finalUpiId = saafUpiId(upiId);

  if (!sahiUpiId(finalUpiId)) {
    throw new Error('Business owner ne sahi UPI ID nahi dala hai');
  }

  const params = new URLSearchParams({
    pa: finalUpiId,
    pn: String(upiName || 'Business')
      .replace(/[^a-zA-Z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 50) || 'Business',
    am: amountFormat(amount),
    cu: 'INR'
  });

  const finalNote = saafNote(note);

  if (finalNote) {
    params.set('tn', finalNote);
  }

  return 'upi://pay?' + params.toString();
}

// Customer page ko bhejne ke liye complete payment information
function directUpiPaymentInfo({
  paymentSettings,
  businessName,
  amount,
  reference,
  note,
  expiryMin
}) {
  const settings = paymentSettings || {};

  if (!settings.directUpiEnabled || !settings.upiId) {
    return {
      enabled: false,
      message: 'Direct UPI payment abhi chalu nahi hai'
    };
  }

  const finalAmount = Number(amountFormat(amount));
  const finalReference = saafReference(reference);
  const finalNote = saafNote(note);

  const finalExpiryMin = Math.min(
    Math.max(
      Number(expiryMin || settings.qrExpiryMin) || 10,
      3
    ),
    30
  );

  const paymentLink = upiPaymentLink({
    upiId: settings.upiId,
    upiName: settings.upiName || businessName,
    amount: finalAmount,
    note: finalNote
  });

  return {
    enabled: true,
    method: 'direct-upi',
    upiId: saafUpiId(settings.upiId),
    upiName: settings.upiName || businessName || '',
    amount: finalAmount,

    // Reference sirf hamari website par dikhane ke liye hai
    // UPI link ke andar nahi bheja jayega
    reference: finalReference,
    note: finalNote,

    paymentLink,
    qrText: paymentLink,

    expiryMin: finalExpiryMin,
    expiresAt: new Date(
      Date.now() + finalExpiryMin * 60000
    ).toISOString(),

    soundboxAvailable: !!settings.soundboxAvailable,
    utrRequired: !!settings.utrRequired,

    message:
      'Payment seedha business owner ke UPI account me jayega'
  };
}

module.exports = {
  saafUpiId,
  sahiUpiId,
  saafReference,
  saafNote,
  amountFormat,
  upiPaymentLink,
  directUpiPaymentInfo
};