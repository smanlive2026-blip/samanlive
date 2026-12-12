// LOCATION: public/shop-templates/common/core/auth-core.js - FULL - SINGLE AUTH - V2 FINAL
// RULE: Poore project me AuthCore sirf YAHIN hoga. common/auth/auth-core.js DELETE kar dena.
// RULE: 1 Login - Main App me. 1 Token - AuthCore me. Baaki sab - Profile se.
// RULE: Product Manager / Area Manager ka alag token kabhi nahi banega.
// Pehle 2 AuthCore the - core wala cookie nahi padhta tha, auth wala cookie padhta tha.
// Isliye refresh pe token udd jata tha, UserCore ko userId milta tha, AuthCore ko token nahi.
// Ab ek hi hai - Cookie + window.USER_TOKEN + window.currentUser - teeno se padhega, teeno me likhega.
// Koi bhi page isko 2 baar load kare toh dobara define nahi hoga - upar guard hai.

(function () {
  // Double load guard - agar ye file 2 baar load ho gayi toh purana AuthCore udd na jaye
  if (window.__SAMAN_AUTHCORE_LOADED__) return;
  window.__SAMAN_AUTHCORE_LOADED__ = true;

  window.AuthCore = window.AuthCore || {};

  // ---------- COOKIE HELPERS ----------
  function getCookie(name) {
    try {
      var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  }
  function setCookie(name, value, days) {
    try {
      var d = new Date();
      d.setTime(d.getTime() + (days || 7) * 24 * 60 * 60 * 1000);
      document.cookie = name + '=' + encodeURIComponent(value || '') + '; expires=' + d.toUTCString() + '; path=/';
    } catch (e) {}
  }
  function eraseCookie(name) {
    try { document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'; } catch (e) {}
  }

  // ---------- STATE - Pehle jo bhi kahin pada hai, wahi sach hai ----------
  // Order: window pehle se hai toh wahi -> nahi toh cookie -> nahi toh khaali
  var _token = window.USER_TOKEN || getCookie('SL_TOKEN') || '';
  var _userId = window.USER_ID || getCookie('SL_UID') || '';
  var _role = window.USER_ROLE || getCookie('SL_ROLE') || 'customer';
  var _user = window.currentUser || null;

  // Jo mila hai usko wapas window + cookie dono me sync kar do, taaki aage se koi confuse na ho
  if (_token) window.USER_TOKEN = _token;
  if (_userId) window.USER_ID = _userId;
  if (_role) window.USER_ROLE = _role;
  if (_user) window.currentUser = _user;

  // ---------- BUSINESS - Profile ka Hub - 1 Login ke baad sab yahin milega ----------
  // business = { shops:[], manager:null, productManager:null, delivery:null, executive:null, requests:[], roles:[] }
  // Yehi se Profile page card banayega - Join wala hamesha dikhega, Mera Business wala sirf Approve wale ko dikhega
  var _business = window.__SAMAN_BUSINESS__ || null;
  function getBusiness() { return _business || window.__SAMAN_BUSINESS__ || null; }
  function setBusiness(b) {
    if (!b) return;
    _business = b;
    window.__SAMAN_BUSINESS__ = b;
    // Shop wali list alag se bhi rakh do, taaki Dashboard seedha padh sake
    if (b.shops) window.MY_SHOPS = b.shops;
    if (b.manager) window.MY_MANAGER = b.manager;
    if (b.productManager) window.MY_PM = b.productManager;
    if (b.delivery) window.MY_DELIVERY = b.delivery;
    if (b.executive) window.MY_EXECUTIVE = b.executive;
    if (b.requests) window.MY_REQUESTS = b.requests;
    if (b.roles) window.MY_ROLES = b.roles;
  }
  function getMyShops() {
    var b = getBusiness();
    if (b && b.shops) return b.shops;
    return window.MY_SHOPS || [];
  }
  function getMyManager() {
    var b = getBusiness();
    if (b && b.manager) return b.manager;
    return window.MY_MANAGER || null;
  }
  function getMyProductManager() {
    var b = getBusiness();
    if (b && b.productManager) return b.productManager;
    return window.MY_PM || null;
  }

  // ---------- TOKEN ----------
  function getToken() {
    // 1. window pe naya token aa gaya ho toh wahi le lo - login ke turant baad yahi hota hai
    if (window.USER_TOKEN) { _token = window.USER_TOKEN; return _token; }
    // 2. Cookie me hai toh wahi - refresh ke baad yahi bachega
    if (!_token) {
      var c = getCookie('SL_TOKEN');
      if (c) { _token = c; window.USER_TOKEN = c; }
    }
    return _token || '';
  }
  function setToken(token) {
    if (!token) return;
    _token = token;
    window.USER_TOKEN = token;
    setCookie('SL_TOKEN', token, 7);
  }
  function clearToken() {
    _token = '';
    window.USER_TOKEN = '';
    eraseCookie('SL_TOKEN');
  }

  // ---------- USER ID ----------
  function getUserId() {
    if (window.USER_ID) { _userId = window.USER_ID; return _userId; }
    if (window.currentUser && window.currentUser._id) { _userId = window.currentUser._id; return _userId; }
    if (!_userId) {
      var c = getCookie('SL_UID');
      if (c) { _userId = c; window.USER_ID = c; }
    }
    return _userId || '';
  }
  function setUserId(id) {
    if (!id) return;
    _userId = id;
    window.USER_ID = id;
    setCookie('SL_UID', id, 7);
  }

  // ---------- ROLE ----------
  function getRole() {
    if (window.USER_ROLE) { _role = window.USER_ROLE; return _role; }
    if (!_role || _role === 'customer') {
      var c = getCookie('SL_ROLE');
      if (c) { _role = c; window.USER_ROLE = c; }
    }
    return _role || 'customer';
  }
  function setRole(role) {
    _role = role || 'customer';
    window.USER_ROLE = _role;
    setCookie('SL_ROLE', _role, 7);
  }

  // ---------- USER OBJECT ----------
  function getUser() {
    if (window.currentUser) { _user = window.currentUser; return _user; }
    return _user;
  }
  function setUser(user) {
    if (!user) return;
    _user = user;
    window.currentUser = user;
    if (user._id) setUserId(user._id);
    if (user.role) setRole(user.role);
    if (user.name) window.USER_NAME = user.name;
    if (user.phone) window.USER_PHONE = user.phone;
    if (user.profilePic || user.avatar || user.photo) {
      window.USER_PIC = user.profilePic || user.avatar || user.photo;
    }
    // Guest se real user bana toh guest id badal do
    try {
      if (window.__GUEST_ID && String(window.__GUEST_ID).indexOf('guest_') === 0) {
        window.__GUEST_ID = 'user_' + user._id;
      }
      if (user._id) window.__GUEST_ID = 'user_' + user._id;
    } catch (e) {}
  }

  // ---------- GUEST ID ----------
  function getGuestId() {
    // Login hai toh user_ wala id, nahi toh guest_ wala - CartCore / Wishlist isi ko buyerId banate hain
    var uid = getUserId();
    if (uid) return 'user_' + uid;
    if (!window.__GUEST_ID) window.__GUEST_ID = 'guest_' + Date.now();
    return window.__GUEST_ID;
  }

  // ---------- HEADERS - Sab Dashboard ke liye 1 hi header - alag token kabhi nahi ----------
  function getHeaders() {
    var t = getToken();
    var h = { 'Content-Type': 'application/json', 'x-buyer-id': getUserId(), 'x-role': getRole() };
    if (t) h['Authorization'] = 'Bearer ' + t;
    return h;
  }

  // ---------- AUTH CHECK / LOGIN / LOGOUT ----------
  function checkAuth() {
    return !!getToken();
  }
  function isLoggedIn() {
    return !!getToken();
  }
  async function login(payload) {
    // payload = { token, user, business, roles } ya { token, userId, role }
    // Server se login ka jawab jaisa bhi aaye, yahan se ek hi jagah save hoga
    try {
      if (!payload) return { success: false, message: 'Login data missing' };
      if (payload.token) setToken(payload.token);
      if (payload.user) setUser(payload.user);
      if (payload.userId) setUserId(payload.userId);
      if (payload.role) setRole(payload.role);
      // Business bhi yahin save hoga - taaki Profile ko dobara API na marna pade
      if (payload.business) setBusiness(payload.business);
      return { success: true, user: getUser(), token: getToken(), business: getBusiness() };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }
  // Login ke baad / Refresh pe Business wapas lao - /api/auth/me se
  async function refreshBusiness() {
    try {
      var t = getToken();
      if (!t) return null;
      var res = await fetch('/api/auth/me', { headers: { 'Authorization': 'Bearer ' + t } });
      var data = await res.json().catch(function () { return {}; });
      if (data && data.user) setUser(data.user);
      if (data && data.business) setBusiness(data.business);
      if (data && data.roles) window.MY_ROLES = data.roles;
      return getBusiness();
    } catch (e) {
      return getBusiness();
    }
  }
  // Login nahi hai toh Main App pe bhejo, alag login page pe nahi
  function requireLogin() {
    if (getToken()) return true;
    location.href = '/?login=1&redirect=' + encodeURIComponent(location.pathname + location.search);
    return false;
  }
  function logout() {
    clearToken();
    _userId = '';
    _user = null;
    _role = 'customer';
    _business = null;
    window.USER_ID = '';
    window.USER_NAME = '';
    window.USER_PHONE = '';
    window.USER_PIC = '';
    window.USER_ROLE = 'customer';
    window.currentUser = null;
    window.__SAMAN_BUSINESS__ = null;
    window.MY_SHOPS = [];
    window.MY_MANAGER = null;
    window.MY_PM = null;
    window.MY_DELIVERY = null;
    window.MY_EXECUTIVE = null;
    window.MY_REQUESTS = [];
    window.MY_ROLES = ['customer'];
    eraseCookie('SL_UID');
    eraseCookie('SL_ROLE');
    eraseCookie('SL_TOKEN');
    // Guest id dobara bana do, taaki logout ke baad cart guest pe chale, crash na ho
    window.__GUEST_ID = 'guest_' + Date.now();
    // Agar login page pe bhejna ho toh page khud karega, yahan redirect nahi karenge
    // PURANE ALAG TOKEN BHI SAAF KAR DO - taaki purana lafda wapas na aaye
    try {
      localStorage.removeItem('productManagerToken');
      localStorage.removeItem('productManagerId');
      localStorage.removeItem('pmId');
      localStorage.removeItem('managerId');
      localStorage.removeItem('managerPhone');
      localStorage.removeItem('managerPhoto');
      localStorage.removeItem('managerPic');
    } catch (e) {}
    return { success: true };
  }

  // ---------- PUBLIC API - Bahar se yahi dikhega ----------
  window.AuthCore.getToken = getToken;
  window.AuthCore.setToken = setToken;
  window.AuthCore.clearToken = clearToken;
  window.AuthCore.getUserId = getUserId;
  window.AuthCore.setUserId = setUserId;
  window.AuthCore.getRole = getRole;
  window.AuthCore.setRole = setRole;
  window.AuthCore.getUser = getUser;
  window.AuthCore.setUser = setUser;
  window.AuthCore.checkAuth = checkAuth;
  window.AuthCore.isLoggedIn = isLoggedIn;
  window.AuthCore.login = login;
  window.AuthCore.logout = logout;
  window.AuthCore.getGuestId = getGuestId;
  window.AuthCore.getBusiness = getBusiness;
  window.AuthCore.setBusiness = setBusiness;
  window.AuthCore.getMyShops = getMyShops;
  window.AuthCore.getMyManager = getMyManager;
  window.AuthCore.getMyProductManager = getMyProductManager;
  window.AuthCore.getHeaders = getHeaders;
  window.AuthCore.requireLogin = requireLogin;
  window.AuthCore.refreshBusiness = refreshBusiness;
  // Purane naam - kahin se bhi call ho toh bhi chale
  window.AuthCore.getBuyerId = getUserId;

  console.log('AuthCore loaded - SINGLE - V2 - Cookie + Window sync - userId:', getUserId() || 'guest');
})();