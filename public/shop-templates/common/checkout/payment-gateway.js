// LOCATION: public/shop-templates/common/checkout/payment-gateway.js - FULL - V2 FINAL
// RULE: Server pe Razorpay ka route hai hi nahi, sirf /:shopId/place hai.
// Isliye pehle Razorpay try karo, 404 / fail aaye toh seedha COD /place pe gir jao.
// Customer ko 404 dikha ke rokna nahi hai.

(function () {
  function getShopId() {
    try { return new URLSearchParams(location.search).get('shopId') || window.SHOP_ID || ''; } catch (e) { return ''; }
  }
  function getBuyerId() {
    try { if (window.CartCore && window.CartCore.getBuyerId) return window.CartCore.getBuyerId(); } catch (e) {}
    return window.__SAMAN_GUEST_ID || 'guest_' + Date.now();
  }

  async function createRazorpayOrder(shopId, amount) {
    try {
      var res = await fetch('/api/common/checkout/' + encodeURIComponent(shopId) + '/create-【entity-razorpay¦canonical_name=Razorpay】-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-buyer-id': getBuyerId() },
        body: JSON.stringify({ shopId: shopId, amount: amount, buyerId: getBuyerId() })
      });
      if (!res.ok) return null; // Server pe route nahi hai toh null - COD pe gir jayenge
      var data = await res.json().catch(function () { return {}; });
      if (!data || !data.success) return null;
      return data;
    } catch (e) { return null; }
  }

  async function pay(method, amount) {
    var shopId = getShopId();
    // COD - Seedha CheckoutCore se place karo, koi gateway nahi
    if (method === 'cod' || !method) {
      if (window.CheckoutCore) return await window.CheckoutCore.placeCODOrder(amount);
      return { success: false, message: 'CheckoutCore missing' };
    }
    // UPI / Razorpay - Pehle Razorpay try karo
    var order = await createRazorpayOrder(shopId, amount);
    if (!order) {
      // Razorpay nahi hai toh UPI ko bhi COD jaisa hi place karo - Customer rukega nahi
      console.log('[Payment] Razorpay route nahi hai, COD /place pe gir rahe hain');
      if (window.CheckoutCore) return await window.CheckoutCore.placeUPIOrder(amount);
      return { success: false, message: 'CheckoutCore missing' };
    }
    // Yahan kabhi aayega jab Server pe Razorpay lag jayega - Abhi ke liye wapas COD pe
    if (window.CheckoutCore) return await window.CheckoutCore.placeUPIOrder(amount);
    return { success: true, data: order };
  }

  window.PaymentGateway = { pay: pay, createRazorpayOrder: createRazorpayOrder };
  console.log('✅ PaymentGateway loaded - Razorpay nahi hai toh COD pe gir jayega');
})();