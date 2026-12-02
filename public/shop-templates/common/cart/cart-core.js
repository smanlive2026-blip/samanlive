// LOCATION: public/shop-templates/common/cart/cart-core.js - FULL - V1 FINAL - SINGLE CARTCORE
// RULE: Cart sirf CartCore se. Koi page apni alag cart nahi banayega.
// FIX 4 - 2 lafde:
//   1. MIX: Pehle getCart() saari dukaan ka maal flat karke de deta tha. Ab getCart() current shop ka hi dega.
//      Current shop = URL ka shopId, nahi toh aakhri baar add hui dukaan. Saara maal chahiye toh getCartAll() bulao.
//      getCartBySupplier(shopId) pehle jaisa hi hai - usko haath nahi lagaya.
//   2. MERGE: Pehle add() sirf productId se dhoondhta tha. Ab productId + size dono se dhoondhega.
//      500g aur 1kg ab alag-alag line me rahenge, price bhi alag rahega.
//   3. REMOVE: Pehle remove(shopId, productId) poora product udata tha, size ka pata nahi tha.
//      Ab remove(shopId, productId, size) - size doge toh sirf wahi size udega, nahi doge toh poora product udega.
//   4. MINUS: updateQty(shopId, productId, -1, size) - size doge toh sirf us size ki qty kam hogi.
// FIX 7 - ALIAS: HierarchyCheckout wala CartCore.getAllCarts() bulata tha, jo yahan tha hi nahi.
//   Isliye checkout pe "getAllCarts is not a function" aake toot jata tha.
//   Ab getAllCarts = getCartAll, getCarts = getCartAll - Purana naam bhi chalega, naya naam bhi chalega.
// PURANE NAAM SAB WAHI HAIN: getBuyerId / getCart / getCartBySupplier / getCount / getTotal / add / updateQty / remove / clear / goToCart / goToCheckout

