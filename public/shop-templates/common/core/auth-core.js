// LOCATION: public/shop-templates/common/core/auth-core.js - FULL - SINGLE AUTHCORE - V1 FINAL
// RULE: Poore project me AuthCore sirf YAHIN hoga. common/auth/auth-core.js DELETE kar dena.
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
  // Pehle core wala sirf window dekhta tha, isliye cookie wala token dikhta hi nahi tha. Ab dono dekhega.
  var _token = window.USER_TOKEN || getCookie('SL_TOKEN') || '';
  var _userId = window.USER_ID || getCookie('SL_UID') || '';
  var _role = window.USER_ROLE || getCookie('SL_ROLE') || 'customer';
  var _user = window.currentUser || null;

  // Jo mila hai usko wapas window + cookie dono me sync kar do, taaki aage se koi confuse na ho
  if (_token) window.USER_TOKEN = _token;
  if (_userId) window.USER_ID = _userId;
  if (_role) window.USER_ROLE = _role;
  if (_user) window.currentUser = _user;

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

  // ---------- AUTH CHECK / LOGIN / LOGOUT ----------
  function checkAuth() {
    return !!getToken();
  }
  function isLoggedIn() {
    return !!getToken();
  }
  async function login(payload) {
    // payload = { token, user } ya { token, userId, role }
    // Server se login ka jawab jaisa bhi aaye, yahan se ek hi jagah save hoga
    try {
      if (!payload) return { success: false, message: 'Login data missing' };
      if (payload.token) setToken(payload.token);
      if (payload.user) setUser(payload.user);
      if (payload.userId) setUserId(payload.userId);
      if (payload.role) setRole(payload.role);
      return { success: true, user: getUser(), token: getToken() };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }
  function logout() {
    clearToken();
    _userId = '';
    _user = null;
    _role = 'customer';
    window.USER_ID = '';
    window.USER_NAME = '';
    window.USER_PHONE = '';
    window.USER_PIC = '';
    window.USER_ROLE = 'customer';
    window.currentUser = null;
    eraseCookie('SL_UID');
    eraseCookie('SL_ROLE');
    eraseCookie('SL_TOKEN');
    // Guest id dobara bana do, taaki logout ke baad cart guest pe chale, crash na ho
    window.__GUEST_ID = 'guest_' + Date.now();
    // Agar login page pe bhejna ho toh page khud karega, yahan redirect nahi karenge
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
  // Purane naam - kahin se bhi call ho toh bhi chale
  window.AuthCore.getBuyerId = getUserId;

  console.log('✅ AuthCore loaded - SINGLE - Cookie + Window sync - userId:', getUserId() || 'guest');
})();