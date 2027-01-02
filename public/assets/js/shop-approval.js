// LOCATION: public/assets/js/shop-approval.js - V1 - MANAGER APPROVAL - FULL CODE
// Area manager ko apne area ki pending dukaan dikhegi, approve ya reject karega
(function(){
  function token(){
    return new URLSearchParams(location.search).get('token')
      || localStorage.getItem('managerToken') || '';
  }
  function esc(x){ return String(x||'').replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  async function api(url, opt){
    opt = opt || {};
    opt.headers = Object.assign({'Content-Type':'application/json',
      'Authorization':'Bearer ' + token()}, opt.headers || {});
    var res = await fetch(url, opt);
    var d = await res.json().catch(function(){ return {}; });
    if(!res.ok || d.success === false) throw new Error(d.error || 'Kuch gadbad ho gayi');
    return d;
  }

  var dabba = document.createElement('div');
  dabba.id = 'pendingShopBox';
  dabba.style.cssText = 'background:#fffbeb;border:2px solid #f59e0b;border-radius:16px;' +
    'padding:18px;margin:16px;font-family:Inter,system-ui,sans-serif';
  dabba.innerHTML = '<h2 style="font-size:17px;margin:0">⏳ Approval Ke Liye Dukaan</h2>' +
    '<div id="pendingShopList" style="margin-top:12px">Dhundh raha hu...</div>';

  function lagao(){
    var jagah = document.querySelector('main,.main-content,.content,.container,.dashboard');
    if(jagah) jagah.insertBefore(dabba, jagah.firstChild);
    else document.body.insertBefore(dabba, document.body.firstChild);
  }

  async function listLaao(){
    var box = document.getElementById('pendingShopList');
    if(!box) return;
    try{
      var d = await api('/api/shop-apply/pending/list');
      if(!d.data.length){
        dabba.style.display = 'none';
        return;
      }
      dabba.style.display = 'block';
      box.innerHTML = d.data.map(function(s){
        var pata = [s.address && s.address.line1, s.area,
          s.address && s.address.city].filter(Boolean).join(', ');
        return '<div style="background:#fff;border:1px solid #fde68a;border-radius:12px;' +
          'padding:14px;margin-bottom:10px;display:flex;gap:12px;flex-wrap:wrap;align-items:center">' +
          '<div style="flex:1;min-width:200px">' +
            '<b style="font-size:15px">' + esc(s.shopName) + '</b>' +
            '<div style="font-size:12px;color:#64748b;margin-top:3px">' +
              esc(s.shopType) + ' · ' + esc(s.ownerName) + ' · ' + esc(s.phone) + '</div>' +
            (pata ? '<div style="font-size:12px;color:#64748b">📍 ' + esc(pata) + '</div>' : '') +
          '</div>' +
          '<div style="display:flex;gap:8px">' +
            (s.phone ? '<a href="tel:' + esc(s.phone) + '" style="padding:10px 14px;' +
              'border:1px solid #e2e8f0;border-radius:9px;text-decoration:none">📞</a>' : '') +
            '<button onclick="shopApprove(\'' + s._id + '\')" style="border:none;background:#16a34a;' +
              'color:#fff;padding:10px 16px;border-radius:9px;font-weight:700;cursor:pointer">✅ Approve</button>' +
            '<button onclick="shopReject(\'' + s._id + '\')" style="border:none;background:#fff;' +
              'color:#b91c1c;border:1px solid #fecaca;padding:10px 16px;border-radius:9px;' +
              'font-weight:700;cursor:pointer">Reject</button>' +
          '</div></div>';
      }).join('');
    }catch(e){
      dabba.style.display = 'none';
      console.log('Pending shop nahi aayi:', e.message);
    }
  }

  window.shopApprove = async function(id){
    if(!confirm('Is dukaan ko live kar du?')) return;
    try{
      await api('/api/shop-apply/' + id + '/approve', { method:'PATCH' });
      alert('Dukaan live ho gayi ✅');
      listLaao();
      if(window.loadDashboard) loadDashboard();
    }catch(e){ alert(e.message); }
  };
  window.shopReject = async function(id){
    var wajah = prompt('Reject ki wajah likho, malik ko yahi dikhegi');
    if(!wajah) return;
    try{
      await api('/api/shop-apply/' + id + '/reject',
        { method:'PATCH', body:JSON.stringify({ reason:wajah }) });
      alert('Reject ho gayi');
      listLaao();
    }catch(e){ alert(e.message); }
  };

  if(document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', function(){ lagao(); listLaao(); });
  else { lagao(); listLaao(); }
  setInterval(listLaao, 60000);
})();