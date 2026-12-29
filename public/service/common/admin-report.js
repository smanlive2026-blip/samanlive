// LOCATION: public/service/common/admin-report.js - V1 - PHASE 10 - FULL CODE
// Admin page me: <script src="/service/common/admin-report.js"></script>
// Report khud upar jud jayegi, admin page badalna nahi padega.

(function () {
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
  function esc(x) {
    return String(x || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paisa(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function typeNaam(t) {
    var s = window.serviceDhundo ? window.serviceDhundo(t) : null;
    return s ? s.icon + ' ' + s.name : t;
  }
  function line(naam, value) {
    return '<div style="display:flex;justify-content:space-between;gap:10px;' +
      'padding:10px 0;border-bottom:1px solid #f1f5f9;font-weight:700;font-size:14px">' +
      '<span>' + naam + '</span><span style="white-space:nowrap">' + value + '</span></div>';
  }
  function dukaanLine(d, wajah) {
    return '<div style="padding:11px 0;border-bottom:1px solid #f1f5f9">' +
      '<b>' + esc(d.name) + '</b> <span style="font-size:12px;color:#64748b">' +
      esc(typeNaam(d.type)) + (d.area ? ' • 📍 ' + esc(d.area) : '') + '</span>' +
      '<div style="font-size:12px;color:#64748b;font-weight:600;margin-top:3px">' +
      wajah + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:9px">' +
      '<a href="tel:' + esc(d.phone) + '" style="flex:1;text-align:center;' +
      'text-decoration:none;padding:10px;border-radius:11px;font-weight:900;' +
      'background:#dcfce7;color:#0f172a;font-size:13px">📞 Call</a>' +
      '<a target="_blank" href="/service/customer-view.html?type=' +
      encodeURIComponent(d.type) + '&shopId=' + d._id + '" ' +
      'style="flex:1;text-align:center;text-decoration:none;padding:10px;' +
      'border-radius:11px;font-weight:900;background:#0f172a;color:#fff;' +
      'font-size:13px">👁️ Dekho</a></div></div>';
  }

  async function dikhao() {
    var stats = document.getElementById('stats');
    if (!stats || document.getElementById('adminReport')) return;

    var box = document.createElement('section');
    box.id = 'adminReport';
    box.style.cssText = 'background:#fff;border-radius:20px;padding:17px;' +
      'margin-top:13px;box-shadow:0 6px 18px rgba(15,23,42,.06)';
    box.innerHTML = '<h2 style="font-size:17px">📊 Poori Report</h2>' +
      '<div style="text-align:center;padding:24px;color:#94a3b8;font-weight:900">' +
      'Gin raha hai...</div>';
    stats.parentNode.insertBefore(box, stats.nextSibling);

    try {
      var res = await fetch('/api/service-stats/admin/report', {
        headers: { 'Authorization': 'Bearer ' + getToken() }
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) throw new Error(data.error || 'Nahi aayi');
      var d = data.data;

      box.innerHTML = '<h2 style="font-size:17px;margin-bottom:6px">📊 Poori Report</h2>' +
        line('🏪 Dukaan', d.liveDukaan + ' live / ' + d.kulDukaan + ' kul') +
        line('📋 Booking', d.kulBooking + ' kul • aaj ' + d.aajBooking) +
        line('✔️ Kaam pura hua', d.kulKaam) +
        line('❌ Cancel rate', d.cancelRate + '%') +
        line('💰 Paisa aaya', paisa(d.kulPaisaAaya)) +
        line('💸 Paisa baki hai', paisa(d.paisaBaki)) +
        line('⏳ Check baki', d.checkBaki + ' booking') +

        '<h2 style="font-size:16px;margin:18px 0 4px">🏆 Sabse Zyada Kaam Wale</h2>' +
        (d.sabseAchhe.length ? d.sabseAchhe.map(function (x) {
          return dukaanLine(x, x.kulKaam + ' kaam • ' + paisa(x.paisaAaya) +
            (x.rating ? ' • ⭐ ' + x.rating : ''));
        }).join('') : '<div style="padding:14px 0;color:#94a3b8;font-weight:800">' +
          'Abhi koi kaam pura nahi hua</div>') +

        '<h2 style="font-size:16px;margin:18px 0 4px">⚠️ Inpar Dhyan Do (' +
        d.dhyanDo.length + ')</h2>' +
        (d.dhyanDo.length ? d.dhyanDo.map(function (x) {
          var wajah = [];
          if (x.kulBooking >= 3 && x.cancelRate >= 40)
            wajah.push('Cancel ' + x.cancelRate + '%');
          if (x.totalReview >= 3 && x.rating < 3)
            wajah.push('Rating sirf ' + x.rating);
          if (!x.locationHai) wajah.push('Location nahi lagayi');
          if (!x.photoHai) wajah.push('Photo nahi lagayi');
          return dukaanLine(x, wajah.join(' • '));
        }).join('') : '<div style="padding:14px 0;color:#16a34a;font-weight:800">' +
          'Sab theek chal raha hai 🎉</div>') +

        (d.kagazPending.length
          ? '<h2 style="font-size:16px;margin:18px 0 4px">🪪 Kagaz Check Baki (' +
            d.kagazPending.length + ')</h2>' +
            d.kagazPending.map(function (x) {
              return dukaanLine(x, 'Verification ka kagaz aaya hai, dekh ke approve karo');
            }).join('')
          : '') +

        '<h2 style="font-size:16px;margin:18px 0 4px">🔥 Kis Kaam Ki Maang Hai</h2>' +
        (d.maangWaleKaam.length ? d.maangWaleKaam.map(function (x) {
          return line(esc(typeNaam(x.type)), x.ginati + ' booking');
        }).join('') : '<div style="padding:14px 0;color:#94a3b8;font-weight:800">' +
          'Abhi booking aayi hi nahi</div>');
    } catch (e) {
      box.innerHTML = '<h2 style="font-size:17px">📊 Poori Report</h2>' +
        '<div style="text-align:center;padding:24px;color:#dc2626;font-weight:900">' +
        '❌ ' + esc(e.message) + '</div>';
    }
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', dikhao);
  else dikhao();
})();