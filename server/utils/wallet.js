// LOCATION: server/utils/wallet.js - V1 - WALLET ENGINE - FULL CODE
// Koi bhi file yahi bulayegi. Apna hisaab koi nahi banayega.
//   const Wallet = require('../utils/wallet');
//   await Wallet.paisaJodo({ ownerType:'service', ownerId:shopId, amount:200,
//     reason:'advance', sourceType:'service', sourceId:bookingId,
//     sourceNo:'SRV1234', chabi:'service:SRV1234:advance' });

const Wallet = require('../models/wallet/Wallet');
const WalletEntry = require('../models/wallet/WalletEntry');

function rakamSaaf(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

async function walletLaao(ownerType, ownerId, extra) {
  if (!ownerType || !ownerId) throw new Error('Wallet kiska hai ye batao');
  return Wallet.laao(ownerType, ownerId, extra);
}

// Record banao, chabi takraye to purana wala de do, paisa do baar nahi judega
async function recordBanao(data) {
  try {
    return { entry: await WalletEntry.create(data), naya: true };
  } catch (e) {
    if (e.code === 11000 && data.chabi) {
      const purana = await WalletEntry.findOne({ chabi: data.chabi });
      if (purana) return { entry: purana, naya: false };
    }
    throw e;
  }
}

async function chabiPehleSeHai(chabi) {
  if (!chabi) return null;
  return WalletEntry.findOne({ chabi }).lean();
}

// =====================================================
// PAISA JODO - balance badhega
// =====================================================
async function paisaJodo(opt) {
  const amount = rakamSaaf(opt.amount);
  if (amount <= 0) throw new Error('Rakam sahi likho');

  const pehle = await chabiPehleSeHai(opt.chabi);
  if (pehle) return { hoGaya: false, dohra: true, entry: pehle };

  const w = await walletLaao(opt.ownerType, opt.ownerId, opt);
  if (w.band) throw new Error('Wallet band hai');

  const naya = await Wallet.findByIdAndUpdate(w._id, {
    $inc: { balance: amount, totalAaya: amount }
  }, { new: true });

  const { entry } = await recordBanao({
    walletId: w._id, ownerType: opt.ownerType, ownerId: opt.ownerId,
    type: 'credit', amount,
    reason: opt.reason, title: opt.title || '', note: opt.note || '',
    sourceType: opt.sourceType || '', sourceId: String(opt.sourceId || ''),
    sourceNo: opt.sourceNo || '',
    balanceAfter: naya.balance, holdAfter: naya.holdBalance,
    chabi: opt.chabi || ''
  });
  return { hoGaya: true, wallet: naya, entry };
}

// =====================================================
// PAISA KAATO - balance kam hoga, balance se zyada nahi katega
// =====================================================
async function paisaKaato(opt) {
  const amount = rakamSaaf(opt.amount);
  if (amount <= 0) throw new Error('Rakam sahi likho');

  const pehle = await chabiPehleSeHai(opt.chabi);
  if (pehle) return { hoGaya: false, dohra: true, entry: pehle };

  const w = await walletLaao(opt.ownerType, opt.ownerId, opt);
  if (w.band) throw new Error('Wallet band hai');

  // Ek saath do jagah se kate to bhi balance minus me nahi jayega
  const naya = await Wallet.findOneAndUpdate(
    { _id: w._id, balance: { $gte: amount } },
    { $inc: { balance: -amount, totalGaya: amount } },
    { new: true }
  );
  if (!naya) throw new Error('Wallet me itna paisa nahi hai');

  const { entry } = await recordBanao({
    walletId: w._id, ownerType: opt.ownerType, ownerId: opt.ownerId,
    type: 'debit', amount,
    reason: opt.reason, title: opt.title || '', note: opt.note || '',
    sourceType: opt.sourceType || '', sourceId: String(opt.sourceId || ''),
    sourceNo: opt.sourceNo || '',
    balanceAfter: naya.balance, holdAfter: naya.holdBalance,
    chabi: opt.chabi || ''
  });
  return { hoGaya: true, wallet: naya, entry };
}

// =====================================================
// PAISA ROKO - advance aaya, kaam pura nahi hua
// Dikhenga par nikal nahi payega
// =====================================================
async function paisaRoko(opt) {
  const amount = rakamSaaf(opt.amount);
  if (amount <= 0) throw new Error('Rakam sahi likho');

  const pehle = await chabiPehleSeHai(opt.chabi);
  if (pehle) return { hoGaya: false, dohra: true, entry: pehle };

  const w = await walletLaao(opt.ownerType, opt.ownerId, opt);
  if (w.band) throw new Error('Wallet band hai');

  const naya = await Wallet.findByIdAndUpdate(w._id, {
    $inc: { holdBalance: amount, totalAaya: amount }
  }, { new: true });

  const { entry } = await recordBanao({
    walletId: w._id, ownerType: opt.ownerType, ownerId: opt.ownerId,
    type: 'hold', amount,
    reason: opt.reason || 'advance', title: opt.title || '',
    note: opt.note || 'Kaam pura hone par chhutega',
    sourceType: opt.sourceType || '', sourceId: String(opt.sourceId || ''),
    sourceNo: opt.sourceNo || '',
    balanceAfter: naya.balance, holdAfter: naya.holdBalance,
    chabi: opt.chabi || ''
  });
  return { hoGaya: true, wallet: naya, entry };
}

// =====================================================
// RUKA PAISA CHHODO - kaam ho gaya, ab nikal sakta hai
// =====================================================
async function paisaChhodo(opt) {
  const amount = rakamSaaf(opt.amount);
  if (amount <= 0) throw new Error('Rakam sahi likho');

  const pehle = await chabiPehleSeHai(opt.chabi);
  if (pehle) return { hoGaya: false, dohra: true, entry: pehle };

  const w = await walletLaao(opt.ownerType, opt.ownerId, opt);

  const naya = await Wallet.findOneAndUpdate(
    { _id: w._id, holdBalance: { $gte: amount } },
    { $inc: { holdBalance: -amount, balance: amount } },
    { new: true }
  );
  if (!naya) throw new Error('Itna ruka paisa hai hi nahi');

  const { entry } = await recordBanao({
    walletId: w._id, ownerType: opt.ownerType, ownerId: opt.ownerId,
    type: 'release', amount,
    reason: opt.reason || 'kaam_earning', title: opt.title || '',
    note: opt.note || 'Kaam pura, paisa chhut gaya',
    sourceType: opt.sourceType || '', sourceId: String(opt.sourceId || ''),
    sourceNo: opt.sourceNo || '',
    balanceAfter: naya.balance, holdAfter: naya.holdBalance,
    chabi: opt.chabi || ''
  });
  return { hoGaya: true, wallet: naya, entry };
}

// =====================================================
// RUKA PAISA WAPAS - kaam cancel, advance customer ko gaya
// =====================================================
async function rukaWapas(opt) {
  const amount = rakamSaaf(opt.amount);
  if (amount <= 0) throw new Error('Rakam sahi likho');

  const pehle = await chabiPehleSeHai(opt.chabi);
  if (pehle) return { hoGaya: false, dohra: true, entry: pehle };

  const w = await walletLaao(opt.ownerType, opt.ownerId, opt);

  const naya = await Wallet.findOneAndUpdate(
    { _id: w._id, holdBalance: { $gte: amount } },
    { $inc: { holdBalance: -amount, totalGaya: amount } },
    { new: true }
  );
  if (!naya) throw new Error('Itna ruka paisa hai hi nahi');

  const { entry } = await recordBanao({
    walletId: w._id, ownerType: opt.ownerType, ownerId: opt.ownerId,
    type: 'debit', amount,
    reason: opt.reason || 'refund', title: opt.title || '',
    note: opt.note || 'Kaam cancel, ruka paisa wapas',
    sourceType: opt.sourceType || '', sourceId: String(opt.sourceId || ''),
    sourceNo: opt.sourceNo || '',
    balanceAfter: naya.balance, holdAfter: naya.holdBalance,
    chabi: opt.chabi || ''
  });
  return { hoGaya: true, wallet: naya, entry };
}

// =====================================================
// HAAL DEKHO
// =====================================================
async function haal(ownerType, ownerId) {
  const w = await Wallet.findOne({ ownerType, ownerId }).lean();
  if (!w) return { balance: 0, holdBalance: 0, totalAaya: 0, totalGaya: 0 };
  return w;
}

async function hisaab(ownerType, ownerId, limit) {
  return WalletEntry.find({ ownerType, ownerId })
    .sort({ createdAt: -1 }).limit(limit || 50).lean();
}

module.exports = {
  walletLaao, paisaJodo, paisaKaato,
  paisaRoko, paisaChhodo, rukaWapas,
  haal, hisaab
};