(function () {
  if (window.__SAMAN_CARTCORE_LOADED__) return;
  window.__SAMAN_CARTCORE_LOADED__ = true;

  var API_BASE = window.API_BASE || (window.EnvConfig && window.EnvConfig.API_BASE) || window.location.origin;
  var CART_API = API_BASE + '/api/common/cart';
  var _cartCache = {}; // shopId -> [items]
  var _guestId = '';
  var _lastShopId = '';
  var _syncTimer = null;
  var _readyResolve = null;
  var _readyPromise = new Promise(function (res) { _readyResolve = res; });

  function getUrlShopId() {
    try {
      var q = new URLSearchParams(location.search).get('shopId') || '';
      if (q) return q;
      if (window.SHOP_ID) return window.SHOP_ID;
      if (window.shopId) return window.shopId;
    } catch (e) {}
    return '';
  }
  function getCurrentShopId() {
    return getUrlShopId() || _lastShopId || '';
  }
  function getToken() {
    try { if (window.AuthCore && window.AuthCore.getToken) return window.AuthCore.getToken() || ''; } catch (e) {}
    return window.USER_TOKEN || '';
  }
  function num(v) { var n = Number(v); return Number.isFinite(n) ? n : 0; }
  function normSize(it) { return String(it.size || it.weight || '500g'); }
  function normPid(it) { return String(it.productId || it._id || it.id || ''); }

  // ---------- BUYER ID - CartCore ka apna alag guest ID kabhi nahi banega ----------
  // Pehla bug yahi tha - CartCore apna guest bana leta tha, Checkout dusra, dono alag.
  // Ab: AuthCore -> UserCore -> window -> CartCore ka saved guest - ek hi line me.
  function getBuyerId() {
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
    if (window.currentUser && window.currentUser._id) return window.currentUser._id;
    if (window.__SAMAN_GUEST_ID) return window.__SAMAN_GUEST_ID;
    if (window.__GUEST_ID) return window.__GUEST_ID;
    if (!_guestId) _guestId = 'guest_' + Date.now();
    window.__SAMAN_GUEST_ID = _guestId;
    return _guestId;
  }

  // ---------- SERVER SYNC ----------
  async function syncToServer(shopId) {
    // Har + / - pe server mat maaro, thoda ruk ke ek saath bhejo
    if (_syncTimer) clearTimeout(_syncTimer);
    _syncTimer = setTimeout(async function () {
      try {
        var items = _cartCache[shopId] || [];
        var token = getToken();
        var h = { 'Content-Type': 'application/json', 'x-buyer-id': getBuyerId() };
        if (token) h['Authorization'] = 'Bearer ' + token;
        await fetch(CART_API + '/sync', {
          method: 'POST',
          headers: h,
          body: JSON.stringify({ shopId: shopId, buyerId: getBuyerId(), items: items })
        }).catch(function () {});
      } catch (e) {}
    }, 500);
  }
  async function loadFromServer(shopId) {
    try {
      if (!shopId) return;
      var token = getToken();
      var h = { 'x-buyer-id': getBuyerId() };
      if (token) h['Authorization'] = 'Bearer ' + token;
      var res = await fetch(CART_API + '?shopId=' + encodeURIComponent(shopId) + '&buyerId=' + encodeURIComponent(getBuyerId()), { headers: h });
      var data = await res.json().catch(function () { return {}; });
      var list = Array.isArray(data) ? data : (data.items || data.cart || data.data || []);
      if (list && list.length) _cartCache[shopId] = list;
    } catch (e) {}
  }

  // ---------- GET ----------
  // FIX 4-1: getCart() ab current shop ka hi dega, saari dukaan ka nahi.
  // Jo page saara maal chahta hai (jaise multi-shop checkout), wo getCartAll() bulaye.
  function getCart() {
    var sid = getCurrentShopId();
    if (sid && _cartCache[sid]) return _cartCache[sid];
    // URL me shopId nahi hai aur 1 hi dukaan ka maal hai toh wahi de do
    var keys = Object.keys(_cartCache);
    if (keys.length === 1) return _cartCache[keys[0]];
    if (sid) return _cartCache[sid] || [];
    // Koi shop pata nahi hai toh pehle jaisa - saara flat - taaki purana code toote nahi
    return Object.values(_cartCache).flat();
  }
  function getCartAll() {
    return Object.values(_cartCache).flat();
  }
  // FIX 7 - Alias: Purana naam getAllCarts() bhi ab chalega - getCartAll() hi hai
  function getAllCarts() {
    return getCartAll();
  }
  function getCartBySupplier(supplierId) {
    if (!supplierId) return getCart();
    return _cartCache[supplierId] || _cartCache[String(supplierId)] || [];
  }
  function getCount(shopId) {
    var items = shopId ? getCartBySupplier(shopId) : getCart();
    return items.reduce(function (s, i) { return s + num(i.qty || i.quantity || 1); }, 0);
  }
  function getTotalCount() {
    // Topbar wala badge - saari dukaan ka total chahiye, isliye All wala use karo
    return getCartAll().reduce(function (s, i) { return s + num(i.qty || i.quantity || 1); }, 0);
  }
  function getTotal(shopId) {
    var items = shopId ? getCartBySupplier(shopId) : getCart();
    return items.reduce(function (s, i) { return s + (num(i.price) * num(i.qty || i.quantity || 1)); }, 0);
  }

  function emitUpdated() {
    try {
      if (window.CartCount && window.CartCount.update) window.CartCount.update();
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: { count: getTotalCount() } }));
    } catch (e) {}
  }

  // ---------- ADD ----------
  // FIX 4-2: Match productId + size dono se. 500g aur 1kg ab alag line rahenge.
  async function add(product, qty) {
    qty = qty || 1;
    if (!product) return false;
    var shopId = product.shopId || product.shop_id || product.ownerId || product.supplierId || getCurrentShopId() || 'unknown_shop';
    var pid = product.productId || product._id || product.id || String(Date.now());
    var size = product.size || product.weight || '500g';
    if (!_cartCache[shopId]) _cartCache[shopId] = [];
    _lastShopId = shopId;
    // Pehle sirf pid se dhoondhta tha - ab pid + size dono se
    var idx = _cartCache[shopId].findIndex(function (it) {
      return normPid(it) === String(pid) && normSize(it) === String(size);
    });
    if (idx >= 0) {
      var cur = num(_cartCache[shopId][idx].qty || _cartCache[shopId][idx].quantity || 0);
      _cartCache[shopId][idx].qty = cur + num(qty);
      _cartCache[shopId][idx].quantity = cur + num(qty);
      // Price naya wala rakho - 1kg ka price 500g se alag hota hai, purana mat rakho
      if (product.price) _cartCache[shopId][idx].price = num(product.price);
    } else {
      var item = Object.assign({}, product, {
        productId: pid,
        _id: pid,
        id: pid,
        size: size,
        weight: size,
        shopId: shopId,
        qty: num(qty),
        quantity: num(qty)
      });
      _cartCache[shopId].push(item);
    }
    console.log('[CartCore] add', product.name || pid, 'size', size, 'x', qty, 'to shop', shopId);
    await syncToServer(shopId);
    emitUpdated();
    return true;
  }

  // ---------- UPDATE QTY ----------
  // updateQty(shopId, productId, delta, size) - size doge toh sirf us size ki qty kam/badh hogi
  // Achar customer-view ka Minus isi ko bulata hai - updateQty(shopId, id, -1, '500g')
  async function updateQty(shopId, productId, delta, size) {
    if (!_cartCache[shopId]) return;
    var idx = _cartCache[shopId].findIndex(function (it) {
      var okPid = normPid(it) === String(productId);
      if (!okPid) return false;
      if (size) return normSize(it) === String(size);
      return true;
    });
    if (idx < 0) return;
    var cur = num(_cartCache[shopId][idx].qty || _cartCache[shopId][idx].quantity || 1);
    var next = cur + num(delta);
    if (next <= 0) {
      _cartCache[shopId].splice(idx, 1);
    } else {
      _cartCache[shopId][idx].qty = next;
      _cartCache[shopId][idx].quantity = next;
    }
    if (_cartCache[shopId].length === 0) delete _cartCache[shopId];
    await syncToServer(shopId);
    emitUpdated();
  }

  // ---------- REMOVE ----------
  // remove(shopId, productId, size) - size doge toh sirf wahi size udega, nahi doge toh poora product udega
  // Pehle size ka pata nahi tha, isliye 500g hatane pe 1kg bhi udd jata tha
  async function remove(shopId, productId, size) {
    if (!_cartCache[shopId]) return;
    if (size) {
      _cartCache[shopId] = _cartCache[shopId].filter(function (it) {
        return !(normPid(it) === String(productId) && normSize(it) === String(size));
      });
    } else {
      _cartCache[shopId] = _cartCache[shopId].filter(function (it) { return normPid(it) !== String(productId); });
    }
    if (_cartCache[shopId].length === 0) delete _cartCache[shopId];
    await syncToServer(shopId);
    emitUpdated();
  }

  // ---------- CLEAR ----------
  async function clear(shopId) {
    if (shopId) {
      delete _cartCache[shopId];
      await syncToServer(shopId);
    } else {
      _cartCache = {};
      // Saari dukaan clear hui toh sync ke liye aakhri shop ko bolo
      if (_lastShopId) await syncToServer(_lastShopId);
    }
    emitUpdated();
  }

  // ---------- NAV ----------
  function goToCart() {
    var sid = getCurrentShopId();
    location.href = '../common/cart/cart.html?shopId=' + encodeURIComponent(sid);
  }
  function goToCheckout() {
    var sid = getCurrentShopId();
    location.href = '../common/checkout/checkout.html?shopId=' + encodeURIComponent(sid) + '&supplierId=' + encodeURIComponent(sid) + '&supplierRole=shop_owner';
  }

  // ---------- INIT - Server se cart laao ----------
  async function init() {
    try {
      var sid = getCurrentShopId();
      if (sid) await loadFromServer(sid);
    } catch (e) {}
    try { _readyResolve(); } catch (e) {}
    emitUpdated();
  }

  // ---------- PUBLIC API - Bahar se yahi dikhega ----------
  window.CartCore = {
    getBuyerId: getBuyerId,
    getCart: getCart,
    getCartAll: getCartAll,
    getAllCarts: getAllCarts,
    getCarts: getCartAll,
    getCartBySupplier: getCartBySupplier,
    getCount: getCount,
    getTotalCount: getTotalCount,
    getCartCount: getTotalCount,
    getTotal: getTotal,
    getCartTotal: getTotal,
    add: add,
    updateQty: updateQty,
    remove: remove,
    clear: clear,
    goToCart: goToCart,
    goToCheckout: goToCheckout,
    syncToServer: syncToServer,
    loadFromServer: loadFromServer,
    init: init,
    ready: _readyPromise
  };
  // Purane naam - kahin se bhi call ho toh bhi chale
  window.CartCore.getCartByShop = getCartBySupplier;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  console.log('✅ CartCore loaded - FIX 4 - Shop-wise cart + Size-wise add');
})();