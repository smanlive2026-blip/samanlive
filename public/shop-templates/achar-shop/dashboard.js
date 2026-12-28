// LOCATION: public/shop-templates/achar-shop/dashboard.js - FULL - PRODUCT-FORM + COMMON PROFILE - V6 - CODE 12 FIX - V7 FINAL - V8 COMMON FIX - V9 PURANE PRODUCT PHOTO
// RULE: Product = WORLD MODEL. Order = Common Order. Profile = COMMON UNIFIED PROFILE (V24).
// PRODUCT-FORM: Add / Edit / Quick Add = ../common/products/product-form.html - Dashboard me apna modal NAHI hoga
// PROFILE: Photo = UnifiedProfile.handleFileInput() -> /api/common/profile/upload-avatar -> Cloudinary -> Shop model
//          Details = PUT /api/common/profile/shop/{shopId} -> Shop model - Achar /settings pe KABHI NAHI
//          3 ALAG PHOTO: shop_logo -> logo, shop_cover -> banner, shop_owner -> ownerPhotoUrl
// COMMON: WorldProductManager = /api/world-products + /api/common/checkout/orders/shop/:shopId + /api/common/checkout/order/:id/status + /api/common/checkout/:shopId/place + /api/common/shop-toggle/:shopId/status/toggle + /api/common/profile/me + /api/common/profile/shop/:shopId
// READ RULE: price500 = p.price500 || p.extraData?.price500 || p.price | image = p.thumbnail || p.image || p.extraData?.thumbnail
//            logo = shop.logo || shop.shopLogo | banner = shop.banner || shop.coverPhoto | ownerPhoto = shop.ownerPhotoUrl
// RULE V5: shopId SIRF URL se aayega. Is file me koi bhi browser storage use NAHI hoga.
// OPEN/CLOSE - V6 - SINGLE OWNER FIX:
//   1. Topbar button ka 1 hi maalik hai = YE FILE. dashboard.html me load hone wala common/js/shop-toggle.js
//      apna click listener lagata hai, isliye bindShopToggleUI() me button ko clone karke uska listener uda dete hain,
//      phir khud click lagate hain. Dobara toggle nahi hoga, double POST nahi jayega.
//   2. Button ka text kabhi btn.innerText se MAT badlo - usse andar wala <span id="toggleText"> udd jata hai.
//      Sirf toggleText ka textContent badlo + button pe open/closed class lagao.
//   3. Timing ka 1 hi sach hai = GET/POST /api/common/shop-toggle/:shopId/status + /timing.
//      Load bhi wahin se, Save bhi wahin se. fillShopProfileUI() / loadShopData() timing ko haath NAHI lagayenge.
//      Warna Profile wali timing aur Shop-Toggle wali timing alag-alag dikhegi.
//   4. Order KABHI NAHI RUKEGA. Shop Closed sirf dikhane ke liye hai. Checkout me koi guard MAT lagana.
//      Band dukaan ka bhi order banega aur Dashboard pe Pending me dikhega.
// CODE 12 FIX: Socket new-order pe showNewOrderPopup() chalega. Low-stock Loader wale component se sync hoga.
// FIX V7 FINAL - CommonOrders HATAYA: CommonOrders.list({role...}) ko Server object samajh ke
//   role=[Object Object] 400 deta tha, isliye Orders hamesha khaali dikhte the. Ab Orders + Status
//   dono seedha fetch se jayenge, koi object URL me nahi jayega. Baaki sab kuch waisa hi hai.
// FIX V8 COMMON: Orders List = GET /api/common/checkout/orders/shop/:shopId - Pehle /api/common/orders/list tha jo Server pe hai hi nahi.
// FIX V8 COMMON: Order Status = PUT /api/common/checkout/order/:orderId/status - Pehle /orders/:id/status tha, ek 's' ka fark tha.
// FIX V8 COMMON: rejected -> cancelled - Server pe rejected allowed hi nahi hai, bhejte hi 400 aata tha.
// FIX V8 COMMON: Shop-Toggle = POST /api/common/shop-toggle/:shopId/status/toggle + /status/timing - Pehle /toggle tha jo galat tha.
// FIX V9 PHOTO: Purane product database me bina photo ke pade hain. normProduct me photo khaali ho toh
//   category dekh ke ACHAR_PHOTOS me se photo lagegi. Jiski apni photo hai, uski wahi rahegi. Baki kuch nahi badla.

