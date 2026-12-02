// LOCATION: public/shop-templates/common/core/dashboard-core.js - FULL - SINGLE DASHBOARDCORE - V1 FINAL
// RULE: Poore project me DashboardCore sirf YAHIN hoga. common/js/dashboard-core.js DELETE kar dena.
// FIX 3 - Pehle ke 4 URL galat the, isliye stats hamesha 0 aata tha:
//   /api/shops/:id -> /api/common/profile/me?role=shop_owner&shopId=XXX (Profile hi asli Shop hai)
//   /api/common/orders/:shopId -> /api/common/orders/list?role=shop_owner&id=XXX (Server pe yahi route hai)
//   /api/common/analytics/:shopId/stats -> /api/common/analytics/:shopId (Server pe /stats hai hi nahi)
//   POST /api/common/shop-toggle/:shopId -> POST /api/common/shop-toggle/:shopId/toggle (Server pe yahi hai)
//   /api/common/inventory/:shopId/low-stock - Ye pehle se sahi tha, isko haath nahi lagaya.

(function () {
  if (window.__SAMAN_DASHBOARDCORE_LOADED__) return;
  window.__SAMAN_DASHBOARDCORE_LOADED__ = true;

  function getShopId() {
    try {
      var q = new URLSearchParams(location.search).get('shopId') || '';
      if (q) return q;
      if (window.SHOP_ID) return window.SHOP_ID;
      if (window.shopId) return window.shopId;
    } catch (e) {}
    return '';
  }
  function getToken() {
    try { if (window.AuthCore && window.AuthCore.getToken) return window.AuthCore.getToken() || ''; } catch (e) {}
    return window.USER_TOKEN || '';
  }
  function getUserId() {
    try { if (window.AuthCore && window.AuthCore.getUserId) return window.AuthCore.getUserId() || ''; } catch (e) {}
    return window.USER_ID || '';
  }
  function getHeaders() {
    var h = { 'Content-Type': 'application/json', 'x-shop-id': getShopId(), 'x-role': 'shop_owner' };
    var t = getToken();
    if (t) h['Authorization'] = 'Bearer ' + t;
    if (getUserId()) h['x-buyer-id'] = getUserId();
    return h;
  }
  function num(v) { var n = Number(v); return Number.isFinite(n) ? n : 0; }

  class DashboardCore {
    constructor() {
      this.shopId = getShopId();
      this.shop = null;
      this.orders = [];
      this.analytics = null;
      this.lowStock = [];
      this.wallet = null;
      this._busy = false;
    }

    // ---------- 1. SHOP PROFILE - COMMON PROFILE SE ----------
    async fetchShop() {
      // FIX: Pehle /api/shops/:id mangta tha - wo Loader ke baad profile/me ban jata tha aur success nahi deta tha.
      // Ab seedha Common Profile se - wahi asli Shop hai.
      try {
        var url = '/api/common/profile/me?buyerId=' + encodeURIComponent(getUserId()) + '&role=shop_owner&shopId=' + encodeURIComponent(this.shopId);
        var res = await fetch(url, { headers: getHeaders() });
        var data = await res.json().catch(function () { return {}; });
        if (data && data.success && (data.shop || data.user)) {
          this.shop = data.shop || data.user;
          return this.shop;
        }
        // Fallback - Profile na mile toh shop-toggle se naam le lo, khaali mat chhodo
        try {
          var r2 = await fetch('/api/common/shop-toggle/' + encodeURIComponent(this.shopId) + '/status', { headers: getHeaders() });
          var d2 = await r2.json().catch(function () { return {}; });
          if (d2 && d2.success) this.shop = { shopName: d2.shopName || '', isOpen: d2.isOpen };
        } catch (e) {}
        return this.shop;
      } catch (e) {
        console.warn('[DashboardCore] fetchShop fail', e.message);
        return null;
      }
    }

    // ---------- 2. ORDERS - COMMON ORDERS LIST SE ----------
    async fetchRecentOrders(limit) {
      // FIX: Pehle /api/common/orders/:shopId mangta tha - server pe ye route hai hi nahi, hamesha 404 aata tha.
      // Ab /api/common/orders/list?role=shop_owner&id=XXX - server pe yahi hai.
      // CommonOrders.list(role, id) ko object MAT bhejna - wo role=[Object Object] 400 deta hai. Seedha fetch hai.
      try {
        var url = '/api/common/orders/list?role=shop_owner&id=' + encodeURIComponent(this.shopId) + '&shopId=' + encodeURIComponent(this.shopId) + '&limit=' + (limit || 5);
        var res = await fetch(url, { headers: getHeaders() });
        var data = await res.json().catch(function () { return {}; });
        var list = Array.isArray(data) ? data : (data.orders || data.data || []);
        this.orders = list || [];
        return this.orders;
      } catch (e) {
        console.warn('[DashboardCore] fetchRecentOrders fail', e.message);
        this.orders = [];
        return [];
      }
    }

    // ---------- 3. ANALYTICS - SAHI URL ----------
    async fetchAnalytics(period) {
      // FIX: Pehle /api/common/analytics/:shopId/stats mangta tha - server pe /stats hai hi nahi.
      // Ab /api/common/analytics/:shopId?period=XXX - server pe yahi hai.
      try {
        var p = period || 'month';
        var res = await fetch('/api/common/analytics/' + encodeURIComponent(this.shopId) + '?period=' + encodeURIComponent(p), { headers: getHeaders() });
        var data = await res.json().catch(function () { return {}; });
        this.analytics = data || null;
        return this.analytics;
      } catch (e) {
        console.warn('[DashboardCore] fetchAnalytics fail', e.message);
        return null;
      }
    }

    // ---------- 4. LOW STOCK - YE PEHLE SE SAHI THA ----------
    async fetchLowStock() {
      try {
        var res = await fetch('/api/common/inventory/' + encodeURIComponent(this.shopId) + '/low-stock', { headers: getHeaders() });
        var data = await res.json().catch(function () { return {}; });
        var list = Array.isArray(data) ? data : (data.products || data.data || data.lowStock || []);
        this.lowStock = list || [];
        return this.lowStock;
      } catch (e) {
        console.warn('[DashboardCore] fetchLowStock fail', e.message);
        this.lowStock = [];
        return [];
      }
    }

    // ---------- 5. WALLET ----------
    async fetchWallet() {
      try {
        // Wallet ka asli route - /api/common/wallet/:ownerType/:ownerId
        var res = await fetch('/api/common/wallet/shop_owner/' + encodeURIComponent(this.shopId), { headers: getHeaders() });
        var data = await res.json().catch(function () { return {}; });
        this.wallet = data || null;
        return this.wallet;
      } catch (e) {
        console.warn('[DashboardCore] fetchWallet fail', e.message);
        return null;
      }
    }

    // ---------- 6. SHOP TOGGLE - SAHI URL ----------
    async toggleShop(isOpen) {
      // FIX: Pehle POST /api/common/shop-toggle/:shopId karta tha - server pe ye route hai hi nahi.
      // Ab POST /api/common/shop-toggle/:shopId/toggle - server pe yahi hai.
      // NOTE: Achar dashboard ka apna toggle hai, wo isko use nahi karta - ye baaki dukaan ke liye hai.
      // Yahan bhi double toggle nahi hoga - 1 hi POST jayega.
      if (this._busy) return { success: false, message: 'Busy' };
      this._busy = true;
      try {
        var res = await fetch('/api/common/shop-toggle/' + encodeURIComponent(this.shopId) + '/toggle', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ isOpen: !!isOpen, shopId: this.shopId, role: 'shop_owner', userId: getUserId() })
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || (data.success === false)) throw new Error((data && data.message) || 'Toggle fail');
        return data;
      } catch (e) {
        return { success: false, message: e.message };
      } finally {
        this._busy = false;
      }
    }

    // ---------- 7. SAB EK SAATH ----------
    async fetchStats(period) {
      var shopP = this.fetchShop();
      var ordersP = this.fetchRecentOrders(5);
      var analyticsP = this.fetchAnalytics(period);
      var lowP = this.fetchLowStock();
      var walletP = this.fetchWallet();
      try { await Promise.all([shopP, ordersP, analyticsP, lowP, walletP]); } catch (e) {}
      // Stats - Cancelled / Rejected ko sale me mat gino - warna earning galat dikhegi
      var valid = (this.orders || []).filter(function (o) { return o.orderStatus !== 'cancelled' && o.orderStatus !== 'rejected' && o.status !== 'cancelled' && o.status !== 'rejected'; });
      var totalSale = valid.reduce(function (s, o) { return s + num(o.total || o.grandTotal || o.amount || 0); }, 0);
      var today = new Date().toDateString();
      var todayOrders = valid.filter(function (o) { return new Date(o.createdAt || Date.now()).toDateString() === today; });
      var todaySale = todayOrders.reduce(function (s, o) { return s + num(o.total || o.grandTotal || o.amount || 0); }, 0);
      return {
        shop: this.shop,
        orders: this.orders,
        analytics: this.analytics,
        lowStock: this.lowStock,
        wallet: this.wallet,
        totalOrders: (this.orders || []).length,
        totalSale: totalSale,
        todayOrders: todayOrders.length,
        todaySale: todaySale,
        lowStockCount: (this.lowStock || []).length,
        isOpen: this.shop ? this.shop.isOpen !== false : true
      };
    }

    // ---------- 8. RENDER - Agar page pe ye ID hain toh bhar do, nahi toh chup raho ----------
    renderStats(s) {
      if (!s) return;
      try {
        var set = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = String(val); };
        set('totalOrders', s.totalOrders);
        set('todaySale', s.todaySale);
        set('todayOrdersLine', s.todayOrders + ' orders today');
        set('walletTotal', s.totalSale);
        set('lowStockLine', s.lowStockCount + ' low stock');
        // Low stock list - agar page pe stockAlert hai toh wahan dikha do
        var stockEl = document.getElementById('stockAlert');
        if (stockEl) {
          if (!s.lowStock || !s.lowStock.length) {
            stockEl.innerHTML = '<div class="empty">Sab stock thik hai ✅</div>';
          } else {
            stockEl.innerHTML = s.lowStock.slice(0, 5).map(function (p) {
              var n = p.name || p.productName || 'Product';
              return '<div class="kv"><span>' + n + '</span><b style="color:#dc2626">' + num(p.stock) + '</b></div>';
            }).join('');
          }
        }
        // Recent orders - agar page pe homeOrders hai toh wahan dikha do
        var homeEl = document.getElementById('homeOrders');
        if (homeEl) {
          if (!s.orders || !s.orders.length) {
            homeEl.innerHTML = '<div class="empty">✅ Koi pending order nahi.</div>';
          } else {
            homeEl.innerHTML = s.orders.slice(0, 3).map(function (o) {
              var oid = o.orderId || o.orderCode || o._id || '';
              var cname = o.customerName || o.buyerName || 'Customer';
              return '<div class="row"><div class="mid"><b>' + oid + ' - ' + cname + ' - ₹' + num(o.total || o.grandTotal || 0) + '</b></div></div>';
            }).join('');
          }
        }
      } catch (e) {}
    }

    async init() {
      if (!this.shopId) return null;
      var s = await this.fetchStats();
      this.renderStats(s);
      return s;
    }
  }

  window.DashboardCore = new DashboardCore();
  console.log('✅ DashboardCore loaded - SINGLE - Sahi API wala - shopId:', getShopId());
})();