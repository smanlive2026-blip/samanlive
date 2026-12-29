// LOCATION: public/service/common/track.js - V1 - PHASE 3 TRACKING - FULL CODE
// Customer apni booking ka haal dekhega. Har 15 second me khud badlega.
// Customer page me: <script src="/service/common/track.js"></script>
// Phir: ServiceTrack.dikhao(bookingNo, phone, S.color)

(function () {
  var bookingNo = '', phone = '', rang = '#0f172a', timer = null, chuneStar = 5;

  function esc(x) {
    return String(x || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paisa(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function samay(d) {
    return d ? new Date(d).toLocaleString('hi-IN',
      { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  }

  var STEP = [
    ['new', '🔔', 'Booking bhej di', 'Karigar ke paas pahuch gayi hai'],
    ['accept', '✅', 'Pakka ho gaya', 'Karigar ne haan bol diya hai'],
    ['chalu', '🛠️', 'Kaam chalu hai', 'Kaam ho raha hai'],
    ['done', '✔️', 'Kaam ho gaya', 'Dhanyavaad']
  ];

  function stepHtml(status) {
    if (status === 'cancel') {
      return '<div style="text-align:center;padding:14px;background:#fee2e2;' +
        'border-radius:14px;font-weight:900;color:#991b1b">❌ Ye booking cancel ho gayi</div>';
    }
    var abhi = STEP.findIndex(function (s) { return s[0] === status; });
    if (abhi < 0) abhi = 0;
    return STEP.map(function (s, i) {
      var hoGaya = i < abhi, chalu = i === abhi;
      return '<div style="display:flex;gap:12px;padding:10px 0;' +
        (i < STEP.length - 1 ? 'border-bottom:1px solid #f1f5f9' : '') + '">' +
        '<div style="width:40px;height:40px;border-radius:50%;flex-shrink:0;' +
        'display:flex;align-items:center;justify-content:center;font-size:18px;' +
        'background:' + (hoGaya || chalu ? rang : '#e2e8f0') + ';' +
        'opacity:' + (hoGaya || chalu ? '1' : '.5') + '">' + s[1] + '</div>' +
        '<div><b style="opacity:' + (hoGaya || chalu ? '1' : '.45') + '">' + s[2] + '</b>' +
        '<div class="small">' + s[3] + '</div></div></div>';
    }).join('');
  }

  function reviewHtml(b) {
    if (b.status !== 'done') return '';
    if (b.reviewHoGaya) {
      return '<div class="small" style="margin-top:14px;text-align:center">' +
        '⭐ Tum review de chuke ho, dhanyavaad</div>';
    }
    var star = '';
    for (var i = 1; i <= 5; i++) {
      star += '<button type="button" id="tkStar' + i + '" ' +
        'onclick="ServiceTrack.starChuno(' + i + ')" ' +
        'style="background:none;border:none;font-size:32px;cursor:pointer;padding:2px">' +
        (i <= chuneStar ? '⭐' : '☆') + '</button>';
    }
    return '<div style="margin-top:16px;border-top:1px solid #f1f5f9;padding-top:14px;' +
      'text-align:center"><b>Kaam kaisa raha?</b>' +
      '<div style="margin:8px 0">' + star + '</div>' +
      '<input id="tkBaat" placeholder="Kuch likhna hai to likho">' +
      '<button class="btn" style="background:' + rang + '" ' +
      'onclick="ServiceTrack.reviewBhejo()">Review Bhejo</button></div>';
  }

  async function laao() {
    var box = document.getElementById('trackBox');
    if (!box) { band(); return; }
    try {
      var res = await fetch('/api/service-track/' +
        encodeURIComponent(bookingNo) + '?phone=' + encodeURIComponent(phone));
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) throw new Error(data.error || 'Nahi mila');
      var b = data.data;
      var shop = b.shop || {};

      box.innerHTML = '<section class="card"><h2>📦 Meri Booking</h2>' +
        '<div class="small" style="margin-bottom:10px">Booking No: <b>' +
        esc(b.bookingNo) + '</b> • ' + samay(b.createdAt) + '</div>' +
        stepHtml(b.status) +
        (b.cancelWajah ? '<div class="small" style="margin-top:9px">Wajah: ' +
          esc(b.cancelWajah) + '</div>' : '') +
        (b.chunaKaam ? '<div class="small" style="margin-top:11px">Kaam: <b>' +
          esc(b.chunaKaam) + '</b></div>' : '') +
        (b.amount ? '<div style="font-weight:900;margin-top:6px">' +
          paisa(b.amount) + '</div>' : '') +
        (shop.name ? '<div class="small" style="margin-top:11px">' +
          esc(shop.name) + (shop.area ? ' • 📍 ' + esc(shop.area) : '') + '</div>' : '') +
        (shop.phone ? '<div style="display:flex;gap:9px;margin-top:12px">' +
          '<a href="tel:' + esc(shop.phone) + '" style="flex:1;text-align:center;' +
          'text-decoration:none;padding:13px;border-radius:13px;font-weight:900;' +
          'background:#dcfce7;color:#0f172a">📞 Call Karo</a>' +
          '<a href="https://wa.me/91' + esc(shop.whatsapp || shop.phone) +
          '" target="_blank" style="flex:1;text-align:center;text-decoration:none;' +
          'padding:13px;border-radius:13px;font-weight:900;background:#22c55e;' +
          'color:#fff">WhatsApp</a></div>' : '') +
        (b.status === 'done' && shop.upiId
          ? '<div class="small" style="margin-top:12px;text-align:center">' +
            'Paisa dena hai to UPI: <b>' + esc(shop.upiId) + '</b>' +
            (shop.upiName ? ' (' + esc(shop.upiName) + ')' : '') + '</div>' : '') +
        reviewHtml(b) +
        '</section>';

      if (b.status === 'done' || b.status === 'cancel') band();
    } catch (e) {
      box.innerHTML = '<section class="card"><h2>📦 Meri Booking</h2>' +
        '<div class="small">❌ ' + esc(e.message) + '</div></section>';
      band();
    }
  }

  function band() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function dikhao(no, ph, color) {
    bookingNo = no; phone = ph;
    if (color) rang = color;
    band();
    laao();
    timer = setInterval(laao, 15000);
  }

  function starChuno(n) {
    chuneStar = n;
    for (var i = 1; i <= 5; i++) {
      var el = document.getElementById('tkStar' + i);
      if (el) el.textContent = i <= n ? '⭐' : '☆';
    }
  }

  async function reviewBhejo() {
    var baatEl = document.getElementById('tkBaat');
    try {
      var res = await fetch('/api/service-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: bookingNo, phone: phone,
          star: chuneStar, baat: baatEl ? baatEl.value.trim() : ''
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Review nahi gaya');
      }
      alert('✅ Review ke liye dhanyavaad');
      laao();
    } catch (e) { alert('❌ ' + e.message); }
  }

  window.ServiceTrack = {
    dikhao: dikhao, starChuno: starChuno, reviewBhejo: reviewBhejo
  };
})();