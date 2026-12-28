// LOCATION: public/shop-templates/achar-shop/customer-view.js - FULL - PRODUCT-FORM + COMMON PROFILE - V5 - CODE 12 FIX - V6 COMMON FIX - V7 PURANE PRODUCT PHOTO
// RULE: Customer = Dekhega + Cart me dalega + Common Checkout pe jayega. Yahan Accept / Packed ka button kabhi nahi hoga.
// COMMON: WorldProductManager.getProducts = /api/world-products + cart-core + cart-count + api-core + shop-toggle/status + UNIFIED PROFILE + wishlist + reviews + share + common/checkout + common/customer-orders/my-orders + common/products/product-detail.html
// PRODUCT-FORM: Product = WORLD MODEL se hi aayega. Seed / Achar API se nahi. Seed sirf Product Form ke Quick Add ke liye hai.
// PROFILE: Shop ka Logo / Banner / Owner Photo / Naam / Address / Phone / Timing / Gallery = COMMON PROFILE se aayega - /api/common/profile/me?role=shop_owner&shopId=XXX
// READ RULE: price500 = p.price500 || p.extraData?.price500 || p.price | image = p.thumbnail || p.image || p.extraData?.thumbnail
//            logo = shop.logo || shop.shopLogo | banner = shop.banner || shop.coverPhoto | ownerPhoto = shop.ownerPhotoUrl
// HTML: customer-view.html me isko <script src="customer-view.js"></script> se load karna hai - INLINE ME DOBARA MAT LIKHNA
// RULE V5: shopId SIRF URL se aayega. Is file me koi bhi browser storage use NAHI hoga. Cart sirf CartCore se, nahi toh RAM wali cart se.
// CODE 12 FIX: Share + Cart Bar ka listener YAHAN NAHI hai - wo customer-view.html me hai, nahi toh double khulega. goCheckout() ab pehle Cart Drawer kholega.
// FIX - SIRF 2 JAGAH: 1. Wishlist - window.Wishlist nahi hai, window.WishlistCore hai. 2. Minus - CartCore.remove galat tha, CartCore.updateQty sahi hai. Baaki sab waisa hi hai.
// FIX V6 COMMON: Shop Closed pe Order KABHI NAHI RUKEGA - Pehle Add + Checkout dono rok raha tha, jo Common ke rule ke khilaaf tha.
// FIX V6 COMMON: getBuyerId() me CartCore joda - Pehle sirf AuthCore se leta tha, Guest ka buyerId khaali jata tha.
// FIX V7 PHOTO: Purane product database me bina photo ke pade hain. normProduct me photo khaali ho toh
//   category dekh ke ACHAR_PHOTOS me se photo lagegi. Jiski apni photo hai, uski wahi rahegi. Baki kuch nahi badla.

