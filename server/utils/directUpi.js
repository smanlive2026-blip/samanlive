// LOCATION: server/utils/directUpi.js - V1 COMMON SYSTEM - DIRECT UPI HELPER - FULL CODE
// Hotel, Shop, SehatLive sab me chalega
// Paisa seedha business owner ke UPI account me jayega
// Payment gateway nahi hai, isliye ye helper payment confirm nahi karta
// Final confirmation business owner soundbox/bank alert dekhkar karega

function saafUpiId(value) {
  return String(value || '').trim().toLowerCase();
}

function sahiUpiId(value) {
  const upiId = saafUpiId(value);
  return /^[a-z0-9._-]{2,}@[a-z][a-z0-9._-]{1,}$/i.test(upiId);
}

function saafReference(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 35);
}

function saafNote(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

function amountFormat(amount) {
  const number = Number(amount);

  if (!Number.isFinite(number) || number <= 0) {
    throw new Error('Payment amount sahi nahi hai');
  }

  return number.toFixed(2);
}

// Har order ke liye alag UPI payment link banega
function upiPaymentLink({
  upiId,
  upiName,
  amount,
  reference,
  note
}) {
  const finalUpiId = saafUpiId(upiId);

  if (!sahiUpiId(finalUpiId)) {
    throw new Error('Business owner ne sahi UPI ID nahi dala hai');
  }

  const params = new URLSearchParams({
    pa: finalUpiId,
    pn: String(upiName || 'Business').trim().slice(0, 50),
    am: amountFormat(amount),
    cu: 'INR'
  });

  const finalReference = saafReference(reference);
  if (finalReference) {
    params.set('tr', finalReference);
  }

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
    Math.max(Number(expiryMin || settings.qrExpiryMin) || 10, 3),
    30
  );

  const paymentLink = upiPaymentLink({
    upiId: settings.upiId,
    upiName: settings.upiName || businessName,
    amount: finalAmount,
    reference: finalReference,
    note: finalNote
  });

  return {
    enabled: true,
    method: 'direct-upi',
    upiId: saafUpiId(settings.upiId),
    upiName: settings.upiName || businessName || '',
    amount: finalAmount,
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