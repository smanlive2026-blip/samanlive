// LOCATION: public/service/common/review-dashboard.js - V1 - PHASE 2 - FULL CODE
// Dashboard me review tab. Karigar yahan se customer ko jawab dega.
// Dashboard me: <script src="/service/common/review-dashboard.js"></script>
// Panel me: ServiceReviewDashboard.dikhao(SHOP_ID, S.color, getToken)

(function () {
  var shopId = '', rang = '#0f172a', tokenFn = null;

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

  async function dikhao(id, color, getToken) {
    shopId = id;
    if (color) rang = color;
    tokenFn = getToken;
    var box = document.getElementById('panel');
    box.innerHTML = '<div class="card"><h2>⭐ Review</h2>' +
      '<div class="empty">Review aa rahe hain...</div></div>';
    try {
      var res = await fetch('/api/service-review/' + encodeURIComponent(shopId));
      var data = await res.json().catch(function () { return {}; });
      var list = data.data || [];
      var kul = data.total || 0;
      var ausat = kul
        ? (list.reduce(function (a, r) { return a + r.star; }, 0) / kul).toFixed(1)
        : '0';
      var binaJawab = list.filter(function (r) { return !r.jawab; }).length;

      box.innerHTML = '<div class="card"><h2>⭐ Review (' + kul + ')</h2>' +
        '<div class="small" style="margin-bottom:12px">Rating <b>' + ausat +
        '</b> • Jawab baki: <b>' + binaJawab + '</b>' +
        (binaJawab ? '<br>Jawab doge to customer ko lagega tum dhyan dete ho' : '') +
        '</div>' +
        (list.length ? list.map(function (r) {
          return '<div style="padding:13px 0;border-bottom:1px solid #f1f5f9">' +
            '<b>' + esc(r.customer) + '</b> ' +
            '<span class="small">' + tareekh(r.createdAt) + '</span>' +
            '<div>' + starLine(r.star) + '</div>' +
            (r.baat ? '<div class="small" style="margin-top:4px">' + esc(r.baat) + '</div>' : '') +
            (r.jawab
              ? '<div class="small" style="margin-top:8px;background:#f8fafc;padding:9px 11px;' +
                'border-radius:11px"><b>Tumhara jawab:</b> ' + esc(r.jawab) + '</div>'
              : '') +
            '<button class="chip" style="margin-top:9px" ' +
            'onclick="ServiceReviewDashboard.jawabDo(\'' + r._id + '\')">' +
            (r.jawab ? 'Jawab Badlo' : '💬 Jawab Do') + '</button></div>';
        }).join('')
        : '<div class="empty">Abhi koi review nahi aaya<br>Kaam pura hone par customer review dega</div>') +
        '</div>';
    } catch (e) {
      box.innerHTML = '<div class="card"><h2>⭐ Review</h2>' +
        '<div class="empty">Review nahi aaye, thodi der me try karo</div></div>';
    }
  }

  async function jawabDo(reviewId) {
    var jawab = prompt('Customer ko kya jawab doge?');
    if (jawab === null) return;
    jawab = jawab.trim();
    if (!jawab) { alert('Kuch likho pehle'); return; }
    try {
      var res = await fetch('/api/service-review/' + reviewId + '/jawab', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (tokenFn ? tokenFn() : '')
        },
        body: JSON.stringify({ jawab: jawab })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Jawab nahi gaya');
      }
      alert('✅ Jawab lag gaya');
      dikhao(shopId, rang, tokenFn);
    } catch (e) { alert('❌ ' + e.message); }
  }

  window.ServiceReviewDashboard = { dikhao: dikhao, jawabDo: jawabDo };
})();