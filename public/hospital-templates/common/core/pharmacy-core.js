// LOCATION: public/hospital-templates/common/core/pharmacy-core.js - SEHATLIVE - V1
// RULE: Cart sirf PharmacyCore se. Koi page apni alag cart nahi banayega.
// RULE: Shop wala CartCore yahan use nahi hoga - Shop me size hota hai, Dawai me power hota hai.
// RULE: BuyerId alag nahi banega - AuthCore se aayega.

(function(){
  if(window.__SEHAT_PHARMACYCORE_LOADED__) return;
  window.__SEHAT_PHARMACYCORE_LOADED__ = true;

  window.PharmacyCore = window.PharmacyCore || {};
  var KEY = 'SEHAT_PHARMACY_CART';

  function getBuyerId(){
    try{ if(window.AuthCore && window.AuthCore.getUserId) return window.AuthCore.getUserId() || ''; }catch(e){}
    return window.USER_ID || '';
  }
  function load(){
    try{
      const raw = localStorage.getItem(KEY) || '[]';
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    }catch(e){ return []; }
  }
  function save(arr){
    try{ localStorage.setItem(KEY, JSON.stringify(arr)); }catch(e){}
    try{ window.dispatchEvent(new CustomEvent('sehat-cart-change', { detail: { count: getCount(), total: getTotal() } })); }catch(e){}
  }
  function getCart(){ return load(); }
  function getCount(){ return load().reduce((s, it) => s + (Number(it.qty) || 0), 0); }
  function getTotal(){ return load().reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 0), 0); }

  // add(medicine, qty) - medicine = { _id, name, company, power, type, price, mrp, photo, pharmacyId, pharmacyName }
  function add(med, qty){
    if(!med || !med._id) return { success: false, message: 'Dawai nahi mili' };
    const arr = load();
    // Alag Pharmacy ki Dawai hai toh pehle puch lo - 2 Pharmacy ka maal ek Cart me nahi jayega
    if(arr.length && arr[0].pharmacyId && med.pharmacyId && arr[0].pharmacyId !== med.pharmacyId){
      if(!confirm('Cart me dusri Pharmacy ki Dawai hai. Cart saaf karke nayi Dawai add karun?')) return { success: false, message: 'Cancel kiya' };
      arr.length = 0;
    }
    const id = String(med._id);
    const power = String(med.power || '');
    const found = arr.find(it => String(it.medicineId) === id && String(it.power || '') === power);
    if(found){ found.qty = (Number(found.qty) || 0) + (Number(qty) || 1); }
    else{
      arr.push({
        medicineId: id, name: med.name || '', company: med.company || '', power: power, type: med.type || 'Tablet',
        price: Number(med.price) || 0, mrp: Number(med.mrp) || 0, qty: Number(qty) || 1, photo: med.photo || '',
        pharmacyId: med.pharmacyId || '', pharmacyName: med.pharmacyName || ''
      });
    }
    save(arr);
    return { success: true, count: getCount(), total: getTotal() };
  }
  function updateQty(medicineId, power, delta){
    const arr = load();
    const it = arr.find(x => String(x.medicineId) === String(medicineId) && String(x.power || '') === String(power || ''));
    if(!it) return { success: false };
    it.qty = (Number(it.qty) || 0) + Number(delta);
    if(it.qty <= 0){
      const idx = arr.indexOf(it);
      if(idx >= 0) arr.splice(idx, 1);
    }
    save(arr);
    return { success: true, count: getCount(), total: getTotal() };
  }
  function remove(medicineId, power){
    let arr = load();
    arr = arr.filter(x => !(String(x.medicineId) === String(medicineId) && String(x.power || '') === String(power || '')));
    save(arr);
    return { success: true, count: getCount(), total: getTotal() };
  }
  function clear(){ save([]); return { success: true }; }
  function goToCart(){ location.href = '/hospital/pharmacy.html?view=cart'; }

  window.PharmacyCore.getCart = getCart;
  window.PharmacyCore.getCount = getCount;
  window.PharmacyCore.getTotal = getTotal;
  window.PharmacyCore.add = add;
  window.PharmacyCore.updateQty = updateQty;
  window.PharmacyCore.remove = remove;
  window.PharmacyCore.clear = clear;
  window.PharmacyCore.goToCart = goToCart;
  window.PharmacyCore.getBuyerId = getBuyerId;
  console.log('✅ PharmacyCore loaded - SEHATLIVE - Cart sirf yahan se');
})();