// LOCATION: public/service/common/report.js - V1 - PHASE 9 REPORT - FULL CODE
// Dashboard me: <script src="/service/common/report.js"></script>
// Paisa tab me report khud jud jayegi.

(function () {
  var p = new URLSearchParams(location.search);
  var shopId = p.get('shopId') || '';
  var chalRaha = false;

  function getToken() {
    try {
      if (window.AuthCore && window.AuthCore.getToken)
        return window.AuthCore.getToken() || '';
    } catch (e) {}
    if (window.USER_TOKEN) return window.USER_TOKEN;
    try {
      var m = document.cookie.match(/(?:^|; )SL_TOKEN=([^;]*)/);
      if (m) return decodeURIComponent(m[1]);
    } catch (e) {}
    return '';
  }
  async function api(url) {
    var res = await fetch(url, {
      headers: { 'Authorization': 'Bearer ' + getToken() }
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || data.success === false) throw new Error(data.error || '');
    return data;
  }
  function paisaTabKhula() {
    var on = document.querySelector('#tabs .chip.on');
    return on && on.textContent.indexOf('Paisa') !== -1;
  }
  function line(naam, value, madad) {
    return '<div class="rate"><span>' + naam +
      (madad ? '<div class="small">' + madad + '</div>' : '') +
      '</span><span>' + value + '</span></div>';
  }

  async function dikhao() {
    if (chalRaha || !paisaTabKhula()) return;
    if (document.getElementById('reportBox')) return;
    var panel = document.getElementById('panel');
    if (!panel) return;
    chalRaha = true;

    var box = document.createElement('div');
    box.id = 'reportBox';
    box.className = 'card';
    box.innerHTML = '<h2>📊 Meri Report</h2><div class="empty">Gin raha hai...</div>';
    panel.appendChild(box);

    try {
      if (!shopId) {
        var my = await api('/api/service/my');
        var type = p.get('type') || '';
        var mili = (my.data || []).find(function (s) {
          return !type || s.type === type;
        }) || (my.data || [])[0];
        if (!mili) throw new Error('Dukaan nahi mili');
        shopId = mili._id;
      }
      var d = (await api('/api/service-stats/' + shopId)).data;

      box.innerHTML = '<h2>📊 Meri Report</h2>' +
        line('✔️ Kul kaam kiya', d.kulKaam, 'Customer ko yahi dikhta hai') +
        line('📅 Is mahine', d.isMahineKaam + ' kaam') +
        line('⭐ Rating', d.rating ? d.rating + ' (' + d.totalReview + ' review)' : 'Abhi nahi') +
        line('⚡ Jawab dene me', d.jawabSamayMin ? d.jawabSamayMin + ' minute' : '—',
          'Jaldi jawab doge to upar dikhoge') +
        line('🔁 Dobara bulane wale', d.dobaraWaleCustomer + ' customer',
          'Kul ' + d.kulCustomer + ' customer me se') +
        line('❌ Cancel hue', d.cancel + ' (' + d.cancelRate + '%)',
          d.cancelRate > 30 ? 'Zyada cancel ho rahe hain, dhyan do' : '') +
        line('📋 Kul booking aayi', d.kulBooking);
    } catch (e) {
      box.innerHTML = '<h2>📊 Meri Report</h2>' +
        '<div class="empty">❌ ' + e.message + '</div>';
    }
    chalRaha = false;
  }

  function shuru() {
    var panel = document.getElementById('panel');
    if (!panel) { setTimeout(shuru, 500); return; }
    new MutationObserver(function () { setTimeout(dikhao, 80); })
      .observe(panel, { childList: true });
    setInterval(dikhao, 4000);
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', shuru);
  else shuru();
})();