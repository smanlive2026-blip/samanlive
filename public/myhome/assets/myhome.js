// LOCATION: public/myhome/assets/myhome.js - MY HOME COMMON - V1
// RULE: Phone hi pehchan hai, aakhri 10 digit. Login wala user yahin se milega.
window.MH = (function(){
  function user(){
    try{
      var raw = localStorage.getItem('user') || localStorage.getItem('samanliveUser') || '{}';
      var u = JSON.parse(raw);
      if(u && u.user) u = u.user;
      return u || {};
    }catch(e){ return {}; }
  }
  function phone(){
    var u = user();
    var p = String(u.phone || u.mobile || '').replace(/\D/g,'');
    return p.length > 10 ? p.slice(-10) : p;
  }
  function name(){ return user().name || ''; }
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
  function needLogin(backTo){
    if(phone()) return true;
    alert('Pehle login karo, phir aage badho');
    location.href = '/index.html?redirect=' + encodeURIComponent(backTo || location.pathname);
    return false;
  }
  return {user:user,phone:phone,name:name,money:money,fmtDate:fmtDate,nights:nights,typeLabel:typeLabel,esc:esc,api:api,needLogin:needLogin};
})();