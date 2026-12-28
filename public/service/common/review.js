// LOCATION: public/service/common/review.js - V1 - PHASE 2 REVIEW - FULL CODE
// Service ka apna review system. Dukaan wale se koi lena dena nahi.
// Customer page me: <script src="/service/common/review.js"></script>
// Phir jahan dikhana hai wahan <div id="reviewBox"></div> aur
// ServiceReview.dikhao(SHOP_ID, S.color) bula do.

(function () {
  var shopId = '';
  var rang = '#0f172a';
  var chuneStar = 5;

  function esc(x) {
    return String(x || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tareekh(d) {
    return new Date(d).toLocaleDateString('hi-IN',
      { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function starLine(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += i <= n ? '⭐' : '☆';
    return s;
  }

  function formHtml() {
    var star = '';
    for (var i = 1; i <= 5; i++) {
      star += '<button type="button" onclick="ServiceReview.starChuno(' + i + ')" ' +
        'style="background:none;border:none;font-size:30px;cursor:pointer;padding:2px" ' +
        'id="rvStar' + i + '">' + (i <= chuneStar ? '⭐' : '☆') + '</button>';
    }
    return '<div style="margin-top:16px;border-top:1px solid #f1f5f9;padding-top:14px">' +
      '<b style="font-size:15px">Kaam ho gaya? Review do</b>' +
      '<div class="small">Sirf wahi de sakta hai jiska kaam pura hua hai</div>' +
      '<div style="margin:8px 0">' + star + '</div>' +
      '<input id="rvBookingNo" placeholder="Booking number, jaise SRV...">' +
      '<input id="rvPhone" placeholder="Wahi mobile jo booking me diya tha" maxlength="10" inputmode="numeric" style="margin-top:9px">' +
      '<input id="rvBaat" placeholder="Kaam kaisa raha, likho" style="margin-top:9px">' +
      '<button class="btn" style="background:' + rang + '" onclick="ServiceReview.bhejo()">' +
      'Review Bhejo</button></div>';
  }

  async function dikhao(id, color) {
    shopId = id;
    if (color) rang = color;
    var box = document.getElementById('reviewBox');
    if (!box) return;
    box.innerHTML = '<section class="card"><h2>⭐ Review</h2>' +
      '<div class="small">Review aa rahe hain...</div></section>';
    try {
      var res = await fetch('/api/service-review/' + encodeURIComponent(shopId));
      var data = await res.json().catch(function () { return {}; });
      var list = data.data || [];
      var ginati = data.ginati || {};
      var kul = data.total || 0;

      var bar = '';
      [5, 4, 3, 2, 1].forEach(function (n) {
        var kitne = ginati[n] || 0;
        var chaudi = kul ? Math.round(kitne / kul * 100) : 0;
        bar += '<div style="display:grid;grid-template-columns:34px 1fr 30px;gap:8px;' +
          'align-items:center;margin:6px 0;font-size:12px;font-weight:800">' +
          '<span>' + n + ' ⭐</span>' +
          '<div style="height:9px;background:#e2e8f0;border-radius:99px;overflow:hidden">' +
          '<i style="display:block;height:100%;width:' + chaudi + '%;background:' + rang + '"></i></div>' +
          '<span>' + kitne + '</span></div>';
      });

      box.innerHTML = '<section class="card"><h2>⭐ Review (' + kul + ')</h2>' +
        (kul ? bar : '<div class="small">Abhi koi review nahi hai. Pehla kaam karwao, pehla review tumhara hoga.</div>') +
        list.map(function (r) {
          return '<div style="padding:12px 0;border-bottom:1px solid #f1f5f9">' +
            '<b>' + esc(r.customer) + '</b> ' +
            '<span class="small">' + tareekh(r.createdAt) + '</span>' +
            '<div>' + starLine(r.star) + '</div>' +
            (r.baat ? '<div class="small" style="margin-top:4px">' + esc(r.baat) + '</div>' : '') +
            (r.jawab ? '<div class="small" style="margin-top:7px;background:#f8fafc;' +
              'padding:9px 11px;border-radius:11px"><b>Karigar ka jawab:</b> ' +
              esc(r.jawab) + '</div>' : '') +
            '</div>';
        }).join('') +
        formHtml() +
        '</section>';
    } catch (e) {
      box.innerHTML = '<section class="card"><h2>⭐ Review</h2>' +
        '<div class="small">Review nahi aaye, baad me try karo</div>' +
        formHtml() + '</section>';
    }
  }

  function starChuno(n) {
    chuneStar = n;
    for (var i = 1; i <= 5; i++) {
      var el = document.getElementById('rvStar' + i);
      if (el) el.textContent = i <= n ? '⭐' : '☆';
    }
  }

  async function bhejo() {
    var bookingNo = document.getElementById('rvBookingNo').value.trim();
    var phone = document.getElementById('rvPhone').value.trim();
    var baat = document.getElementById('rvBaat').value.trim();
    if (!bookingNo) { alert('Booking number likho'); return; }
    if (phone.length !== 10) { alert('Sahi 10 digit ka number likho'); return; }
    try {
      var res = await fetch('/api/service-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: bookingNo, phone: phone, star: chuneStar, baat: baat
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Review nahi gaya');
      }
      alert('✅ Review ke liye dhanyavaad');
      dikhao(shopId, rang);
    } catch (e) { alert('❌ ' + e.message); }
  }

  window.ServiceReview = { dikhao: dikhao, starChuno: starChuno, bhejo: bhejo };
})();