(function(){
  // Double load guard - agar ye file 2 baar load ho gayi toh Add 2 baar na chale
  if (window.__ACHAR_CV_LOADED__) return;
  window.__ACHAR_CV_LOADED__ = true;

  var API = window.API_BASE || location.origin;
  var params = new URLSearchParams(location.search);
  // shopId SIRF URL se - kahi aur se NAHI. V4 me yahan browser storage se uthata tha, wahi dhokha tha.
  var shopId = params.get('shopId') || params.get('id') || '';
  window.SHOP_ID = shopId;
  window.shopId = shopId;
  window.SHOP_TYPE = 'achar-shop';
  var SHOP_TYPE = 'achar-shop';
  // NO SAVE - shopId ko browser storage me kabhi save NAHI karenge. Sirf RAM me rakhenge.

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
  // FIX V6: BuyerId pehle CartCore se - Guest ka guest_XXX bhi aayega, nahi toh Profile / My Orders me Guest ka data nahi aata tha
  function getBuyerId(){
    try{ if(window.CartCore && window.CartCore.getBuyerId){ var b = window.CartCore.getBuyerId(); if(b) return b; } }catch(e){}
    return getUserId();
  }

  var shopData = {};
  var allProducts = [];
  var filtered = [];
  var activeCat = 'All';
  var shopOpen = true;
  var selectedSize = {}; // productId -> '500g' ya '1kg' - Card pe jo select karega wahi Cart me jayega
  var ramCart = []; // CartCore nahi hai toh RAM wali cart - refresh pe udd jayegi, par dusri dukaan ka maal kabhi mix nahi hoga

  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function num(v){ var n = Number(v); return Number.isFinite(n) ? n : 0; }
  function toast(m){
    var t = $('toast'); if(!t) return alert(m);
    t.textContent = m; t.style.display = 'block';
    clearTimeout(t._h); t._h = setTimeout(function(){ t.style.display = 'none'; }, 2200);
  }
  function to12(t){
    if (!t) return '';
    if (t.includes('AM') || t.includes('PM')) return t;
    var hm = String(t).split(':'); var h = num(hm[0]); var m = hm[1] || '00';
    var mod = h >= 12 ? 'PM' : 'AM'; var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + m + ' ' + mod;
  }
  // PROFILE ke liye - Common Profile me field ke 3-4 naam hain, isliye 1 jagah se nikaalo
  function shopLogoUrl(s){ return (s && (s.logo || s.shopLogo || s.uploadedLogo || s.image)) || ''; }
  function shopBannerUrl(s){ return (s && (s.banner || s.coverPhoto || s.cover || s.bannerPhotoUrl)) || ''; }
  function shopOwnerPhotoUrl(s){ return (s && (s.ownerPhotoUrl || s.ownerPhoto || s.ownerAvatar)) || ''; }
  function shopAddressStr(s){
    if (!s) return '';
    if (typeof s.address === 'string') return s.address;
    if (s.address && s.address.line1) return s.address.line1 + (s.address.city ? ', ' + s.address.city : '') + (s.address.pincode ? ' - ' + s.address.pincode : '');
    return s.shopAddress || s.fullAddress || '';
  }
  function shopPhoneStr(s){ return (s && (s.phone || s.ownerPhone || s.whatsapp)) || ''; }
  function shopTimingStr(s){
    if (!s) return '🕒 09:00 AM - 09:00 PM';
    var t = s.timing || {};
    var open = t.open || t.openingTime || s.openTime || '09:00';
    var close = t.close || t.closingTime || s.closeTime || '21:00';
    return '🕒 ' + to12(open) + ' - ' + to12(close);
  }

  // ===== V7: PURANE PRODUCT KI PHOTO - 50 photo, category wise =====
  // Seed se bane naye product me photo saath aati hai.
  // Purane product database me bina photo ke pade hain, unke liye yahin se photo dikha dete hain.
  // Dashboard.js me bhi yahi list hai, isliye dono jagah ek product ki ek hi photo dikhegi.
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
  function acharPhoto(p){
    var cat = (p && (p.category || (p.extraData && p.extraData.category))) || 'Other';
    var list = ACHAR_PHOTOS[cat] || ACHAR_PHOTOS.Other;
    // Naam se number banao, taaki ek product ki photo har baar wahi rahe, badle nahi
    var naam = String((p && p.name) || '');
    var n = 0;
    for (var i = 0; i < naam.length; i++) n += naam.charCodeAt(i);
    return PHOTO_U + list[n % list.length] + PHOTO_Q;
  }

  // PRODUCT-FORM WALA NORMALISE - extraData se bhi padho, warna price500 / spiceLevel khaali dikhega
  function normProduct(p, i){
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

  // Wishlist ka asli naam - window.Wishlist nahi, window.WishlistCore hai
  function wishHas(id){
    try{
      if (window.WishlistCore && window.WishlistCore.isInWishlist) return !!window.WishlistCore.isInWishlist(id);
      if (window.WishlistCore && Array.isArray(window.WishlistCore.wishlist)) {
        return window.WishlistCore.wishlist.some(function(x){ return String(x.productId || x._id || x.id || x) === String(id); });
      }
    }catch(e){}
    return false;
  }

  // ---------- SHOP + STATUS - COMMON ----------
  async function loadShop(){
    if(!shopId){
      var g = $('productGrid');
      if(g) g.innerHTML = '<div class="empty">Shop ID nahi mili. QR se dobara kholo.</div>';
      return;
    }
    // 1. Dukaan khuli hai ya band - Common shop-toggle se
    try{
      var r = await fetch(API + '/api/common/shop-toggle/' + encodeURIComponent(shopId) + '/status');
      var d = await r.json();
      if(d && d.success){
        shopOpen = !!d.isOpen;
        var box = $('shopStatusBox');
        var txt = $('shopStatusText');
        if(box) box.className = 'status ' + (shopOpen ? 'open' : 'closed');
        // FIX V6: Band hai toh bhi Order rukega nahi - Sirf dikhane ke liye hai
        if(txt) txt.textContent = shopOpen ? 'Shop Open - Order kar sakte ho' : 'Shop Closed - Order phir bhi jayega, dukaan wale ko Pending me dikhega';
        if(d.shopName && $('shopName')) $('shopName').textContent = d.shopName;
      }
    }catch(e){}
    // 1b. Common Customer Shop Status wala helper hai toh usi se bhi sync karo
    try{ if (window.CustomerShopStatus && window.CustomerShopStatus.check) { var s2 = await window.CustomerShopStatus.check(shopId); if (typeof s2 === 'boolean') { shopOpen = s2; } } }catch(e){}
    // 2. SHOP PROFILE - COMMON PROFILE se hi aayega - Achar API se nahi
    await loadShopProfileForCustomer();
    // 3. Product - WORLD MODEL se hi aayega - Seed / Achar API se nahi
    await loadProducts();
  }

  // ============ SHOP PROFILE FOR CUSTOMER - COMMON UNIFIED PROFILE ============
  // RULE: Customer kabhi Achar API se Shop ka photo nahi lega - sirf Common Profile se lega
  //       Kyunki Dukaandaar ne Photo Common Profile pe save ki hai, Achar API pe nahi
  async function loadShopProfileForCustomer(){
    var shop = null;
    // 1. Common Profile - asli Shop - UnifiedProfile V24 ko shopId deke bulayenge
    try{
      if (window.UnifiedProfile && window.UnifiedProfile.loadMyProfile) {
        var prof = await window.UnifiedProfile.loadMyProfile({ shopId: shopId, role: 'shop_owner', userId: getBuyerId() });
        if (prof && prof.success && (prof.shop || prof.user)) shop = prof.shop || prof.user;
      }
    }catch(e){}
    // 2. Direct Common API - UnifiedProfile na chale toh - HAMESHA Server se
    if (!shop) {
      try{
        var token = getToken();
        var buyerId = getBuyerId();
        var res = await fetch(API + '/api/common/profile/me?buyerId=' + encodeURIComponent(buyerId) + '&role=shop_owner&shopId=' + encodeURIComponent(shopId), {
          headers: { 'Authorization': 'Bearer ' + token, 'x-buyer-id': buyerId }
        });
        var data = await res.json().catch(function(){ return {}; });
        if (data && data.success && (data.shop || data.user)) shop = data.shop || data.user;
      }catch(e){}
    }
    // 3. NO Local cache - API fail ho toh bhi galat / purani dukaan nahi dikhayenge. Server se nahi mili toh khaali rahegi.
    // 4. Last fallback - Purana Achar route - sirf naam ke liye, Photo ke liye nahi
    if (!shop) {
      try{
        var r2 = await fetch(API + '/api/shops/achar/' + encodeURIComponent(shopId));
        var d2 = await r2.json();
        if (d2 && d2.success) shop = d2.shop || {};
      }catch(e){}
    }
    if (!shop) return;
    shopData = shop;
    renderShopProfileForCustomer(shop);
    // NO CACHE - Customer ke liye bhi browser storage me shop cache NAHI karenge. Dobara khole toh Server se hi mangega.
  }

  function renderShopProfileForCustomer(shop){
    if (!shop) return;
    var name = shop.shopName || shop.name || 'Maa Ke Haath Ka Achar';
    var ownerName = shop.ownerName || '';
    var logo = shopLogoUrl(shop);
    var banner = shopBannerUrl(shop);
    var ownerPhoto = shopOwnerPhotoUrl(shop) || logo;
    var address = shopAddressStr(shop);
    var phone = shopPhoneStr(shop);
    var rating = shop.rating || shop.avgRating || 4.5;
    var isVerified = !!shop.isVerified;

    // Topbar - LOGO alag hai, Owner Photo nahi
    if ($('shopName')) $('shopName').textContent = ownerName ? ownerName + ' ki Dukaan' : name;
    if ($('footerShopName')) $('footerShopName').textContent = name;
    if ($('pageTitle')) $('pageTitle').textContent = name;
    if ($('topShopName')) $('topShopName').textContent = shop.announcement || shop.tagline || shop.description || 'Ghar ka bana shuddh achar';
    if ($('bannerTitle')) $('bannerTitle').textContent = shop.announcement || shop.tagline || 'Ghar Ka Bana Shuddh Achar';
    // LOGO alag, BANNER alag - dono Common Profile se aayenge
    if (logo && $('shopLogo')) $('shopLogo').src = logo;
    if (banner && $('shopBanner')) $('shopBanner').src = banner;
    if ($('shopAddress')) $('shopAddress').textContent = address || 'Fresh • Hygienic • Maa ke haath ka swad';

    // SHOP INFO CARD - Banner ke neeche - Customer ko yahin se sab pata chalega
    if ($('shopOwnerPhoto') && ownerPhoto) $('shopOwnerPhoto').src = ownerPhoto;
    if ($('shopOwnerName')) $('shopOwnerName').textContent = ownerName ? ownerName + ' ki Dukaan' : name;
    if ($('shopPhoneText')) $('shopPhoneText').textContent = phone ? '📞 ' + phone : '📞 -';
    if ($('shopFullAddress')) $('shopFullAddress').textContent = address ? '📍 ' + address : '📍 -';
    if ($('shopTimingText')) $('shopTimingText').textContent = shopTimingStr(shop);
    if ($('shopRating')) $('shopRating').textContent = '⭐ ' + rating;
    if ($('shopVerified')) $('shopVerified').style.display = isVerified ? 'inline-block' : 'none';
    if ($('footerShopAddress')) $('footerShopAddress').textContent = address || 'Ghar ka bana hua shuddh achar. Order Common Checkout se jayega, dukaan wale ko turant dikhega.';

    // GALLERY - Dukaandaar ne Gallery me jo photo daali, wahi dikhegi
    var gallery = shop.gallery || shop.shopImages || [];
    var strip = $('shopGalleryStrip');
    if (strip) {
      if (gallery && gallery.length) {
        strip.style.display = 'flex';
        strip.innerHTML = gallery.map(function(u){
          return '<img src="' + esc(u) + '" alt="Shop Photo" loading="lazy" onerror="this.style.display=\'none\'">';
        }).join('');
      } else {
        strip.style.display = 'none';
        strip.innerHTML = '';
      }
    }

    // Call / WhatsApp ke liye Phone - Common Profile se aayega
    if (phone) window.SHOP_PHONE = phone;
    window.SHOP_PROFILE = shop;
  }

  // DELETED V3: loadSeed() / normalizeSeed() DELETE kar diya
  // Seed ka kaam sirf Product Form ke Quick Add me hai. Customer ko Seed ka maal nahi dikhega.

  async function loadProducts(){
    try{
      if (window.WorldProductManager && window.WorldProductManager.getProducts) {
        var list = await window.WorldProductManager.getProducts({ shopId: shopId, shopType: SHOP_TYPE });
        allProducts = (list || []).map(normProduct);
      } else if (window.ProductManager && window.ProductManager.getProducts) {
        var list2 = await window.ProductManager.getProducts({ shopId: shopId, shopType: SHOP_TYPE });
        allProducts = (list2 || []).map(normProduct);
      } else {
        var res = await fetch(API + '/api/world-products?shopType=' + SHOP_TYPE + '&shopId=' + encodeURIComponent(shopId) + '&role=customer');
        var data = await res.json();
        allProducts = (data.data || data.products || []).map(normProduct);
      }
    }catch(e){
      console.warn('[achar-cv] world products fail', e.message);
      allProducts = [];
    }
    filtered = allProducts;
    renderCats();
    renderProducts();
  }
    // ---------- CATEGORY + SEARCH ----------
  function renderCats(){
    var cats = ['All'].concat(Array.from(new Set(allProducts.map(function(p){ return p.category || 'Other'; }))));
    var el = $('catChips'); if(!el) return;
    el.innerHTML = cats.map(function(c){
      return '<button class="chip ' + (c === activeCat ? 'active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
    el.querySelectorAll('.chip').forEach(function(ch){
      ch.addEventListener('click', function(){ activeCat = ch.dataset.cat; applyFilter(); });
    });
  }
  function applyFilter(){
    var q = ($('searchInput') && $('searchInput').value || '').toLowerCase();
    filtered = allProducts.filter(function(p){
      var okCat = activeCat === 'All' || (p.category || 'Other') === activeCat;
      var okQ = !q || (p.name || '').toLowerCase().includes(q);
      return okCat && okQ;
    });
    renderCats();
    renderProducts();
  }

  // ---------- CART - COMMON - V5 - CartCore ya RAM wali cart - browser storage NAHI ----------
  function getCart(){
    try{
      if(window.CartCore && window.CartCore.getCart) {
        var c1 = window.CartCore.getCart() || [];
        // Dusri dukaan ka hai toh usko mat lo - RAM wali cart lo
        if (c1.length && c1[0] && c1[0].shopId && String(c1[0].shopId) !== String(shopId)) { return ramCart; }
        return c1;
      }
    }catch(e){}
    return ramCart;
  }
  function saveLocalCart(c){ ramCart = c || []; }
  function cartQtyFor(id, size){
    var c = getCart();
    var f = c.find(function(x){ return String(x._id || x.id || x.productId) === String(id) && (size ? String(x.size || '500g') === String(size) : true); });
    return f ? num(f.qty || f.quantity || 0) : 0;
  }
  function priceFor(p, size){ return size === '1kg' ? num(p.price1kg || p.price500 || p.price) : num(p.price500 || p.price); }

  function renderProducts(){
    var box = $('productGrid'); if(!box) return;
    if(!filtered.length){ box.innerHTML = '<div class="empty">Abhi is dukaan me maal nahi hai<br><small style="font-size:11px">Dukaandaar ne abhi Product Form se maal add nahi kiya hai</small></div>'; return; }
    box.innerHTML = filtered.map(function(p){
      var id = p._id || p.id;
      var img = p.image || p.thumbnail || 'https://placehold.co/300/d97706/fff?text=Achar';
      var price500 = num(p.price500 || p.price || 0);
      var price1kg = num(p.price1kg || 0);
      var size = selectedSize[id] || '500g';
      var qty = cartQtyFor(id, size);
      var wishActive = wishHas(id);
      var btn = '';
      // FIX V6: Shop Closed pe bhi Add chalega - Sirf dikhane ke liye Closed hai, Order rukega nahi
      if(qty > 0){
        btn = '<div class="qtybox"><button onclick="acharMinus(\'' + id + '\',\'' + size + '\')">-</button><span>' + qty + '</span><button onclick="acharPlus(\'' + id + '\',\'' + size + '\')">+</button></div>';
      } else {
        btn = '<button class="add" onclick="acharAdd(\'' + id + '\',\'' + size + '\')">+ Add to Cart - ₹' + priceFor(p, size) + '</button>';
      }
      var sizeBtn = price1kg ? '<div style="display:flex;gap:6px;margin-top:6px"><button onclick="acharSize(\'' + id + '\',\'500g\')" style="flex:1;padding:6px;border-radius:8px;font-size:11px;font-weight:800;background:' + (size === '500g' ? '#0f172a;color:#fff' : '#f1f5f9;color:#0f172a') + '">500g ₹' + price500 + '</button><button onclick="acharSize(\'' + id + '\',\'1kg\')" style="flex:1;padding:6px;border-radius:8px;font-size:11px;font-weight:800;background:' + (size === '1kg' ? '#0f172a;color:#fff' : '#f1f5f9;color:#0f172a') + '">1Kg ₹' + price1kg + '</button></div>' : '';
      return '<div class="card"><img src="' + esc(img) + '" loading="lazy" onclick="acharDetail(\'' + id + '\')" style="cursor:pointer" onerror="this.src=\'https://placehold.co/300/d97706/fff?text=Achar\'"><div class="info"><div style="display:flex;justify-content:space-between;align-items:start"><b>' + esc(p.name) + '</b><button onclick="acharWish(\'' + id + '\')" style="background:none;font-size:16px;line-height:1">' + (wishActive ? '❤️' : '🤍') + '</button></div><small>' + esc(p.category || 'Achar') + ' • ' + esc(p.spiceLevel || '') + ' • ' + esc(p.jarType || '') + '</small><div class="price">₹' + price500 + ' <small>500g</small>' + (price1kg ? ' • ₹' + price1kg + ' <small>1Kg</small>' : '') + '</div>' + sizeBtn + btn + '</div></div>';
    }).join('');
  }

  window.acharSize = function(id, size){
    selectedSize[id] = size;
    renderProducts();
  };
  window.acharDetail = function(id){
    location.href = '../common/products/product-detail.html?shopId=' + encodeURIComponent(shopId) + '&productId=' + encodeURIComponent(id) + '&shopType=' + SHOP_TYPE + '&type=' + SHOP_TYPE;
  };
  window.acharWish = async function(id){
    try{
      // FIX: window.Wishlist nahi hai - WishlistCore hai, uska toggle(product) object leta hai
      var p = allProducts.find(function(x){ return String(x._id || x.id) === String(id); });
      if (window.WishlistCore && window.WishlistCore.toggle) {
        await window.WishlistCore.toggle(p || { productId: id, _id: id, id: id, shopId: shopId });
        toast('Wishlist update ho gayi');
        renderProducts();
        return;
      }
      if (window.Wishlist && window.Wishlist.toggle) { await window.Wishlist.toggle(id, shopId); toast('Wishlist update ho gayi'); renderProducts(); return; }
    }catch(e){}
    toast('Wishlist abhi is shop me nahi hai');
  };

  window.acharAdd = async function(id, size){
    // FIX V6: Shop Closed pe bhi Add chalega - Order kabhi nahi rukega, sirf dikhane ke liye Closed hai
    var p = allProducts.find(function(x){ return String(x._id || x.id) === String(id); });
    if(!p) return;
    var sz = size || selectedSize[id] || '500g';
    var price = priceFor(p, sz);
    var forCart = {
      _id: p._id || p.id, id: p._id || p.id, productId: p._id || p.id,
      name: p.name + (sz === '1kg' ? ' (1Kg)' : ' (500g)'),
      productName: p.name, price: price,
      image: p.image || p.thumbnail || '', thumbnail: p.thumbnail || p.image || '',
      size: sz, weight: sz === '1kg' ? '1Kg' : '500g',
      ownerId: shopId, ownerRole: 'shop_owner', supplierId: shopId, supplierRole: 'shop_owner',
      shopId: shopId, shopName: $('shopName') ? $('shopName').textContent : 'Achar Shop',
      shopType: SHOP_TYPE, category: p.category || 'Other',
      extraData: p.extraData || {}
    };
    try{
      if(window.CartCore && window.CartCore.add){
        var ok = await window.CartCore.add(forCart, 1);
        if(!ok){ toast('Cart add fail'); return; }
      } else {
        var c = getCart();
        var f = c.find(function(x){ return String(x._id || x.id || x.productId) === String(id) && String(x.size || '500g') === String(sz); });
        if (f) f.qty = num(f.qty || f.quantity || 0) + 1;
        else c.push({ ...forCart, qty: 1 });
        saveLocalCart(c);
      }
    }catch(e){ toast('Cart fail'); return; }
    updateCartBar(); renderProducts();
    toast('Cart me add ho gaya');
  };
  window.acharPlus = async function(id, size){ await window.acharAdd(id, size); };
  window.acharMinus = async function(id, size){
    var sz = size || selectedSize[id] || '500g';
    var curQty = cartQtyFor(id, sz);
    var newQty = Math.max(0, curQty - 1);
    try{
      // FIX V6: updateQty ke 2 tareeke try karo - Ek fail hua toh dusra chalega, qty atki nahi rahegi
      if(window.CartCore && window.CartCore.updateQty){
        try { await window.CartCore.updateQty(shopId, id, -1); }
        catch(e1){ try { await window.CartCore.updateQty(id, newQty); } catch(e2){ if(window.CartCore.remove) await window.CartCore.remove(shopId, id); } }
      } else if(window.CartCore && window.CartCore.remove){
        await window.CartCore.remove(shopId, id);
      } else {
        var c = getCart();
        var f = c.find(function(x){ return String(x._id || x.id || x.productId) === String(id) && String(x.size || '500g') === String(sz); });
        if(f){ f.qty = num(f.qty) - 1; if(f.qty <= 0) c = c.filter(function(x){ return x !== f; }); }
        saveLocalCart(c);
      }
    }catch(e){}
    updateCartBar(); renderProducts();
  };

  function updateCartBar(){
    var cart = getCart();
    var count = cart.reduce(function(s,c){ return s + num(c.qty || c.quantity || 1); }, 0);
    var total = cart.reduce(function(s,c){ return s + (num(c.price) * num(c.qty || c.quantity || 1)); }, 0);
    var bar = $('cartBar');
    if(!count){ if(bar) bar.style.display = 'none'; return; }
    if(bar) bar.style.display = 'flex';
    if($('cartBarText')) $('cartBarText').textContent = count + ' item • ' + (shopData.shopName || 'Achar Shop');
    if($('cartBarTotal')) $('cartBarTotal').textContent = '₹' + total + ' • Common Checkout';
    try{ if(window.CartCount && window.CartCount.update) window.CartCount.update(); }catch(e){}
  }

  // ---------- BUTTONS ----------
  function bindButtons(){
    var si = $('searchInput'); if(si) si.addEventListener('input', applyFilter);
    // CODE 12: cartBar / shareBtn / shareTopBtn ka listener YAHAN NAHI lagayenge - wo customer-view.html me hai.
    // Yahan lagaya toh Share 2 baar khulega, Cart 2 baar khulega. Sirf Orders / Call / WhatsApp yahan hai.
    var ob = $('ordersBtn'); if(ob) ob.addEventListener('click', function(){
      location.href = '../common/customer-orders/my-orders.html?shopId=' + encodeURIComponent(shopId) + '&buyerId=' + encodeURIComponent(getBuyerId());
    });
    var call = $('callBtn'); if(call) call.addEventListener('click', function(){
      if(!window.SHOP_PHONE) return toast('Shop ka number abhi set nahi hai');
      location.href = 'tel:+91' + window.SHOP_PHONE;
    });
    var wa = $('waBtn'); if(wa) wa.addEventListener('click', function(){
      if(!window.SHOP_PHONE) return toast('Shop ka WhatsApp number abhi set nahi hai');
      try{ if (window.WhatsAppShare && window.WhatsAppShare.share) return window.WhatsAppShare.share('https://wa.me/91' + window.SHOP_PHONE, 'Namaste! Achar order karna hai.'); }catch(e){}
      window.open('https://wa.me/91' + window.SHOP_PHONE + '?text=' + encodeURIComponent('Namaste! Achar order karna hai.'), '_blank');
    });
  }
  function goCheckout(){
    var cart = getCart();
    if(!cart.length){ toast('Cart khali hai'); return; }
    // FIX V6: Shop Closed pe bhi Checkout chalega - Order kabhi nahi rukega, sirf dikhane ke liye Closed hai
    // CODE 12: Pehle naya Cart Drawer kholo - Drawer me se Checkout dabane pe Checkout khulega
    if (window.openCartDrawer) { window.openCartDrawer(); return; }
    location.href = '../common/checkout/checkout.html?shopId=' + encodeURIComponent(shopId) + '&supplierId=' + encodeURIComponent(shopId) + '&supplierRole=shop_owner&shopType=' + SHOP_TYPE;
  }
  window.goCheckout = goCheckout;
  // CODE 12: shareFn YAHAN NAHI hai - Share ka 1 hi maalik hai = customer-view.html wala doShare() -> openQrShare()

  document.addEventListener('cart:updated', updateCartBar);
  document.addEventListener('wishlist:updated', renderProducts);
  try{ if(window.CartCore && window.CartCore.ready) window.CartCore.ready.then(updateCartBar).catch(updateCartBar); }catch(e){}
  setTimeout(updateCartBar, 1200);
  setInterval(updateCartBar, 5000);

  // ---------- START ----------
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ bindButtons(); loadShop(); });
  else { bindButtons(); loadShop(); }

  console.log('✅ Achar Customer-View JS loaded - PRODUCT-FORM (World Model) + COMMON PROFILE (UnifiedProfile) + Common Cart - shopId:', shopId);
})();
