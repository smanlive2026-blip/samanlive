// LOCATION: public/myhome/assets/myhome.js - MY HOME COMMON - V4 PROFILE HI MAIN
// V4: Profile wali pehchan hi asal hai.
//     - Admin wala token sirf admin page par jayega, baaki jagah profile wala.
//     - Link me aaya number nahi maanega.
//     - Page khulte hi server se poochega tu kaun hai, wahi number rakhega.
window.MH = (function(){
  function clean(p){
    p = String(p || '').replace(/\D/g,'');
    return p.length > 10 ? p.slice(-10) : p;
  }
  function cookie(name){
    try{
      var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    }catch(e){ return ''; }
  }
  function user(){
    try{
      var raw = localStorage.getItem('user') || localStorage.getItem('samanliveUser') || '{}';
      var u = JSON.parse(raw);
      if(u && u.user) u = u.user;
      return u || {};
    }catch(e){ return {}; }
  }
  function phone(){
    var p = clean(localStorage.getItem('USER_PHONE'));
    if(p.length === 10) return p;
    var u = user();
    p = clean(u.phone || u.mobile);
    if(p.length === 10) return p;
    p = clean(window.USER_PHONE);
    if(p.length === 10) return p;
    if(window.currentUser) return clean(window.currentUser.phone);
    return '';
  }
  function name(){
    return localStorage.getItem('USER_NAME') || user().name || window.USER_NAME || '';
  }
  function isAdminPage(){
    return location.pathname.indexOf('admin') !== -1;
  }
  // Profile wala token pehle. Admin wala sirf admin page par.
  function token(){
    try{
      if(isAdminPage()){
        return localStorage.getItem('adminToken') || cookie('SL_TOKEN') ||
          localStorage.getItem('token') || '';
      }
      return cookie('SL_TOKEN') || window.USER_TOKEN ||
        localStorage.getItem('userToken') || localStorage.getItem('token') || '';
    }catch(e){ return cookie('SL_TOKEN') || ''; }
  }
  function money(n){ return '₹' + Number(n||0).toLocaleString('en-IN'); }
  function fmtDate(d){
    if(!d) return '';
    return new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  }
  function nights(a,b){
    var ms = new Date(b) - new Date(a);
    return Math.max(0, Math.round(ms/86400000));
  }
  function typeLabel(t){
    return {room:'🛏️ Ghar ka Room',flat:'🏢 Poora Flat',pg:'👥 PG / Hostel',hotel:'🏨 Hotel'}[t] || '🏠 My Home';
  }
  function esc(s){
    return String(s||'').replace(/[&<>"']/g,function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  async function api(url, opts){
    opts = opts || {};
    var headers = Object.assign({ 'Content-Type':'application/json' }, opts.headers || {});
    if(token()) headers['Authorization'] = 'Bearer ' + token();
    var res = await fetch(url, Object.assign({}, opts, { headers:headers }));
    var data = await res.json().catch(function(){ return {}; });
    if(!res.ok || data.success === false) throw new Error(data.error || data.message || 'Kuch gadbad ho gayi');
    return data;
  }
  // Profile se pehchan pakki karo, phir page chalao. Ek baar hi poochega.
  function needLogin(backTo){
    var t = token();
    if(!t){
      alert('Pehle login karo, phir aage badho');
      location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
      return false;
    }
    if(sessionStorage.getItem('mh_who') === t.slice(-16) && phone().length === 10) return true;

    fetch('/api/auth/me', { headers:{ 'Authorization':'Bearer ' + t } })
      .then(function(r){ return r.json(); })
      .then(function(data){
        var u = (data && data.user) || {};
        var p = clean(u.phone);
        if(p.length === 10){
          localStorage.setItem('USER_PHONE', p);
          if(u.name) localStorage.setItem('USER_NAME', u.name);
          sessionStorage.setItem('mh_who', t.slice(-16));
          location.reload();
        } else {
          alert('Pehle login karo, phir aage badho');
          location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
        }
      })
      .catch(function(){
        if(phone().length === 10){
          sessionStorage.setItem('mh_who', t.slice(-16));
          location.reload();
        } else {
          alert('Pehle login karo, phir aage badho');
          location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
        }
      });
    return false;
  }
  return {user:user,phone:phone,name:name,token:token,money:money,fmtDate:fmtDate,nights:nights,typeLabel:typeLabel,esc:esc,api:api,needLogin:needLogin};
})();