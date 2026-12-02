// LOCATION: public/shop-templates/common/customer-orders/my-orders.js - FULL - V4 COMMON FIXED
// RULE: BuyerId sirf CartCore se. Apna alag guest kabhi nahi banayega.
// RULE: Order list sirf 1 API se - /api/common/checkout/orders/my?buyerId=xxx - 3 API try nahi karega.
// RULE: Cancel ka alag route nahi hai - /:orderId/status pe PUT karo, newStatus = cancelled.
// RULE: NO localStorage, NO sessionStorage - BuyerId RAM + CartCore se hi aayega.

(function () {
  if (window.__SAMAN_MYORDERS_V4__) return;
  window.__SAMAN_MYORDERS_V4__ = true;

  function getApiBase() { return window.API_BASE || (window.EnvConfig && window.EnvConfig.API_BASE) || window.location.origin; }
  function getToken() {
    try { if (window.AuthCore && window.AuthCore.getToken) return window.AuthCore.getToken() || ''; } catch (e) {}
    return window.USER_TOKEN || '';
  }
  // FIX 8-1: BuyerId pehle CartCore se - Checkout ne isi se order kiya tha, isliye isi se milega
  function getBuyerId() {
    try { if (window.CartCore && window.CartCore.getBuyerId) { var b = window.CartCore.getBuyerId(); if (b) return b; } } catch (e) {}
    try { if (window.UserCore && window.UserCore.getBuyerId) { var u = window.UserCore.getBuyerId(); if (u) return u; } } catch (e) {}
    try { if (window.AuthCore && window.AuthCore.getUserId) { var a = window.AuthCore.getUserId(); if (a) return a; } } catch (e) {}
    if (window.USER_ID) return window.USER_ID;
    if (window.__SAMAN_GUEST_ID) return window.__SAMAN_GUEST_ID;
    return '';
  }
  function getShopId() {
    try { return new URLSearchParams(location.search).get('shopId') || window.SHOP_ID || ''; } catch (e) { return ''; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var MyOrdersCore = {
    shopId: getShopId(),
    orders: [],
    filteredOrders: [],
    filters: { status: 'all', search: '' },

    getBuyerInfo: function () {
      return { buyerId: getBuyerId(), buyerRole: 'customer' };
    },

    // FIX 8-2: Sirf 1 API - /api/common/checkout/orders/my - 3 try nahi
    loadOrders: async function () {
      var buyerId = getBuyerId();
      if (!buyerId) return [];
      try {
        var token = getToken();
        var headers = { 'Content-Type': 'application/json', 'x-buyer-id': buyerId };
        if (token) headers['Authorization'] = 'Bearer ' + token;
        var url = getApiBase() + '/api/common/checkout/orders/my?buyerId=' + encodeURIComponent(buyerId) + '&t=' + Date.now();
        var res = await fetch(url, { headers: headers, credentials: 'include', cache: 'no-store' });
        var data = await res.json().catch(function () { return {}; });
        var orders = [];
        if (Array.isArray(data)) orders = data;
        else if (Array.isArray(data.orders)) orders = data.orders;
        else if (Array.isArray(data.data)) orders = data.data;
        this.orders = orders;
        this.filteredOrders = orders;
        this.render();
        return orders;
      } catch (e) {
        console.log('[MyOrders] load fail', e.message);
        this.orders = [];
        this.filteredOrders = [];
        this.render();
        return [];
      }
    },

    // FIX 8-3: Cancel ka alag route nahi hai - status pe PUT karo
    cancelOrder: async function (orderId) {
      if (!orderId) return { success: false };
      try {
        var buyerId = getBuyerId();
        var token = getToken();
        var headers = { 'Content-Type': 'application/json', 'x-buyer-id': buyerId };
        if (token) headers['Authorization'] = 'Bearer ' + token;
        var res = await fetch(getApiBase() + '/api/common/orders/' + encodeURIComponent(orderId) + '/status', {
          method: 'PUT',
          headers: headers,
          body: JSON.stringify({ role: 'customer', userId: buyerId, newStatus: 'cancelled', status: 'cancelled' })
        });
        var data = await res.json().catch(function () { return {}; });
        if (data && data.success) {
          await this.loadOrders();
          return data;
        }
        return data;
      } catch (e) { return { success: false, message: e.message }; }
    },

    openOrder: function (orderId) {
      var shopId = getShopId();
      var q = '?orderId=' + encodeURIComponent(orderId) + (shopId ? '&shopId=' + encodeURIComponent(shopId) : '');
      window.location.href = '/shop-templates/common/track/track-order.html' + q;
    },

    render: function () {
      var box = document.getElementById('myOrdersList') || document.getElementById('ordersList') || document.getElementById('my-orders-list');
      if (!box) return;
      var list = this.filteredOrders || [];
      if (!list.length) {
        box.innerHTML = '<div style="text-align:center;padding:24px;color:#64748b">Koi order nahi hai<br><span style="font-size:12px">Order karne ke baad yahan dikhega</span></div>';
        return;
      }
      var html = '';
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        var orderId = o.orderId || o._id || o.id || '';
        var status = o.orderStatus || o.status || 'placed';
        var total = o.totalAmount || o.total || 0;
        var shopName = (o.shop && o.shop.shopName) || o.shopName || o.shopId || 'Shop';
        var itemsCount = (o.items && o.items.length) || 0;
        html += '<div class="order-card" data-order-id="' + esc(orderId) + '" onclick="window.MyOrdersCore.openOrder(\'' + esc(orderId) + '\')" style="background:#fff;border:1px solid #eee;border-radius:12px;padding:12px;margin-bottom:10px;cursor:pointer">'
          + '<div style="display:flex;justify-content:space-between"><b>' + esc(shopName) + '</b><span style="font-size:12px;background:#f1f5f9;padding:3px 8px;border-radius:20px">' + esc(status) + '</span></div>'
          + '<div style="font-size:12px;color:#64748b;margin-top:4px">Order: ' + esc(orderId) + ' | Items: ' + itemsCount + '</div>'
          + '<div style="font-weight:800;margin-top:4px">₹' + Number(total || 0) + '</div>'
          + '</div>';
      }
      box.innerHTML = html;
    },

    init: async function () {
      await this.loadOrders();
      var self = this;
      var searchEl = document.getElementById('myOrdersSearch');
      if (searchEl) searchEl.oninput = function () {
        var q = searchEl.value.toLowerCase();
        self.filteredOrders = self.orders.filter(function (o) {
          var id = String(o.orderId || o._id || '').toLowerCase();
          var shop = String(o.shopName || '').toLowerCase();
          return id.indexOf(q) > -1 || shop.indexOf(q) > -1;
        });
        self.render();
      };
    }
  };

  window.MyOrdersCore = MyOrdersCore;
  // Purana naam bhi chalega - kahin MyOrders likha ho toh bhi na toote
  window.MyOrders = MyOrdersCore;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { MyOrdersCore.init(); });
  else MyOrdersCore.init();

  console.log('✅ MyOrdersCore V4 loaded - CartCore buyerId + 1 API + status cancel');
})();