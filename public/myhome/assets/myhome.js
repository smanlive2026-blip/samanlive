// LOCATION: public/myhome/assets/myhome.js - MY HOME COMMON - V2
// FIX V2: Phone mil nahi raha tha, dashboard bolta tha pehle login karo
//         App login cookie me rakhti hai (SL_TOKEN), phone USER_PHONE me
//         Ab phone har jagah se dhoondhega, na mile toh server se poochega
// RULE: Phone hi pehchan hai, aakhri 10 digit.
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
    // 1. Link me phone aaya ho toh wahi
    try{
      var q = clean(new URLSearchParams(location.search).get('phone'));
      if(q.length === 10) return q;
    }catch(e){}
    // 2. App phone yahan rakhti hai
    var p = clean(localStorage.getItem('USER_PHONE'));
    if(p.length === 10) return p;
    // 3. Purani jagah
    var u = user();
    p = clean(u.phone || u.mobile);
    if(p.length === 10) return p;
    // 4. Page par pehle se rakha ho
    p = clean(window.USER_PHONE);
    if(p.length === 10) return p;
    if(window.currentUser) return clean(window.currentUser.phone);
    return '';
  }
  function name(){
    return localStorage.getItem('USER_NAME') || user().name || window.USER_NAME || '';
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
    var res = await fetch(url, Object.assign({headers:{'Content-Type':'application/json'}}, opts||{}));
    var data = await res.json().catch(function(){ return {}; });
    if(!res.ok || data.success === false) throw new Error(data.error || data.message || 'Kuch gadbad ho gayi');
    return data;
  }
  // FIX V2: Phone na mile par token ho, toh server se phone laa ke page dobara khol do
  //         Ek hi baar karega, warna page ghumta rahega
  function needLogin(backTo){
    if(phone().length === 10) return true;
    var token = cookie('SL_TOKEN') || window.USER_TOKEN || '';
    if(token && !sessionStorage.getItem('mh_phone_try')){
      sessionStorage.setItem('mh_phone_try','1');
      fetch('/api/auth/me', { headers:{ 'Authorization':'Bearer ' + token } })
        .then(function(r){ return r.json(); })
        .then(function(data){
          var u = (data && data.user) || {};
          var p = clean(u.phone);
          if(p.length === 10){
            localStorage.setItem('USER_PHONE', p);
            if(u.name) localStorage.setItem('USER_NAME', u.name);
            location.reload();
          } else {
            alert('Pehle login karo, phir aage badho');
            location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
          }
        })
        .catch(function(){
          alert('Pehle login karo, phir aage badho');
          location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
        });
      return false;
    }
    alert('Pehle login karo, phir aage badho');
    location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
    return false;
  }
  return {user:user,phone:phone,name:name,money:money,fmtDate:fmtDate,nights:nights,typeLabel:typeLabel,esc:esc,api:api,needLogin:needLogin};
})();