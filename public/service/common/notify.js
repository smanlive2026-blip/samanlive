// LOCATION: public/service/common/notify.js - V2 - PHASE 5 CANCEL KHABAR - FULL CODE
// Dashboard me: <script src="/service/common/notify.js"></script>
// Nayi booking aur cancel, dono par awaaz, kaanpna aur notification.
// Har 10 second me dekhta hai. Cancel wali awaaz alag hai.

(function () {
  var p = new URLSearchParams(location.search);
  var shopId = p.get('shopId') || '';
  var dekhiHui = null;
  var asalTitle = document.title;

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

  function esc(x) {
    return String(x || '').replace(/</g, '&lt;');
  }

  // Nayi booking: upar jaati awaaz. Cancel: neeche jaati awaaz.
  function awaaz(cancelHai) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var sur = cancelHai ? [660, 440] : [880, 880, 880];
      sur.forEach(function (freq, i) {
        var deri = i * 0.35;
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.25, ctx.currentTime + deri);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + deri + 0.3);
        o.start(ctx.currentTime + deri);
        o.stop(ctx.currentTime + deri + 0.3);
      });
    } catch (e) {}
  }

  function khabarDo(b, cancelHai) {
    awaaz(cancelHai);
    if (navigator.vibrate) {
      navigator.vibrate(cancelHai ? [500, 200, 500] : [300, 150, 300, 150, 500]);
    }

    document.title = (cancelHai ? '❌ Booking Cancel! ' : '🔔 Nayi Booking! ') + asalTitle;
    setTimeout(function () { document.title = asalTitle; }, 20000);

    var purana = document.getElementById('nayiBookingBox');
    if (purana) purana.remove();
    var box = document.createElement('div');
    box.id = 'nayiBookingBox';
    box.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:99;' +
      'background:' + (cancelHai ? '#991b1b' : '#0f172a') + ';color:#fff;' +
      'padding:16px;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.35)';
    box.innerHTML = '<b style="font-size:17px">' +
      (cancelHai ? '❌ Booking Cancel Ho Gayi' : '🔔 Nayi Booking Aayi!') + '</b>' +
      '<div style="font-size:13px;opacity:.92;margin:6px 0 12px">' +
      esc(b.customer) + ' • ' + esc(b.phone) +
      (b.chunaKaam ? '<br>' + esc(b.chunaKaam) : '') +
      (cancelHai && b.cancelWajah ? '<br>Wajah: ' + esc(b.cancelWajah) : '') +
      '</div>' +
      '<div style="display:flex;gap:9px">' +
      '<a href="tel:' + esc(b.phone) + '" style="flex:1;text-align:center;' +
      'text-decoration:none;padding:12px;border-radius:12px;font-weight:900;' +
      'background:#22c55e;color:#fff">📞 Call Karo</a>' +
      '<button onclick="document.getElementById(\'nayiBookingBox\').remove();' +
      'if(window.loadKaro)loadKaro()" style="flex:1;border:none;padding:12px;' +
      'border-radius:12px;font-weight:900;background:#fff;cursor:pointer">' +
      'Booking Dekho</button></div>';
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 60000);

    if (window.Notification && Notification.permission === 'granted') {
      try {
        new Notification(
          cancelHai ? '❌ Booking Cancel Ho Gayi' : '🔔 Nayi Booking Aayi!',
          {
            body: (b.customer || '') + ' • ' + (b.phone || '') +
              (cancelHai && b.cancelWajah ? ' • ' + b.cancelWajah : ''),
            tag: 'booking-' + b._id
          }
        );
      } catch (e) {}
    }
  }

  function permissionButton() {
    if (!window.Notification || Notification.permission !== 'default') return;
    var btn = document.createElement('button');
    btn.textContent = '🔔 Booking Ki Khabar Chalu Karo';
    btn.style.cssText = 'position:fixed;left:12px;right:12px;bottom:96px;z-index:98;' +
      'border:none;padding:14px;border-radius:15px;font-weight:900;font-size:15px;' +
      'background:#f59e0b;color:#0f172a;cursor:pointer;' +
      'box-shadow:0 12px 30px rgba(0,0,0,.25)';
    btn.onclick = function () {
      Notification.requestPermission().then(function () { btn.remove(); awaaz(false); });
    };
    document.body.appendChild(btn);
  }

  async function dekho() {
    try {
      if (!getToken()) return;
      if (!shopId) {
        var my = await api('/api/service/my');
        var type = p.get('type') || '';
        var mili = (my.data || []).find(function (s) {
          return !type || s.type === type;
        }) || (my.data || [])[0];
        if (!mili) return;
        shopId = mili._id;
      }
      var data = await api('/api/service/' + shopId + '/bookings');
      var list = data.data || [];
      var abhi = {};
      list.forEach(function (b) { abhi[b._id] = b; });

      if (dekhiHui === null) { dekhiHui = abhi; return; }

      list.forEach(function (b) {
        var purani = dekhiHui[b._id];
        if (!purani && b.status === 'new') khabarDo(b, false);
        else if (purani && purani.status !== 'cancel' && b.status === 'cancel') {
          khabarDo(b, true);
        }
      });
      dekhiHui = abhi;
    } catch (e) {}
  }

  function shuru() {
    permissionButton();
    dekho();
    setInterval(dekho, 10000);
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', shuru);
  else shuru();
})();