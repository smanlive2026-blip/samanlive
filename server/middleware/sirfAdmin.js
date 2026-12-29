// LOCATION: server/middleware/sirfAdmin.js - V1 - ADMIN TAALA - FULL CODE
// Sirf admin andar aayega. Admin matlab:
//   1. Jiska role 'admin' hai, ya
//   2. Jiska mobile .env ke ADMIN_PHONES me likha hai
// authenticateToken ke BAAD lagana hai, pehle nahi.

function phoneSaaf(p) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

function sirfAdmin(req, res, next) {
  const user = req.user || {};

  if (user.role === 'admin') return next();

  const adminPhones = String(process.env.ADMIN_PHONES || '')
    .split(',')
    .map(phoneSaaf)
    .filter(p => p.length === 10);

  if (adminPhones.length && adminPhones.includes(phoneSaaf(user.phone))) {
    return next();
  }

  return res.status(403).json({
    success: false,
    error: 'Ye sirf admin ke liye hai'
  });
}

module.exports = sirfAdmin;