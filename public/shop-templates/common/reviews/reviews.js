// LOCATION: public/shop-templates/common/reviews/reviews.js - FULL - V2 COMMON FIXED
// RULE: Review sirf Server se. localStorage me Review kabhi save nahi hoga, kabhi padha nahi jayega.
// RULE: BuyerId sirf CartCore se. Apna alag guest / userId kabhi nahi banayega.
// RULE: API wahi hai jo Server pe hai - GET /:shopId, POST /:shopId/write, POST /:reviewId/reply, POST /:reviewId/helpful

(function () {
  if (window.__SAMAN_REVIEWS_V2__) return;
  window.__SAMAN_REVIEWS_V2__ = true;

  function getShopId() {
    try { return new URLSearchParams(location.search).get('shopId') || window.SHOP_ID || ''; } catch (e) { return ''; }
  }
  function getProductId() {
    try { return new URLSearchParams(location.search).get('productId') || window.PRODUCT_ID || ''; } catch (e) { return ''; }
  }
  function getBuyerId() {
    try { if (window.CartCore && window.CartCore.getBuyerId) { var b = window.CartCore.getBuyerId(); if (b) return b; } } catch (e) {}
    try { if (window.UserCore && window.UserCore.getBuyerId) { var u = window.UserCore.getBuyerId(); if (u) return u; } } catch (e) {}
    try { if (window.AuthCore && window.AuthCore.getUserId) { var a = window.AuthCore.getUserId(); if (a) return a; } } catch (e) {}
    if (window.USER_ID) return window.USER_ID;
    if (window.__SAMAN_GUEST_ID) return window.__SAMAN_GUEST_ID;
    return '';
  }
  function getUserName() {
    try { if (window.UserCore && window.UserCore.getUser) { /* naam baad me fill hoga, abhi RAM se */ } } catch (e) {}
    if (window.USER_NAME) return window.USER_NAME;
    if (window.currentUser && window.currentUser.name) return window.currentUser.name;
    return 'Customer';
  }

  var ReviewsCore = {
    shopId: getShopId(),
    productId: getProductId(),
    reviews: [], // RAM me hi rahega - localStorage me kabhi nahi jayega

    // 1. LIST - Server se hi, localStorage se kabhi nahi
    load: async function (shopId, productId) {
      var sid = shopId || getShopId();
      var pid = productId || getProductId();
      this.shopId = sid;
      this.productId = pid;
      try {
        var url = '/api/common/reviews/' + encodeURIComponent(sid) + '?productId=' + encodeURIComponent(pid);
        var data = null;
        if (window.ApiCore && window.ApiCore.get) data = await window.ApiCore.get(url);
        else { var res = await fetch(url); data = await res.json().catch(function () { return {}; }); }
        var list = [];
        if (Array.isArray(data)) list = data;
        else if (Array.isArray(data.reviews)) list = data.reviews;
        else if (Array.isArray(data.data)) list = data.data;
        this.reviews = list;
        return list;
      } catch (e) {
        console.log('[Reviews] load fail', e.message);
        this.reviews = [];
        return [];
      }
    },

    // 2. WRITE - BuyerId CartCore se, naam window se
    write: async function (reviewData) {
      reviewData = reviewData || {};
      var body = {
        shopId: this.shopId || getShopId(),
        productId: this.productId || getProductId(),
        userId: getBuyerId(),
        buyerId: getBuyerId(),
        userName: reviewData.userName || getUserName(),
        rating: Number(reviewData.rating || reviewData.stars || 5),
        text: reviewData.text || reviewData.comment || reviewData.review || '',
        comment: reviewData.text || reviewData.comment || reviewData.review || ''
      };
      if (!body.text) return { success: false, message: 'Review likho' };
      if (!body.userId) return { success: false, message: 'Login karo ya Cart kholo' };
      try {
        var result = null;
        if (window.ApiCore && window.ApiCore.post) result = await window.ApiCore.post('/api/common/reviews/' + encodeURIComponent(body.shopId) + '/write', body);
        else { var res = await fetch('/api/common/reviews/' + encodeURIComponent(body.shopId) + '/write', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-buyer-id': body.userId }, body: JSON.stringify(body) }); result = await res.json().catch(function () { return {}; }); }
        // FIX: Server se wapas load karo, localStorage me save MAT karo
        if (result && result.success) await this.load(body.shopId, body.productId);
        return result || { success: false };
      } catch (e) { return { success: false, message: e.message }; }
    },

    // 3. REPLY - Shop Owner ka jawab
    reply: async function (reviewId, text) {
      if (!reviewId || !text) return { success: false };
      try {
        if (window.ApiCore && window.ApiCore.post) return await window.ApiCore.post('/api/common/reviews/' + encodeURIComponent(reviewId) + '/reply', { shopId: this.shopId || getShopId(), text: text });
        var res = await fetch('/api/common/reviews/' + encodeURIComponent(reviewId) + '/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shopId: this.shopId || getShopId(), text: text }) });
        return await res.json().catch(function () { return {}; });
      } catch (e) { return { success: false, message: e.message }; }
    },

    // 4. HELPFUL - Kisi ko review pasand aaya
    helpful: async function (reviewId, isHelpful) {
      try {
        if (window.ApiCore && window.ApiCore.post) return await window.ApiCore.post('/api/common/reviews/' + encodeURIComponent(reviewId) + '/helpful', { helpful: !!isHelpful });
        var res = await fetch('/api/common/reviews/' + encodeURIComponent(reviewId) + '/helpful', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ helpful: !!isHelpful }) });
        return await res.json().catch(function () { return {}; });
      } catch (e) { return { success: false, message: e.message }; }
    }
  };

  window.ReviewsCore = ReviewsCore;
  window.Reviews = ReviewsCore;

  console.log('✅ ReviewsCore V2 loaded - Server only, NO localStorage');
})();