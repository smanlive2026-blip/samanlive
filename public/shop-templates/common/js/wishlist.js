// LOCATION: public/shop-templates/common/js/wishlist.js - FULL - SINGLE WISHLISTCORE - V2 FINAL
// RULE: NO localStorage - KABHI NAHI. Wishlist sirf RAM + Server.
// Wajah: localStorage me purana wishlist chipka rehta hai, logout pe bhi nahi mit-ta,
//        dusre user ka wishlist dikh jata hai. Isliye RAM me rakhenge, Server se layenge.
// Refresh pe Server se dobara aayega - wahi sach hai.

(function () {
  if (window.__SAMAN_WISHLIST_LOADED__) return;
  window.__SAMAN_WISHLIST_LOADED__ = true;

  function getBuyerId() {
    try {
      if (window.CartCore && window.CartCore.getBuyerId) {
        var b = window.CartCore.getBuyerId();
        if (b) return b;
      }
    } catch (e) {}
    try {
      if (window.AuthCore && window.AuthCore.getUserId) {
        var u = window.AuthCore.getUserId();
        if (u) return u;
      }
    } catch (e) {}
    try {
      if (window.UserCore && window.UserCore.getBuyerId) {
        var u2 = window.UserCore.getBuyerId();
        if (u2) return u2;
      }
    } catch (e) {}
    if (window.USER_ID) return window.USER_ID;
    if (!window.__SAMAN_GUEST_ID) window.__SAMAN_GUEST_ID = 'guest_' + Date.now();
    return window.__SAMAN_GUEST_ID;
  }
  function getShopId(fallbackShopId) {
    try {
      if (fallbackShopId) return fallbackShopId;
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
  function pidOf(p) {
    if (!p) return '';
    if (typeof p === 'string') return p;
    return String(p.productId || p._id || p.id || '');
  }
  function shopOf(p, fallbackShopId) {
    if (p && typeof p === 'object') {
      if (p.shopId) return p.shopId;
      if (p.shop_id) return p.shop_id;
      if (p.ownerId) return p.ownerId;
      if (p.supplierId) return p.supplierId;
    }
    return getShopId(fallbackShopId);
  }

  class WishlistCoreClass {
    constructor() {
      // Sirf RAM - localStorage me kuch nahi jayega
      this.wishlist = [];
      this._ram = [];
      this._loading = false;
      this._loaded = false;
      this._loadPromise = null;
      this.init();
    }

    init() {
      // RAM khaali se shuru - purana kachra nahi laana
      this.wishlist = [];
      this._ram = [];
      this.updateBadge();
      // Server se laao - wahi sach hai
      this.load();
    }

    async load() {
      if (this._loading) return this._loadPromise;
      this._loading = true;
      var self = this;
      this._loadPromise = (async function () {
        try {
          var buyerId = getBuyerId();
          var shopId = getShopId();
          var token = getToken();
          var h = { 'Content-Type': 'application/json', 'x-buyer-id': buyerId };
          if (token) h['Authorization'] = 'Bearer ' + token;
          var url = '/api/wishlist/' + encodeURIComponent(buyerId) + (shopId ? '?shopId=' + encodeURIComponent(shopId) : '');
          var res = await fetch(url, { headers: h });
          var data = await res.json().catch(function () { return {}; });
          var list = Array.isArray(data) ? data : (data.wishlist || data.data || data.items || []);
          if (list && list.length) {
            self.wishlist = list;
            self._ram = list.map(function (it) { return pidOf(it); }).filter(Boolean);
          }
        } catch (e) {}
        self._loading = false;
        self._loaded = true;
        self.updateBadge();
        return self.wishlist;
      })();
      return this._loadPromise;
    }

    isInWishlist(productId) {
      var pid = pidOf(productId);
      if (!pid) return false;
      if (this._ram.indexOf(pid) > -1) return true;
      return this.wishlist.some(function (it) { return pidOf(it) === pid; });
    }
    getAll() {
      return this.wishlist || [];
    }

    async addToWishlist(product) {
      var pid = pidOf(product);
      if (!pid) return { success: false, message: 'Product missing' };
      var shopId = shopOf(product);
      var buyerId = getBuyerId();
      // Pehle RAM me daal do - UI turant badlega
      if (!this.isInWishlist(pid)) {
        this._ram.push(pid);
        this.wishlist.push(typeof product === 'object' ? product : { productId: pid, shopId: shopId });
        this.updateBadge();
      }
      try {
        var token = getToken();
        var h = { 'Content-Type': 'application/json', 'x-buyer-id': buyerId };
        if (token) h['Authorization'] = 'Bearer ' + token;
        var res = await fetch('/api/wishlist/' + encodeURIComponent(buyerId) + '/add', {
          method: 'POST',
          headers: h,
          body: JSON.stringify({ productId: pid, shopId: shopId, buyerId: buyerId, product: typeof product === 'object' ? product : null })
        });
        var data = await res.json().catch(function () { return {}; });
        if (data && data.wishlist) {
          this.wishlist = data.wishlist;
          this._ram = this.wishlist.map(function (it) { return pidOf(it); }).filter(Boolean);
          this.updateBadge();
        }
        return { success: true, added: true, data: data };
      } catch (e) {
        // Server fail bhi ho toh RAM wala bacha rahega - ❤️ toh laga rahega
        return { success: true, added: true, local: true };
      }
    }

    async removeFromWishlist(productId) {
      var pid = pidOf(productId);
      var buyerId = getBuyerId();
      this._ram = this._ram.filter(function (id) { return id !== pid; });
      this.wishlist = this.wishlist.filter(function (it) { return pidOf(it) !== pid; });
      this.updateBadge();
      try {
        var token = getToken();
        var h = { 'Content-Type': 'application/json', 'x-buyer-id': buyerId };
        if (token) h['Authorization'] = 'Bearer ' + token;
        await fetch('/api/wishlist/' + encodeURIComponent(buyerId) + '/' + encodeURIComponent(pid), {
          method: 'DELETE',
          headers: h
        }).catch(function () {});
      } catch (e) {}
      return { success: true, added: false };
    }

    // toggle('PROD123') bhi chalega, toggle({productId:'PROD123'}) bhi chalega
    async toggle(product, maybeShopId) {
      var pid = pidOf(product);
      if (!pid) {
        console.warn('[Wishlist] toggle - productId missing', product);
        return { success: false, message: 'Product missing' };
      }
      if (this.isInWishlist(pid)) return await this.removeFromWishlist(pid);
      var toAdd = product;
      if (typeof product === 'string') toAdd = { productId: pid, shopId: getShopId(maybeShopId) };
      return await this.addToWishlist(toAdd);
    }

    async moveToCart(productId) {
      var pid = pidOf(productId);
      var item = this.wishlist.find(function (it) { return pidOf(it) === pid; });
      if (!item) return { success: false, message: 'Not in wishlist' };
      try {
        if (window.CartCore && window.CartCore.add) {
          await window.CartCore.add(Object.assign({}, item, { productId: pid }), 1);
        }
        await this.removeFromWishlist(pid);
        return { success: true };
      } catch (e) {
        return { success: false, message: e.message };
      }
    }
    async moveAllToCart() {
      var list = this.wishlist.slice();
      for (var i = 0; i < list.length; i++) {
        try { await this.moveToCart(pidOf(list[i])); } catch (e) {}
      }
      return { success: true, moved: list.length };
    }

    // Logout pe RAM saaf - taaki dusre user ko pehle wala wishlist na dikhe
    clear() {
      this.wishlist = [];
      this._ram = [];
      this.updateBadge();
    }

    updateBadge() {
      try {
        var n = this.wishlist.length;
        document.querySelectorAll('#wishlistBadge, .wishlist-count, [data-wishlist-badge]').forEach(function (el) {
          if (!el) return;
          el.textContent = String(n);
          el.style.display = n > 0 ? 'block' : 'none';
        });
        document.querySelectorAll('[data-wishlist-btn]').forEach(function (btn) {
          var pid = btn.getAttribute('data-wishlist-btn');
          if (!pid) return;
          var icon = btn.querySelector('.wish-icon');
          if (icon) icon.textContent = this.isInWishlist(pid) ? '♥' : '♡';
          btn.classList.toggle('active', this.isInWishlist(pid));
        }.bind(this));
      } catch (e) {}
    }
  }

  window.WishlistCore = new WishlistCoreClass();
  window.Wishlist = window.WishlistCore;

  console.log('✅ WishlistCore loaded - SINGLE - RAM + Server only - NO localStorage');
})();