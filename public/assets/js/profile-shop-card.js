// LOCATION: public/assets/js/profile-shop-card.js - V1 - PROFILE ME MERI DUKAAN CARD - FULL CODE
// Dukaan hai to naam aur status, nahi hai to banane ka rasta
(function(){
  function token(){
    try{ if(window.AuthCore && AuthCore.getToken()) return AuthCore.getToken(); }catch(e){}
    return localStorage.getItem('userToken') || localStorage.getItem('TOKEN')
        || localStorage.getItem('token') || '';
  }
  function esc(x){ return String(x||'').replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  function cardBanao(){
    var card = document.createElement('a');
    card.href = '/shop-create.html';
    card.className = 'option-card';
    card.id = 'myShopCard';
    card.innerHTML =
      '<div class="option-left"><div class="option-icon orange">🏪</div>' +
      '<div class="option-text"><h3 id="myShopTitle">Meri Dukaan Banao</h3>' +
      '<p id="myShopSub">Kirana, salon, kapde, jo bhi hai - apne isi account se banao</p></div></div>' +
      '<div class="option-arrow">›</div>';
    var hotel = document.getElementById('myHotelCard');
    if(hotel && hotel.parentNode) hotel.parentNode.insertBefore(card, hotel.nextSibling);
    else document.body.appendChild(card);
    return card;
  }

  async function load(){
    var card = cardBanao();
    if(!token()) return;
    try{
      var res = await fetch('/api/shop-apply/my',
        { headers:{ 'Authorization':'Bearer ' + token() } });
      var d = await res.json().catch(function(){ return null; });
      var shops = (d && d.data) || [];
      if(!shops.length) return;
      var s = shops[0];
      var title = document.getElementById('myShopTitle');
      var sub = document.getElementById('myShopSub');
      card.href = s.dashboardLink;
      try{ localStorage.setItem('shopId', s._id); }catch(e){}
      if(title) title.textContent = s.shopName + ' - Meri Dukaan';
      var halat;
      if(s.status === 'approved') halat = '🟢 Live hai, grahak ko dikh rahi hai';
      else if(s.status === 'rejected')
        halat = '🔴 Reject ho gayi' + (s.rejectionReason ? ': ' + s.rejectionReason : '');
      else halat = '⏳ Approval baki hai, area manager ya admin karega';
      if(sub) sub.textContent = halat + ' • Dashboard kholo'
        + (shops.length > 1 ? ' • ' + shops.length + ' dukaan hai' : '');
    }catch(e){}
  }

  if(document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', load);
  else load();
})();