(function () {
  var params = new URLSearchParams(location.search);
  // shopId SIRF URL se - kahi aur se NAHI. V4 me yahan browser storage se uthata tha, wahi dhokha tha.
  var shopId = params.get('shopId') || params.get('id') || '';
  window.SHOP_ID = shopId;
  window.shopId = shopId;
  window.SHOP_TYPE = 'achar-shop';
  var ROLE = 'shop_owner';
  var API = window.API_BASE || location.origin;
  var SHOP_TYPE = 'achar-shop';

  // Token / userId SIRF AuthCore se - browser storage se NAHI
  function getToken(){
    try{ if(window.AuthCore && window.AuthCore.getToken) return window.AuthCore.getToken() || ''; }catch(e){}
    return window.USER_TOKEN || '';
  }
  function getUserId(){
    try{ if(window.AuthCore && window.AuthCore.getUserId) return window.AuthCore.getUserId() || ''; }catch(e){}
    if(window.currentUser && window.currentUser._id) return window.currentUser._id;
    return '';
  }
  function getBuyerId(){ return getUserId(); }

  var shopData = {};
  var allProducts = [];
  var allOrders = [];
  var productFilter = 'All';
  var orderFilter = 'all';
  var manualQty = {};

  // OPEN/CLOSE - V6 - Ye 3 variable hi sach hain, kahi aur se mat padhna
  var shopIsOpen = true;
  var shopTiming = { openingTime: '09:00', closingTime: '21:00', open: '09:00', close: '21:00' };
  var toggleBusy = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(v) { var n = Number(v); return Number.isFinite(n) ? n : 0; }
  function toast(m) {
    var t = $('toast');
    if (!t) return alert(m);
    t.textContent = m; t.style.display = 'block';
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = 'none'; }, 2800);
  }
  function getHeaders() {
    var token = getToken();
    return { 'Content-Type': 'application/json', 'x-shop-id': shopId, 'x-role': ROLE, 'x-buyer-id': getUserId(), ...(token ? { 'Authorization': 'Bearer ' + token } : {}) };
  }
  function getProfileHeaders() {
    return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getToken(), 'x-buyer-id': getUserId() };
  }
  function shopUrl() { return location.origin + '/shop-templates/achar-shop/customer-view.html?shopId=' + encodeURIComponent(shopId); }
  function returnUrl() { return location.href.split('?')[0] + '?shopId=' + encodeURIComponent(shopId); }
  function productFormUrl(extra) {
    return '../common/products/product-form.html?shopId=' + encodeURIComponent(shopId) + '&type=' + SHOP_TYPE + '&shopType=' + SHOP_TYPE + '&returnUrl=' + encodeURIComponent(returnUrl()) + (extra || '');
  }
  function to24(t) {
    if (!t) return '09:00';
    if (t.includes('AM') || t.includes('PM')) {
      var parts = t.split(' '); var tm = parts[0]; var mod = parts[1];
      var hm = tm.split(':'); var h = hm[0]; var m = hm[1] || '00';
      if (h === '12') h = '00'; if (mod === 'PM') h = String(num(h) + 12);
      return String(h).padStart(2, '0') + ':' + m;
    }
    return t;
  }
  function to12(t) {
    if (!t) return '09:00 AM';
    if (t.includes('AM') || t.includes('PM')) return t;
    var hm = t.split(':'); var h = num(hm[0]); var m = hm[1] || '00';
    var mod = h >= 12 ? 'PM' : 'AM'; var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + m + ' ' + mod;
  }

  // ===== V9: PURANE PRODUCT KI PHOTO - 50 photo, category wise =====
  // Seed se bane naye product me photo saath aati hai.
  // Purane product database me bina photo ke pade hain, unke liye yahin se photo dikha dete hain.
  var PHOTO_U = 'https://images.unsplash.com/photo-';
  var PHOTO_Q = '?w=800&q=80&auto=format&fit=crop';
  var ACHAR_PHOTOS = {
    Aam: ['1553279768-865429fa0078','1591073113125-e46713c829ed','1601493700631-2b16ec4b4716','1626082927389-6cd097cdc6ec','1596040033229-a9821ebd058d'],
    Nimbu: ['1590502593747-42a996133562','1587496679742-bad502958fbf','1600271886742-f049cd451bba','1553530666-ba11a7da3888'],
    Mix: ['1596040033229-a9821ebd058d','1532336414038-cf19250c5757','1506368249639-73a05d6f6488','1587049352846-4a222e784d38','1474979266404-7eaacbcd87c5'],
    Murabba: ['1587049352846-4a222e784d38','1587049352851-8d4e89133924','1553279768-865429fa0078','1590502593747-42a996133562'],
    Gajar: ['1598170845058-32b9d6a5da37','1445282768818-728615cc910a','1447175008436-054170c2e979','1596040033229-a9821ebd058d'],
    Lahsun: ['1540148426945-6cf22a6b2383','1532336414038-cf19250c5757','1506368249639-73a05d6f6488'],
    Mirchi: ['1526346698789-22fd84314424','1588252303783-cb6a9a3d0c3c','1596040033229-a9821ebd058d','1532336414038-cf19250c5757'],
    Amla: ['1615485290382-441e4d049cb5','1587049352846-4a222e784d38','1506368249639-73a05d6f6488'],
    Karela: ['1518843875459-f738682238a6','1540420773420-3366772f4999'],
    Baingan: ['1659261200833-ec8761558af7','1613881556211-0f0a1a0a0a0a','1596040033229-a9821ebd058d'],
    Gobhi: ['1510627498534-cf7e9002facc','1568584711075-3d021a7c3e3a','1540420773420-3366772f4999'],
    Adrak: ['1615485500704-8e990f9900f7','1606913084603-3e7702b01627','1590502593747-42a996133562'],
    Imli: ['1596040033229-a9821ebd058d','1532336414038-cf19250c5757'],
    Haldi: ['1615485500834-bc10199bc727','1596040033229-a9821ebd058d'],
    Keri: ['1601493700631-2b16ec4b4716','1591073113125-e46713c829ed','1553279768-865429fa0078'],
    Other: ['1587049352846-4a222e784d38','1596040033229-a9821ebd058d','1474979266404-7eaacbcd87c5']
  };
  function acharPhoto(p) {
    var cat = (p && (p.category || (p.extraData && p.extraData.category))) || 'Other';
    var list = ACHAR_PHOTOS[cat] || ACHAR_PHOTOS.Other;
    // Naam se number banao, taaki ek product ki photo har baar wahi rahe, badle nahi
    var naam = String((p && p.name) || '');
    var n = 0;
    for (var i = 0; i < naam.length; i++) n += naam.charCodeAt(i);
    return PHOTO_U + list[n % list.length] + PHOTO_Q;
  }

  function normProduct(p, i) {
    var ex = p.extraData || {};
    var price500 = num(p.price500 || ex.price500 || p.price || 0);
    var price1kg = num(p.price1kg || ex.price1kg || 0);
    return {
      _id: p._id || p.id || ('achar-' + (i + 1)), id: p._id || p.id || ('achar-' + (i + 1)),
      name: p.name || '',
      brand: p.brand || ex.brand || 'Maa Ke Haath Ka',
      category: p.category || ex.category || 'Other',
      price: price500, price500: price500, price1kg: price1kg,
      mrp: num(p.mrp || ex.mrp || 0),
      stock: num(p.stock ?? ex.stock ?? 0),
      lowStockAlert: num(p.lowStockAlert || ex.lowStockAlert || 2),
      jarType: p.jarType || ex.jarType || 'Glass',
      spiceLevel: p.spiceLevel || ex.spiceLevel || 'Medium',
      weight: p.weight || ex.weight || '500g',
      unit: p.unit || ex.unit || 'jar',
      image: p.thumbnail || p.image || ex.thumbnail || ex.image || acharPhoto(p),
      thumbnail: p.thumbnail || p.image || ex.thumbnail || ex.image || acharPhoto(p),
      description: p.description || ex.description || p.desc || ex.desc || '',
      extraData: ex,
      isActive: p.isActive !== false,
      shopId: p.shopId || shopId, shopType: p.shopType || SHOP_TYPE
    };
  }
  // Profile ke liye - address kabhi object kabhi string aata hai, isliye 1 jagah se nikaalo
  function shopAddressStr(s) {
    if (!s) return '';
    if (typeof s.address === 'string') return s.address;
    if (s.address && s.address.line1) return s.address.line1 + (s.address.city ? ', ' + s.address.city : '');
    return s.shopAddress || s.fullAddress || '';
  }
  function shopLogoUrl(s) { return (s && (s.logo || s.shopLogo || s.uploadedLogo || s.image)) || ''; }
  function shopBannerUrl(s) { return (s && (s.banner || s.coverPhoto || s.cover || s.bannerPhotoUrl)) || ''; }
  function shopOwnerPhotoUrl(s) { return (s && (s.ownerPhotoUrl || s.ownerPhoto || s.ownerAvatar)) || ''; }
    // ================= NAV / PAGE =================
  function showPage(page) {
    document.querySelectorAll('.page').forEach(function (el) { el.classList.toggle('active', el.dataset.page === page); });
    document.querySelectorAll('.nav button[data-page]').forEach(function (b) { b.classList.toggle('active', b.dataset.page === page); });
    var titles = { home: 'Overview', products: 'Products', orders: 'Orders', wallet: 'Earnings & Wallet', settings: 'Settings', profile: 'Profile', location: 'Location' };
    var subs = { home: 'Aaj ka hisaab, ek nazar me', products: 'Achar - Search, stock, edit', orders: 'Common Checkout se aaye orders', wallet: 'Common Order se bana hisaab', settings: 'Timing aur contact', profile: 'Shop profile - Common Profile', location: 'Location aur delivery range' };
    if ($('pageTitle')) $('pageTitle').textContent = titles[page] || 'Overview';
    if ($('pageSub')) $('pageSub').textContent = subs[page] || '';
    if (window.innerWidth <= 900) { var sb = $('sidebar'); if (sb) sb.classList.remove('open'); var ov = $('overlay'); if (ov) ov.classList.remove('show'); }
  }
  window.showPage = showPage;

  function bindNav() {
    document.querySelectorAll('.nav button[data-page]').forEach(function (b) {
      b.addEventListener('click', function () { showPage(b.dataset.page); });
    });
    document.querySelectorAll('[data-goto]').forEach(function (el) {
      el.addEventListener('click', function () { showPage(el.dataset.goto); });
    });
    var menuBtn = $('menuBtn'); if (menuBtn) menuBtn.addEventListener('click', function () { $('sidebar').classList.add('open'); $('overlay').classList.add('show'); });
    var ov = $('overlay'); if (ov) ov.addEventListener('click', function () { $('sidebar').classList.remove('open'); ov.classList.remove('show'); });
    var notifBtn = $('notifBtn'); if (notifBtn) notifBtn.addEventListener('click', function () { showPage('orders'); });
    var add1 = $('addAcharBtn'); if (add1) add1.addEventListener('click', openProductForm);
    var add2 = $('addAcharBtn2'); if (add2) add2.addEventListener('click', openProductForm);
    var qa = $('quickAddBtn'); if (qa) qa.addEventListener('click', openQuickAdd);
    var mo = $('newOrderBtn'); if (mo) mo.addEventListener('click', openManualOrder);
    var wa = $('whatsappShareBtn'); if (wa) wa.addEventListener('click', shareWhatsApp);
    var sa = $('saveAnnouncement'); if (sa) sa.addEventListener('click', saveAnnouncement);
    var st = $('saveTiming'); if (st) st.addEventListener('click', saveTiming);
    var sp = $('savePhone'); if (sp) sp.addEventListener('click', savePhone);
    var spf = $('saveProfileBtn'); if (spf) spf.addEventListener('click', saveProfile);
    var sl = $('saveLocationBtn'); if (sl) sl.addEventListener('click', saveLocation);
    var ll = $('loadLocationBtn'); if (ll) ll.addEventListener('click', loadLocation);
    var mos = $('moSaveBtn'); if (mos) mos.addEventListener('click', saveManualOrder);
    var spInput = $('searchProduct'); if (spInput) spInput.addEventListener('input', function () { renderProducts(); });
    document.querySelectorAll('#orderChips .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        document.querySelectorAll('#orderChips .chip').forEach(function (x) { x.classList.remove('active'); });
        c.classList.add('active');
        orderFilter = c.dataset.orderFilter || 'all';
        renderOrders();
      });
    });
    // PROFILE - 3 ALAG PHOTO - 3 ALAG INPUT - HTML me onchange bhi hai, yahan backup hai
    // Purana wala handleOwnerImage(file) wala tareeka DELETE - wo Achar /upload pe jata tha
    var logoIn = $('shopLogoInput'); if (logoIn) logoIn.addEventListener('change', function () { changeShopLogo(logoIn); });
    var bannerIn = $('shopBannerInput'); if (bannerIn) bannerIn.addEventListener('change', function () { changeShopBanner(bannerIn); });
    var ownerIn = $('ownerInput'); if (ownerIn) ownerIn.addEventListener('change', function () { changeOwnerPhoto(ownerIn); });
    var oib = $('ownerImgBig'); if (oib) oib.addEventListener('click', function () { if ($('ownerInput')) $('ownerInput').click(); });
    var logoPrev = $('shopLogoPreview'); if (logoPrev) logoPrev.addEventListener('click', function () { if ($('shopLogoInput')) $('shopLogoInput').click(); });
    var bannerPrev = $('shopBannerPreview'); if (bannerPrev) bannerPrev.addEventListener('click', function () { if ($('shopBannerInput')) $('shopBannerInput').click(); });
  }

  function shareWhatsApp() {
    var msg = 'Namaste! ' + (shopData.shopName || 'Achar Shop') + ' se ghar ka bana shuddh achar order karo: ' + shopUrl();
    try {
      if (window.WhatsAppShare && window.WhatsAppShare.share) return window.WhatsAppShare.share(shopUrl(), msg);
      if (window.ShareCore && window.ShareCore.whatsapp) return window.ShareCore.whatsapp(shopUrl(), msg);
    } catch (e) {}
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  }

  // ================= INIT =================
  async function init() {
    if (!shopId) {
      toast('Shop ID nahi mili. Shop list se dobara kholo.');
      return;
    }
    if ($('shopIdDisplay')) $('shopIdDisplay').textContent = 'Shop ID: ' + shopId;
    bindNav();
    bindShopToggleUI();
    // PROFILE PEHLE - Common Profile se, phir Achar ka bacha hua data - ulta karoge toh Logo udd jayega
    await loadShopProfile();
    await loadShopData();
    // OPEN/CLOSE + TIMING - V6 - Profile ke BAAD dobara Shop-Toggle se lo, taaki Profile wali timing overwrite na kare
    await loadShopToggleStatus();
    await loadCommonOrders();
    await loadProducts();
    renderAll();
    initSocket();
    setInterval(function () { loadCommonOrders().then(renderAll).catch(function () {}); }, 30000);
    window.addEventListener('focus', function () { loadProducts().then(renderAll).catch(function () {}); });
    // Common Profile se wapas aaye toh Profile dobara load karo - Timing dobara mat chhedo, wo Shop-Toggle se hi aayegi
    window.addEventListener('focus', function () { loadShopProfile().catch(function () {}); });
    window.addEventListener('focus', function () { loadShopToggleStatus().catch(function () {}); });
  }

  // ================= OPEN / CLOSE - V6 - SINGLE OWNER - FULL =================
  function bindShopToggleUI() {
    var btn = $('shopToggle');
    if (!btn) return;
    // FIX V6-1: Button ka 2 maalik wala lafda khatam - clone karke purane listeners uda do
    // dashboard.html me common/js/shop-toggle.js bhi load hai, usne apna click laga rakha hai.
    // Clone karne se uske saare listener udd jate hain, sirf HTML + class + andar ka span bachta hai.
    try {
      var fresh = btn.cloneNode(true);
      if (btn.parentNode) btn.parentNode.replaceChild(fresh, btn);
      btn = fresh;
    } catch (e) {}
    // Common wale instance ko bhi chup kara do - taaki wo dobara bind na kare ya toggle na mare
    try {
      if (window.shopToggle) { window.shopToggle.toggle = function () {}; window.shopToggle.isOpen = shopIsOpen; }
      window.__ACHAR_TOGGLE_OWNED = true;
    } catch (e) {}
    // Ab 1 hi click - sirf ye file chalegi
    btn.addEventListener('click', toggleShopStatus);
    // Pehli baar Server se status lo
    loadShopToggleStatus();
  }

  async function loadShopToggleStatus() {
    try {
      var res = await fetch(API + '/api/common/shop-toggle/' + encodeURIComponent(shopId) + '/status', { headers: getHeaders() });
      var d = await res.json().catch(function () { return {}; });
      if (d && d.success) {
        shopIsOpen = d.isOpen !== false;
        if (d.timing) {
          shopTiming = {
            openingTime: d.timing.openingTime || d.timing.open || '09:00',
            closingTime: d.timing.closingTime || d.timing.close || '21:00',
            open: d.timing.openingTime || d.timing.open || '09:00',
            close: d.timing.closingTime || d.timing.close || '21:00'
          };
        }
        if (d.openingTime) shopTiming.openingTime = d.openingTime;
        if (d.closingTime) shopTiming.closingTime = d.closingTime;
        // shopData me bhi sync rakho, taaki koi aur function purana timing na dikhaye - par Input sirf yahan se bharega
        shopData.isOpen = shopIsOpen;
        shopData.timing = { open: shopTiming.open, close: shopTiming.close, openingTime: shopTiming.openingTime, closingTime: shopTiming.closingTime };
        shopData.openTime = shopTiming.open;
        shopData.closeTime = shopTiming.close;
        updateToggleUI(shopIsOpen);
        fillTimingInputs();
      }
    } catch (e) {}
  }

  function fillTimingInputs() {
    if ($('openTime')) $('openTime').value = to24(shopTiming.open || shopTiming.openingTime || '09:00');
    if ($('closeTime')) $('closeTime').value = to24(shopTiming.close || shopTiming.closingTime || '21:00');
  }

  function updateToggleUI(isOpen) {
    shopIsOpen = !!isOpen;
    var btn = $('shopToggle'); if (!btn) return;
    // FIX V6-2: btn.innerText KABHI MAT KARNA - usse <span id="toggleText"> udd jata hai, phir dobara update hi nahi hota
    // Sirf span ka text badlo + button pe class lagao
    var txt = $('toggleText');
    if (txt) txt.textContent = shopIsOpen ? 'Open' : 'Closed';
    btn.classList.toggle('open', shopIsOpen);
    btn.classList.toggle('closed', !shopIsOpen);
    btn.dataset.open = String(shopIsOpen);
    btn.disabled = toggleBusy;
    // Common wale instance ko bhi sync me rakho, taaki koi aur file purana status na padhe
    try { if (window.shopToggle) window.shopToggle.isOpen = shopIsOpen; } catch (e) {}
  }

  async function toggleShopStatus() {
    if (toggleBusy) return;
    var next = !shopIsOpen;
    var prev = shopIsOpen;
    toggleBusy = true;
    // Optimistic - pehle button badlo, fail hua toh wapas palat denge - dhokha nahi denge
    updateToggleUI(next);
    try {
      // FIX V8: Sahi route = /status/toggle - Pehle /toggle tha, Server pe hai hi nahi
      var res = await fetch(API + '/api/common/shop-toggle/' + encodeURIComponent(shopId) + '/status/toggle', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ isOpen: next, shopId: shopId, role: ROLE, userId: getUserId() })
      });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || (d.success === false)) throw new Error((d && d.message) || 'Toggle fail');
      shopIsOpen = d.isOpen !== undefined ? !!d.isOpen : next;
      if (d.timing) shopTiming = d.timing;
      shopData.isOpen = shopIsOpen;
      updateToggleUI(shopIsOpen);
      toast(shopIsOpen ? '🟢 Shop Open ho gayi' : '🔴 Shop Closed ho gayi - Order phir bhi aayega, rokega nahi');
    } catch (e) {
      // Server pe save nahi hua toh button wapas purana
      updateToggleUI(prev);
      toast('❌ ' + e.message);
    } finally {
      toggleBusy = false;
      updateToggleUI(shopIsOpen);
    }
  }
  window.toggleShopStatus = toggleShopStatus;
  window.updateToggleUI = updateToggleUI;
  window.loadShopToggleStatus = loadShopToggleStatus;

  // CODE 12: Naya order aaya toh popup dikhana - Loader wala new-order-popup component
  function handleNewOrderSocket(d) {
    // Socket se kabhi poora order aata hai, kabhi sirf orderId - dono haal me pehle list dobara lo
    toast('🧾 Naya order aaya!');
    loadCommonOrders().then(function () {
      renderAll();
      try {
        var order = null;
        var incomingId = d && (d.orderId || d._id || d.id || (d.order && (d.order.orderId || d.order._id || d.order.id)));
        if (incomingId) {
          for (var i = 0; i < allOrders.length; i++) {
            var o = allOrders[i];
            if (String(o.orderId) === String(incomingId) || String(o._id) === String(incomingId)) { order = o; break; }
          }
        }
        if (!order) {
          // Sabse naya placed order hi naya wala hoga
          var placed = allOrders.filter(function (o) { return o.orderStatus === 'placed'; });
          placed.sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
          order = placed[0] || null;
        }
        if (order && window.showNewOrderPopup) {
          // Popup wala khud yaad rakhega - ek order ka popup 2 baar nahi dikhega
          window.showNewOrderPopup({
            _id: order._id, id: order._id, orderId: order.orderId,
            customerName: order.customerName, customerPhone: order.customerPhone,
            items: order.items, total: order.total, paymentMethod: order.payment,
            address: order.customerAddress
          });
        } else if (d && window.showNewOrderPopup && (d.items || d.total)) {
          window.showNewOrderPopup(d);
        }
      } catch (e) {}
    }).catch(function () {});
  }

  function initSocket() {
    try {
      if (window.SocketCore && window.SocketCore.on) {
        window.SocketCore.on('new-order', function (d) {
          if (d && d.shopId && String(d.shopId) !== String(shopId)) return;
          handleNewOrderSocket(d);
        });
        window.SocketCore.on('shop-status-changed', function (d) {
          if (d && String(d.shopId) === String(shopId)) {
            if (d.timing) {
              shopTiming = d.timing;
              shopData.timing = d.timing;
              fillTimingInputs();
            }
            updateToggleUI(d.isOpen);
          }
        });
      }
      if (window.shopSocket) {
        window.shopSocket.on('new-order', function (d) { handleNewOrderSocket(d); });
      }
    } catch (e) {}
  }
    // ================= SHOP PROFILE - COMMON UNIFIED PROFILE - V24 =================
  async function loadShopProfile() {
    // 1. UnifiedProfile - sabse pehle, yahi asli Shop hai - shopId deke bulayenge
    try {
      if (window.UnifiedProfile && window.UnifiedProfile.loadMyProfile) {
        var prof = await window.UnifiedProfile.loadMyProfile({ shopId: shopId, role: 'shop_owner', userId: getUserId() });
        if (prof && prof.success && (prof.shop || prof.user)) {
          shopData = Object.assign({}, shopData, prof.shop || prof.user);
          fillShopProfileUI();
          return shopData;
        }
      }
    } catch (e) { console.warn('[achar] UnifiedProfile fail', e.message); }
    // 2. Direct Common API - HAMESHA Server se
    try {
      var token = getToken();
      var buyerId = getBuyerId();
      var res = await fetch(API + '/api/common/profile/me?buyerId=' + encodeURIComponent(buyerId) + '&role=shop_owner&shopId=' + encodeURIComponent(shopId), {
        headers: { 'Authorization': 'Bearer ' + token, 'x-buyer-id': buyerId }
      });
      var data = await res.json().catch(function () { return {}; });
      if (data && data.success && (data.shop || data.user)) {
        shopData = Object.assign({}, shopData, data.shop || data.user);
        fillShopProfileUI();
        return shopData;
      }
    } catch (e) {}
    // 3. NO Local cache - API fail ho toh bhi galat / purani dukaan nahi dikhayenge. Server se nahi mili toh khaali rahegi.
    return shopData;
  }

  function fillShopProfileUI() {
    if (!shopData) return;
    var logo = shopLogoUrl(shopData);
    var banner = shopBannerUrl(shopData);
    var ownerPhoto = shopOwnerPhotoUrl(shopData);
    var name = shopData.shopName || shopData.name || 'Maa Ke Haath Ka Achar';
    var ownerName = shopData.ownerName || '';

    if ($('shopName')) $('shopName').textContent = ownerName ? ownerName + ' ki Dukaan' : name;
    // Sidebar me Owner Photo dikhega - Logo nahi
    if ($('ownerImg') && ownerPhoto) $('ownerImg').src = ownerPhoto;
    // Profile page - 3 alag photo
    if ($('shopLogoPreview') && logo) $('shopLogoPreview').src = logo;
    if ($('shopLogoImg') && logo) $('shopLogoImg').src = logo;
    if ($('shopBannerPreview') && banner) $('shopBannerPreview').src = banner;
    if ($('bannerUrlInput') && banner) $('bannerUrlInput').value = banner;
    if ($('ownerImgBig') && ownerPhoto) $('ownerImgBig').src = ownerPhoto;

    if ($('announcementInput')) $('announcementInput').value = shopData.announcement || shopData.tagline || '';
    if ($('shopPhoneInput')) $('shopPhoneInput').value = shopData.phone || shopData.ownerPhone || '';
    if ($('ownerNameInput')) $('ownerNameInput').value = ownerName;
    if ($('profileAddressInput')) $('profileAddressInput').value = shopAddressStr(shopData);
    if ($('shopAddress')) $('shopAddress').value = shopAddressStr(shopData);
    if ($('deliveryRange')) $('deliveryRange').value = shopData.deliveryRange || 5;
    if ($('locationType')) $('locationType').value = shopData.locationType || 'fixed';
    // TIMING - V6 FIX: Yahan timing MAT bharo. Timing ka 1 hi sach hai = Shop-Toggle.
    // Pehle yahan shopData.timing se openTime/closeTime bharte the, isliye Profile wali timing aur Shop-Toggle wali timing alag dikhti thi.
    // Ab timing sirf loadShopToggleStatus() -> fillTimingInputs() se bharegi. Yahan kuch nahi karna.
    // NO CACHE - dobara kholne pe bhi Server se hi mangega
    window.SHOP_PROFILE = shopData;
  }

  // --- 3 PHOTO - 3 ALAG FUNCTION ---
  async function changeShopLogo(inputEl) {
    if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
    if (!window.UnifiedProfile) return toast('Profile system load nahi hua - page refresh karo');
    var r = await window.UnifiedProfile.handleFileInput(inputEl, {
      role: 'shop_logo', field: 'logo', type: 'logo', shopId: shopId, userId: getUserId(),
      previewSelector: '#shopLogoPreview, #shopLogoImg',
      msgId: 'profileStatus'
    });
    if (r && r.success) {
      shopData.logo = r.url; shopData.shopLogo = r.url; shopData.uploadedLogo = r.url; shopData.image = r.url;
      fillShopProfileUI();
      toast('✅ Shop Logo save ho gaya - Customer ko dikhega');
    }
  }
  async function changeShopBanner(inputEl) {
    if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
    if (!window.UnifiedProfile) return toast('Profile system load nahi hua - page refresh karo');
    var r = await window.UnifiedProfile.handleFileInput(inputEl, {
      role: 'shop_cover', field: 'banner', type: 'banner', shopId: shopId, userId: getUserId(),
      previewSelector: '#shopBannerPreview',
      msgId: 'profileStatus'
    });
    if (r && r.success) {
      shopData.banner = r.url; shopData.coverPhoto = r.url; shopData.cover = r.url;
      fillShopProfileUI();
      toast('✅ Banner save ho gaya - Customer ko dikhega');
    }
  }
  async function changeOwnerPhoto(inputEl) {
    if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
    if (!window.UnifiedProfile) return toast('Profile system load nahi hua - page refresh karo');
    var r = await window.UnifiedProfile.handleFileInput(inputEl, {
      role: 'shop_owner', field: 'ownerPhotoUrl', type: 'avatar', shopId: shopId, userId: getUserId(),
      previewSelector: '#ownerImg, #ownerImgBig',
      msgId: 'profileStatus'
    });
    if (r && r.success) {
      shopData.ownerPhotoUrl = r.url; shopData.ownerPhoto = r.url; shopData.ownerAvatar = r.url;
      fillShopProfileUI();
      toast('✅ Owner Photo save ho gaya');
    }
  }
  window.changeShopLogo = changeShopLogo;
  window.changeShopBanner = changeShopBanner;
  window.changeOwnerPhoto = changeOwnerPhoto;
  // Purana naam - agar kahin se call ho raha hai toh bhi UnifiedProfile hi chalega
  window.handleOwnerImage = function (inputOrFile) {
    if (inputOrFile && inputOrFile.files) return changeOwnerPhoto(inputOrFile);
    return toast('Owner Photo badalne ke liye file chuno');
  };
  window.handleProfilePicChange = function (inputEl, role, previewSelector) {
    if (window.UnifiedProfile) return window.UnifiedProfile.handleFileInput(inputEl, { role: role || 'shop_logo', shopId: shopId, userId: getUserId(), previewSelector: previewSelector, msgId: 'profileStatus' });
  };

  // --- COMMON PROFILE PAGES ---
  window.openShopProfile = function () { location.href = '../common/profile/profile.html?shopId=' + encodeURIComponent(shopId); };
  window.openShopInfo = function () { location.href = '../common/profile/shop-info.html?shopId=' + encodeURIComponent(shopId); };
  window.openShopGallery = function () { location.href = '../common/profile/shop-gallery.html?shopId=' + encodeURIComponent(shopId); };
  window.openShopTimingPage = function () { location.href = '../common/profile/shop-timing.html?shopId=' + encodeURIComponent(shopId); };
  window.openShopVerification = function () { location.href = '../common/profile/shop-verification.html?shopId=' + encodeURIComponent(shopId); };

  // ================= SHOP DATA - ACHAR ROUTE - SIRF FALLBACK =================
  // RULE: Ye Common Profile ko overwrite NAHI karega. Sirf jo field khaali hai, wahi bharega.
  async function loadShopData() {
    try {
      var res = await fetch(API + '/api/shops/achar/' + encodeURIComponent(shopId), { headers: getHeaders() });
      var data = await res.json().catch(function () { return {}; });
      if (!data.success) throw new Error(data.message || 'Shop load fail');
      var acharShop = data.shop || {};
      // Merge - Common Profile wali value ko khaali Achar wali se mat udao
      Object.keys(acharShop).forEach(function (k) {
        if (shopData[k] === undefined || shopData[k] === '' || shopData[k] === null) shopData[k] = acharShop[k];
      });
      // Logo / Banner / Owner Photo - Common wali hi rahegi, Achar wali se kabhi overwrite nahi hogi
      if ($('shopName')) $('shopName').textContent = shopData.ownerName ? shopData.ownerName + ' ki Dukaan' : (shopData.shopName || shopData.name || 'Maa Ke Haath Ka Achar');
      if ($('pageTitle')) $('pageTitle').textContent = 'Overview';
      fillShopProfileUI();
      // TIMING - V6 FIX: Yahan bhi timing MAT bharo. Sirf loadShopToggleStatus() bharega.
      // Pehle yahan Achar wali timing se openTime bharte the, isliye 2 timing dikhti thi.
    } catch (e) {
      console.warn('[achar] shop load fail', e.message);
    }
  }

  // ================= COMMON ORDERS =================
  function normalizeOrder(o) {
    var status = o.orderStatus || o.status || 'placed';
    // FIX V8: Server pe rejected nahi hai - Purana order rejected me aaya toh cancelled dikhao, nahi toh filter / badge toot jayega
    if (status === 'rejected') status = 'cancelled';
    // FIX V8: deliveryAddress kabhi object aata hai, kabhi string - object ko string me badlo, nahi toh [object Object] dikhega
    var addr = o.customerAddress || o.address || o.deliveryAddress || '';
    if (addr && typeof addr === 'object') addr = addr.full || addr.fullAddress || ((addr.line1 || '') + (addr.city ? ', ' + addr.city : ''));
    return {
      _id: o._id || o.id || '',
      orderId: o.orderId || o.orderCode || o._id || '',
      orderCode: o.orderCode || o.orderId || '',
      customerName: o.customerName || o.buyerName || (o.customer && o.customer.name) || o.deliveryAddress && o.deliveryAddress.name || 'Customer',
      customerPhone: o.customerPhone || o.buyerPhone || (o.customer && o.customer.phone) || (o.deliveryAddress && o.deliveryAddress.phone) || '',
      customerAddress: addr,
      items: o.items || o.products || [],
      total: num(o.totalAmount || o.total || o.grandTotal || o.amount || 0),
      payment: o.paymentMethod || o.paymentMode || o.payment || 'cod',
      orderStatus: status,
      status: status,
      createdAt: o.createdAt || new Date().toISOString()
    };
  }

  async function loadCommonOrders() {
    try {
      // FIX V8: Sahi route = GET /api/common/checkout/orders/shop/:shopId - Pehle /api/common/orders/list tha jo Server pe hai hi nahi
      var url = API + '/api/common/checkout/orders/shop/' + encodeURIComponent(shopId) + '?limit=100';
      var res = await fetch(url, { headers: getHeaders() });
      var data = await res.json().catch(function () { return {}; });
      // Server kabhi {orders: [...]} bhejta hai, kabhi seedha [...] - dono pakdo
      var list = Array.isArray(data) ? data : (data.orders || data.data || data.list || []);
      allOrders = list.map(normalizeOrder);
    } catch (e) {
      console.warn('[achar] common orders fail', e.message);
      allOrders = [];
    }
    return allOrders;
  }

  function orderTotal(o) { return num(o.total); }

  function statusBadge(s) {
    var map = { placed: 'amber', confirmed: 'green', packed: 'green', out_for_delivery: 'blue', delivered: 'green', cancelled: 'red', rejected: 'red' };
    var label = { placed: 'Placed', confirmed: 'Confirmed', packed: 'Packed', out_for_delivery: 'On Way', delivered: 'Delivered', cancelled: 'Cancelled', rejected: 'Rejected' };
    return '<span class="badge ' + (map[s] || 'grey') + '">' + (label[s] || s) + '</span>';
  }

  function orderCard(o) {
    var itemsText = (o.items || []).map(function (it) { return esc(it.name || it.productName || 'Item') + ' x ' + (it.qty || it.quantity || 1); }).join(', ') || 'Items';
    var btns = '';
    if (o.orderStatus === 'placed') {
      btns = '<button class="btn green sm" onclick="acharAccept(\'' + o.orderId + '\')">✅ Accept</button> <button class="btn red sm" onclick="acharReject(\'' + o.orderId + '\')">❌ Reject</button>';
    } else if (o.orderStatus === 'confirmed') {
      btns = '<button class="btn amber sm" onclick="acharPack(\'' + o.orderId + '\')">📦 Packed</button>';
    } else if (o.orderStatus === 'packed') {
      btns = '<span class="badge grey">Shop ka kaam khatam - Ab Delivery Boy ka kaam hai</span>';
    } else {
      btns = '<span class="badge grey">' + esc(o.orderStatus) + '</span>';
    }
    return '<div class="row"><div class="mid"><b>' + esc(o.orderId) + ' - ' + esc(o.customerName) + ' - ₹' + orderTotal(o) + '</b><span>' + esc(itemsText) + ' • ' + esc(o.customerPhone) + ' • ' + esc(o.payment) + '</span></div><div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">' + statusBadge(o.orderStatus) + '<div>' + btns + '</div></div></div>';
  }

  function renderOrders() {
    var el = $('orderList'); if (!el) return;
    var list = orderFilter === 'all' ? allOrders : allOrders.filter(function (o) { return o.orderStatus === orderFilter; });
    if (!list.length) { el.innerHTML = '<div class="empty"><i>🧾</i>Is status me koi order nahi.</div>'; return; }
    el.innerHTML = list.map(orderCard).join('');
    var nav = $('navOrderCount'); if (nav) nav.textContent = String(allOrders.length);
  }

  function renderHomeOrders() {
    var el = $('homeOrders'); if (!el) return;
    var pending = allOrders.filter(function (o) { return ['placed', 'confirmed'].includes(o.orderStatus); });
    if (!pending.length) { el.innerHTML = '<div class="empty">✅ Koi pending order nahi.<br>Customer jab checkout karega, yahan aayega.</div>'; return; }
    el.innerHTML = pending.slice(0, 3).map(orderCard).join('');
    var navP = $('navPendingCount'); if (navP) navP.textContent = String(pending.length);
  }

  // ================= WALLET - V6 FIX: Cancelled / Rejected ko nikaal ke gino =================
  function renderStatsAndWallet() {
    // FIX V6: Pehle cancelled / rejected bhi Total Sale me judte the, isliye Earning galat dikhti thi.
    // Ab sirf valid orders se hisaab banega.
    var validOrders = allOrders.filter(function (o) { return o.orderStatus !== 'cancelled' && o.orderStatus !== 'rejected'; });
    var today = new Date().toDateString();
    var todayOrders = validOrders.filter(function (o) { return new Date(o.createdAt).toDateString() === today; });
    var todaySale = todayOrders.reduce(function (s, o) { return s + orderTotal(o); }, 0);
    var totalSale = validOrders.reduce(function (s, o) { return s + orderTotal(o); }, 0);
    var fee = Math.round(totalSale * 0.05);
    var earn = totalSale - fee;
    var deliveredSale = validOrders.filter(function (o) { return o.orderStatus === 'delivered'; }).reduce(function (s, o) { return s + orderTotal(o); }, 0);
    var pendingSale = validOrders.filter(function (o) { return ['placed', 'confirmed', 'packed'].includes(o.orderStatus); }).reduce(function (s, o) { return s + orderTotal(o); }, 0);
    if ($('todaySale')) $('todaySale').textContent = String(todaySale);
    if ($('todayOrdersLine')) $('todayOrdersLine').textContent = todayOrders.length + ' orders today';
    if ($('totalOrders')) $('totalOrders').textContent = String(allOrders.length);
    if ($('myEarning')) $('myEarning').textContent = String(earn);
    if ($('walletTotal')) $('walletTotal').textContent = String(totalSale);
    if ($('walletFee')) $('walletFee').textContent = String(fee);
    if ($('walletEarn')) $('walletEarn').textContent = String(earn);
    if ($('walletPending')) $('walletPending').textContent = String(pendingSale);
    if ($('walletDelivered')) $('walletDelivered').textContent = String(deliveredSale);
    var weekEl = $('weekList'); if (weekEl) {
      var days = [];
      for (var i = 6; i >= 0; i--) {
        var d = new Date(); d.setDate(d.getDate() - i);
        var ds = d.toDateString();
        var sum = validOrders.filter(function (o) { return new Date(o.createdAt).toDateString() === ds; }).reduce(function (s, o) { return s + orderTotal(o); }, 0);
        days.push('<div class="kv"><span>' + d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + '</span><b>₹' + sum + '</b></div>');
      }
      weekEl.innerHTML = days.join('');
    }
    var notifDot = $('notifDot'); if (notifDot) notifDot.style.display = allOrders.some(function (o) { return o.orderStatus === 'placed'; }) ? 'block' : 'none';
  }

  function renderAll() {
    renderOrders();
    renderHomeOrders();
    renderStatsAndWallet();
    renderProducts();
    renderHomeProducts();
  }

  // ================= ORDER STATUS - COMMON =================
  async function changeOrderStatus(orderId, status) {
    // FIX V8: rejected Server pe allowed nahi hai - Reject dabane pe cancelled jayega
    var serverStatus = status === 'rejected' ? 'cancelled' : status;
    if ((serverStatus === 'cancelled') && !confirm('Ye order ' + status + ' karein?')) return;
    try {
      // FIX V8: Sahi route = PUT /api/common/checkout/order/:orderId/status - Pehle /api/common/orders/:id/status tha
      var res = await fetch(API + '/api/common/checkout/order/' + encodeURIComponent(orderId) + '/status', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status: serverStatus, orderStatus: serverStatus, role: ROLE, userId: shopId, shopId: shopId })
      });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || !d.success) throw new Error((d && d.message) || 'Status fail - Common checkout.routes.js check karo');
      toast('Order ' + serverStatus + ' ho gaya');
      await loadCommonOrders();
      renderAll();
    } catch (e) {
      toast('Status fail: ' + e.message);
    }
  }
  window.acharAccept = function (id) { return changeOrderStatus(id, 'confirmed'); };
  window.acharReject = function (id) { return changeOrderStatus(id, 'rejected'); };
  window.acharPack = function (id) { return changeOrderStatus(id, 'packed'); };
  window.changeOrderStatus = changeOrderStatus;
    // ================= PRODUCTS - WORLD MODEL =================
  async function loadProducts() {
    try {
      if (window.WorldProductManager && window.WorldProductManager.getProducts) {
        var list = await window.WorldProductManager.getProducts({ shopId: shopId, shopType: SHOP_TYPE });
        allProducts = (list || []).map(normProduct);
      } else if (window.ProductManager && window.ProductManager.getProducts) {
        var list2 = await window.ProductManager.getProducts({ shopId: shopId, shopType: SHOP_TYPE });
        allProducts = (list2 || []).map(normProduct);
      } else {
        var res = await fetch(API + '/api/world-products?shopType=' + SHOP_TYPE + '&shopId=' + encodeURIComponent(shopId) + '&role=dashboard');
        var data = await res.json().catch(function () { return {}; });
        allProducts = (data.data || data.products || []).map(normProduct);
      }
    } catch (e) {
      console.warn('[achar] world products fail', e.message);
      allProducts = [];
    }
    return allProducts;
  }

  function productRow(p) {
    var stock = num(p.stock);
    var low = stock <= num(p.lowStockAlert || 2);
    return '<div class="row"><img src="' + esc(p.image || p.thumbnail || 'https://placehold.co/100/d97706/fff?text=A') + '" onerror="this.src=\'https://placehold.co/100/d97706/fff?text=A\'"><div class="mid"><b>' + esc(p.name) + '</b><span>' + esc(p.category || 'Achar') + ' • ' + esc(p.spiceLevel || '') + ' • ' + esc(p.jarType || '') + ' • 500g ₹' + num(p.price500 || p.price) + ' • 1Kg ₹' + num(p.price1kg || p.price) + '</span></div><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><span class="badge ' + (low ? 'red' : 'green') + '">' + (low ? 'Low Stock' : 'Stock: ' + stock + ' Kg') + '</span><div><button class="btn light sm" onclick="acharEditProduct(\'' + (p._id || p.id) + '\')">Edit</button> <button class="btn red sm" onclick="acharDeleteProduct(\'' + (p._id || p.id) + '\')">Delete</button></div></div></div>';
  }

  function renderProducts() {
    var el = $('inventoryList'); if (!el) return;
    var q = ($('searchProduct') && $('searchProduct').value || '').toLowerCase();
    var list = allProducts.filter(function (p) {
      var okCat = productFilter === 'All' || (p.category || 'Other') === productFilter;
      var okQ = !q || (p.name || '').toLowerCase().includes(q);
      return okCat && okQ;
    });
    var chipsEl = $('categoryChips');
    if (chipsEl) {
      var cats = ['All'].concat(Array.from(new Set(allProducts.map(function (p) { return p.category || 'Other'; }))));
      chipsEl.innerHTML = cats.map(function (c) { return '<button class="chip ' + (c === productFilter ? 'active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
      chipsEl.querySelectorAll('.chip').forEach(function (ch) {
        ch.addEventListener('click', function () {
          productFilter = ch.dataset.cat;
          chipsEl.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('active'); });
          ch.classList.add('active');
          renderProducts();
        });
      });
    }
    if (!list.length) { el.innerHTML = '<div class="empty"><i>🥒</i>Abhi koi product nahi hai. Naya Achar add karo - Product Form khulega.</div>'; return; }
    el.innerHTML = list.map(productRow).join('');
    if ($('navProductCount')) $('navProductCount').textContent = String(allProducts.length);
    if ($('totalProducts')) $('totalProducts').textContent = String(allProducts.length);
    var lowCount = allProducts.filter(function (p) { return num(p.stock) <= num(p.lowStockAlert || 2); }).length;
    if ($('lowStockLine')) $('lowStockLine').textContent = lowCount + ' low stock';
    var stockEl = $('stockAlert');
    if (stockEl) {
      var lows = allProducts.filter(function (p) { return num(p.stock) <= num(p.lowStockAlert || 2); });
      stockEl.innerHTML = lows.length ? lows.slice(0, 5).map(function (p) { return '<div class="kv"><span>' + esc(p.name) + '</span><b style="color:#dc2626">' + num(p.stock) + ' Kg</b></div>'; }).join('') : '<div class="empty">Sab stock thik hai ✅</div>';
      // CODE 12: Loader wale low-stock-alert ko bhi yahi list de do - taaki wo apne galat API pe na jaye, dono jagah ek hi number dikhe
      try {
        if (window.setLowStockList) {
          window.setLowStockList(lows.map(function (p) {
            return { productId: p._id || p.id, id: p._id || p.id, name: p.name, stock: num(p.stock), lowStockAt: num(p.lowStockAlert || 2), image: p.image || p.thumbnail || '' };
          }));
        }
      } catch (e) {}
    }
  }

  function renderHomeProducts() {
    var el = $('homeProducts'); if (!el) return;
    if (!allProducts.length) { el.innerHTML = '<div class="empty">Abhi koi product nahi hai</div>'; return; }
    el.innerHTML = allProducts.slice(0, 3).map(productRow).join('');
  }

  // ================= ADD / EDIT / QUICK ADD - PRODUCT-FORM =================
  function openProductForm() { location.href = productFormUrl(''); }
  function openQuickAdd() { location.href = productFormUrl('&quick=1'); }
  window.openProductForm = openProductForm;
  window.openAddModal = openProductForm;
  window.openQuickAdd = openQuickAdd;
  window.closeAddModal = function () {};
  window.closeQuickAdd = function () {};
  window.saveNewAchar = function () { openProductForm(); };

  window.acharEditProduct = function (id) { location.href = productFormUrl('&editId=' + encodeURIComponent(id)); };

  window.acharDeleteProduct = async function (id) {
    if (!confirm('Ye product delete karein?')) return;
    try {
      if (window.WorldProductManager && window.WorldProductManager.deleteProduct) {
        var r = await window.WorldProductManager.deleteProduct(id);
        if (!r || r.success === false) throw new Error((r && r.message) || 'Delete fail');
      } else if (window.ProductManager && window.ProductManager.deleteProduct) {
        var r2 = await window.ProductManager.deleteProduct(id);
        if (!r2 || r2.success === false) throw new Error('Delete fail');
      } else {
        var res = await fetch(API + '/api/world-products/' + encodeURIComponent(id), { method: 'DELETE', headers: getHeaders() });
        var d = await res.json().catch(function () { return {}; });
        if (!res.ok || (d.success === false)) throw new Error(d.message || 'Delete fail');
      }
      allProducts = allProducts.filter(function (p) { return String(p._id || p.id) !== String(id); });
      renderAll();
      toast('Product delete ho gaya');
    } catch (e) { toast('Delete fail: ' + e.message); }
  };

  window.handleProductImage = function () { openProductForm(); };

  // ================= MANUAL ORDER - COMMON CHECKOUT =================
  function openManualOrder() {
    var el = $('moItems'); if (!el) return;
    manualQty = {};
    if (!allProducts.length) { el.innerHTML = '<div class="empty">Pehle Product Form se product add karo</div>'; }
    else {
      el.innerHTML = allProducts.map(function (p) {
        var id = p._id || p.id;
        return '<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9"><span style="flex:1;font-size:13px;font-weight:600">' + esc(p.name) + ' - ₹' + num(p.price500 || p.price) + '</span><div class="qbox"><button type="button" onclick="acharMoMinus(\'' + id + '\')">-</button><span id="mo-qty-' + id + '">0</span><button type="button" onclick="acharMoPlus(\'' + id + '\')">+</button></div></div>';
      }).join('');
    }
    if ($('moTotal')) $('moTotal').textContent = '0';
    if ($('moName')) $('moName').value = '';
    if ($('moPhone')) $('moPhone').value = '';
    if ($('moAddress')) $('moAddress').value = '';
    $('manualOrderModal').classList.add('open');
  }
  window.openManualOrder = openManualOrder;
  window.closeManualOrder = function () { $('manualOrderModal').classList.remove('open'); };

  function updateMoTotal() {
    var total = 0;
    Object.keys(manualQty).forEach(function (id) {
      var p = allProducts.find(function (x) { return String(x._id || x.id) === String(id); });
      if (p) total += num(p.price500 || p.price) * num(manualQty[id]);
    });
    if ($('moTotal')) $('moTotal').textContent = String(total);
    return total;
  }
  window.acharMoPlus = function (id) {
    manualQty[id] = num(manualQty[id]) + 1;
    var el = $('mo-qty-' + id); if (el) el.textContent = String(manualQty[id]);
    updateMoTotal();
  };
  window.acharMoMinus = function (id) {
    manualQty[id] = Math.max(0, num(manualQty[id]) - 1);
    var el = $('mo-qty-' + id); if (el) el.textContent = String(manualQty[id]);
    updateMoTotal();
  };

  async function saveManualOrder() {
    var name = ($('moName').value || '').trim();
    var phone = ($('moPhone').value || '').trim();
    if (!name) return toast('Customer ka naam likho');
    if (!/^[6-9]\d{9}$/.test(phone)) return toast('Sahi 10 digit phone likho');
    var items = [];
    Object.keys(manualQty).forEach(function (id) {
      if (!num(manualQty[id])) return;
      var p = allProducts.find(function (x) { return String(x._id || x.id) === String(id); });
      if (!p) return;
      items.push({ productId: id, name: p.name, price: num(p.price500 || p.price), qty: num(manualQty[id]), quantity: num(manualQty[id]), image: p.image || p.thumbnail || '' });
    });
    if (!items.length) return toast('Koi item tick karo');
    var total = updateMoTotal();
    try {
      var res = await fetch(API + '/api/common/checkout/' + encodeURIComponent(shopId) + '/place', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          shopId: shopId, supplierId: shopId, supplierRole: 'shop_owner',
          buyerId: 'manual_' + phone, buyerName: name, buyerPhone: phone,
          customerName: name, customerPhone: phone, customerAddress: $('moAddress').value || '',
          items: items, total: total, grandTotal: total,
          payment: $('moPayment').value || 'cod', paymentMethod: $('moPayment').value || 'cod',
          source: 'manual', role: ROLE
        })
      });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || (d.success === false)) throw new Error(d.message || 'Manual order fail');
      toast('✅ Order ban gaya - Common Order me gaya');
      $('manualOrderModal').classList.remove('open');
      await loadCommonOrders();
      renderAll();
      showPage('orders');
    } catch (e) { toast('Order fail: ' + e.message); }
  }

  // ================= SETTINGS / PROFILE SAVE / LOCATION =================
  async function saveAnnouncement() {
    var val = $('announcementInput') ? $('announcementInput').value || '' : '';
    try {
      // Announcement bhi Common Profile me jayega - taaki Customer ko wahi dikhe
      var res = await fetch(API + '/api/common/profile/shop/' + encodeURIComponent(shopId), {
        method: 'PUT',
        headers: getProfileHeaders(),
        body: JSON.stringify({ shopId: shopId, announcement: val, tagline: val })
      });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || (d.success === false)) {
        await fetch(API + '/api/shops/achar/' + encodeURIComponent(shopId) + '/settings', { method: 'PUT', headers: getHeaders(), body: JSON.stringify({ announcement: val }) });
      }
      shopData.announcement = val; shopData.tagline = val;
      // NO CACHE - dobara kholne pe bhi Server se hi mangega
      toast('Announcement save ho gaya');
    } catch (e) { toast('Save fail: ' + e.message); }
  }

  async function saveTiming() {
    var open = $('openTime') ? $('openTime').value || '09:00' : '09:00';
    var close = $('closeTime') ? $('closeTime').value || '21:00' : '21:00';
    try {
      // TIMING - V6 FIX: Sirf 1 jagah save hoga = Shop-Toggle. Achar /settings pe fallback MAT bhejo.
      // Pehle fail hone pe Achar pe chala jata tha, isliye 2 timing ban jati thi.
      // FIX V8: Sahi route = /status/timing - Pehle /timing tha
      var res = await fetch(API + '/api/common/shop-toggle/' + encodeURIComponent(shopId) + '/status/timing', { method: 'POST', headers: getHeaders(), body: JSON.stringify({ open: open, close: close, role: ROLE, userId: shopId, shopId: shopId }) });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || (d.success === false)) throw new Error((d && d.message) || 'Timing save fail - shop-toggle V2 check karo');
      // Server se aayi timing hi sach hai - usi ko rakho
      if (d.timing) {
        shopTiming = d.timing;
        shopData.timing = d.timing;
      } else {
        shopTiming = { open: open, close: close, openingTime: open, closingTime: close };
        shopData.timing = { open: open, close: close, openingTime: open, closingTime: close };
      }
      shopData.openTime = open; shopData.closeTime = close;
      fillTimingInputs();
      if ($('timingStatus')) $('timingStatus').textContent = 'Timing save ho gayi: ' + to12(open) + ' - ' + to12(close);
      toast('Timing save ho gayi');
    } catch (e) { toast('Timing fail: ' + e.message); }
  }

  async function savePhone() {
    var phone = ($('shopPhoneInput') ? $('shopPhoneInput').value || '' : '').trim();
    if (!/^[6-9]\d{9}$/.test(phone)) return toast('Sahi 10 digit phone likho');
    try {
      var res = await fetch(API + '/api/common/profile/shop/' + encodeURIComponent(shopId), {
        method: 'PUT',
        headers: getProfileHeaders(),
        body: JSON.stringify({ shopId: shopId, phone: phone, ownerPhone: phone, whatsapp: phone })
      });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || (d.success === false)) {
        await fetch(API + '/api/shops/achar/' + encodeURIComponent(shopId) + '/settings', { method: 'PUT', headers: getHeaders(), body: JSON.stringify({ phone: phone }) });
      }
      shopData.phone = phone; shopData.ownerPhone = phone;
      // NO CACHE - dobara kholne pe bhi Server se hi mangega
      if ($('phoneStatus')) $('phoneStatus').textContent = 'Number save ho gaya: ' + phone;
      toast('Number save ho gaya');
    } catch (e) { toast('Save fail: ' + e.message); }
  }

  async function saveProfile() {
    var payload = {
      shopId: shopId,
      shopName: shopData.shopName || shopData.name || '',
      name: shopData.shopName || shopData.name || '',
      ownerName: $('ownerNameInput') ? $('ownerNameInput').value || '' : (shopData.ownerName || ''),
      phone: $('shopPhoneInput') ? $('shopPhoneInput').value || '' : (shopData.phone || ''),
      ownerPhone: $('shopPhoneInput') ? $('shopPhoneInput').value || '' : (shopData.phone || ''),
      address: $('profileAddressInput') ? $('profileAddressInput').value || '' : shopAddressStr(shopData),
      shopAddress: $('profileAddressInput') ? $('profileAddressInput').value || '' : shopAddressStr(shopData),
      fullAddress: $('profileAddressInput') ? $('profileAddressInput').value || '' : shopAddressStr(shopData),
      logo: shopLogoUrl(shopData),
      shopLogo: shopLogoUrl(shopData),
      uploadedLogo: shopLogoUrl(shopData),
      image: shopLogoUrl(shopData),
      banner: shopBannerUrl(shopData) || ($('bannerUrlInput') ? $('bannerUrlInput').value || '' : ''),
      coverPhoto: shopBannerUrl(shopData) || ($('bannerUrlInput') ? $('bannerUrlInput').value || '' : ''),
      cover: shopBannerUrl(shopData) || ($('bannerUrlInput') ? $('bannerUrlInput').value || '' : ''),
      ownerPhotoUrl: shopOwnerPhotoUrl(shopData),
      ownerPhoto: shopOwnerPhotoUrl(shopData),
      ownerAvatar: shopOwnerPhotoUrl(shopData),
      announcement: $('announcementInput') ? $('announcementInput').value || '' : (shopData.announcement || ''),
      tagline: $('announcementInput') ? $('announcementInput').value || '' : (shopData.tagline || '')
    };
    try {
      // 1. Common Profile - asli save yahin hoga
      var res = await fetch(API + '/api/common/profile/shop/' + encodeURIComponent(shopId), {
        method: 'PUT',
        headers: getProfileHeaders(),
        body: JSON.stringify(payload)
      });
      var d = await res.json().catch(function () { return {}; });
      if (!res.ok || (d.success === false)) {
        // 2. Fallback - Purana Achar route - sirf naam / phone ke liye, Photo ke liye nahi
        var res2 = await fetch(API + '/api/shops/achar/' + encodeURIComponent(shopId) + '/settings', { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        var d2 = await res2.json().catch(function () { return {}; });
        if (!res2.ok || (d2.success === false)) throw new Error((d && d.message) || (d2 && d2.message) || 'Save fail');
      }
      Object.assign(shopData, payload);
      // NO CACHE - dobara kholne pe bhi Server se hi mangega
      fillShopProfileUI();
      if ($('profileStatus')) $('profileStatus').textContent = '✅ Profile save ho gaya - Customer ko dikhega';
      toast('Profile save ho gaya');
    } catch (e) { toast('Profile fail: ' + e.message); }
  }

  async function saveLocation() {
    // CODE 12 NOTE: Dashboard.html se saveLocationBtn / loadLocationBtn hat gaya hai - Location ab shop-location.html se set hogi.
    // Ye function sirf backup hai, agar kahin se call ho gaya toh bhi crash nahi hoga.
    var payload = {
      locationType: $('locationType') ? $('locationType').value || 'fixed' : 'fixed',
      deliveryRange: num($('deliveryRange') ? $('deliveryRange').value : 5) || 5,
      shopAddress: $('shopAddress') ? $('shopAddress').value || '' : '',
      fullAddress: $('shopAddress') ? $('shopAddress').value || '' : '',
      address: $('shopAddress') ? $('shopAddress').value || '' : ''
    };
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function (pos) {
          payload.lat = pos.coords.latitude;
          payload.lng = pos.coords.longitude;
          payload.latitude = pos.coords.latitude;
          payload.longitude = pos.coords.longitude;
          doSaveLocation(payload);
        }, function () { doSaveLocation(payload); });
      } else {
        doSaveLocation(payload);
      }
    } catch (e) { toast('Location fail: ' + e.message); }
  }
  async function doSaveLocation(payload) {
    try {
      if (window.LocationCore && window.LocationCore.save) {
        await window.LocationCore.save(shopId, payload);
      } else {
        // Location bhi Common Profile me jayegi - taaki Nearby Shops me sahi location jaye
        var res = await fetch(API + '/api/common/profile/shop/' + encodeURIComponent(shopId), {
          method: 'PUT',
          headers: getProfileHeaders(),
          body: JSON.stringify(Object.assign({ shopId: shopId }, payload))
        });
        var d = await res.json().catch(function () { return {}; });
        if (!res.ok || (d.success === false)) {
          await fetch(API + '/api/shops/achar/' + encodeURIComponent(shopId) + '/settings', { method: 'PUT', headers: getHeaders(), body: JSON.stringify(payload) });
        }
      }
      Object.assign(shopData, payload);
      // NO CACHE - dobara kholne pe bhi Server se hi mangega
      if ($('locationStatus')) $('locationStatus').textContent = 'Location save ho gayi';
      toast('Location save ho gayi');
    } catch (e) { toast('Location fail: ' + e.message); }
  }
  async function loadLocation() {
    if ($('locationStatus')) $('locationStatus').textContent = 'Pehle wali: ' + (shopAddressStr(shopData) || '-') + ' | Range: ' + (shopData.deliveryRange || 5) + ' KM | Lat: ' + (shopData.lat || shopData.latitude || '-') + ', Lng: ' + (shopData.lng || shopData.longitude || '-');
  }

  // ================= START =================
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  console.log('✅ Achar Dashboard JS loaded - PRODUCT-FORM (World Model) + Common Orders + COMMON PROFILE (UnifiedProfile) - shopId:', shopId);
})();