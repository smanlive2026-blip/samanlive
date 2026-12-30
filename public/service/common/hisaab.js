// LOCATION: public/service/common/hisaab.js - V3 - WALLET DABBA - FULL CODE
// Dashboard me: <script src="/service/common/hisaab.js"></script>
// V2: Advance aur baki alag, UTR dikhega.
// V3: Upar wallet ka dabba, dabate hi wallet page khulega.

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
  function esc(x) {
    return String(x || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paisa(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }

  async function api(url, opt) {
    opt = opt || {};
    opt.headers = Object.assign(
      { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getToken() },
      opt.headers || {});
    var res = await fetch(url, opt);
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || data.success === false) throw new Error(data.error || 'Nahi hua');
    return data;
  }

  async function shopDhundo() {
    if (shopId) return shopId;
    var my = await api('/api/service/my');
    var type = p.get('type') || '';
    var mili = (my.data || []).find(function (s) {
      return !type || s.type === type;
    }) || (my.data || [])[0];
    if (mili) shopId = mili._id;
    return shopId;
  }

  function paisaTabKhula() {
    var on = document.querySelector('#tabs .chip.on');
    return on && on.textContent.indexOf('Paisa') !== -1;
  }

  async function dikhao() {
    if (chalRaha || !paisaTabKhula()) return;
    if (document.getElementById('hisaabBox')) return;
    var panel = document.getElementById('panel');
    if (!panel) return;
    chalRaha = true;

    var box = document.createElement('div');
    box.id = 'hisaabBox';
    box.className = 'card';
    box.innerHTML = '<h2>🧾 Paisa Check Karo</h2>' +
      '<div class="empty">Hisaab aa raha hai...</div>';
    panel.appendChild(box);

    try {
      await shopDhundo();
      var d = await api('/api/service-payment/hisaab/' + shopId);

      // Wallet ka haal, na mile to bhi hisaab dikhega
      var wallet = null;
      try {
        wallet = (await api('/api/wallet/my?ownerType=service&ownerId=' +
          shopId)).data;
      } catch (e) {}

      box.innerHTML =
        (wallet
          ? '<a href="/common/wallet/index.html?ownerType=service&ownerId=' +
            shopId + '" style="display:block;text-decoration:none;' +
            'background:linear-gradient(135deg,#16a34a,#0f172a);color:#fff;' +
            'border-radius:18px;padding:17px;margin-bottom:16px">' +
            '<div style="font-size:11px;font-weight:900;opacity:.85;' +
            'text-transform:uppercase">💰 Mera Wallet</div>' +
            '<div style="font-size:30px;font-weight:900;margin:4px 0">' +
            paisa(wallet.totalAaya) + '</div>' +
            '<div style="font-size:12px;font-weight:700;opacity:.93">' +
            'Ab tak mila paisa' +
            (wallet.holdBalance > 0
              ? ' • 🔒 ' + paisa(wallet.holdBalance) + ' ruka hai' : '') +
            '<br>Pura hisaab dekhne ke liye dabao →</div></a>'
          : '') +

        '<h2>🧾 Asli Hisaab</h2>' +
        '<div class="bar-row"><span>Kaam</span>' +
        '<div class="bar"><i style="width:100%;background:#0f172a"></i></div>' +
        '<span>' + paisa(d.kulKaam) + '</span></div>' +
        '<div class="bar-row"><span>Aaya</span>' +
        '<div class="bar"><i style="width:' +
        (d.kulKaam ? Math.min(100, d.kulAaya / d.kulKaam * 100) : 0) +
        '%;background:#16a34a"></i></div>' +
        '<span>' + paisa(d.kulAaya) + '</span></div>' +
        '<div class="small" style="margin-bottom:6px">Baki lena hai: <b>' +
        paisa(d.baki) + '</b></div>' +

        '<h2 style="margin-top:18px">⏳ Check Karna Hai (' +
        d.checkBaki.length + ')</h2>' +
        (d.checkBaki.length ? d.checkBaki.map(function (b) {
          var advanceHai = b.kisKa === 'advance';
          return '<div class="booking" style="border-color:' +
            (advanceHai ? '#fde68a;background:#fffbeb' : '#e2e8f0') + '">' +
            '<div class="booking-top"><div>' +
            '<b>' + esc(b.customer) + '</b>' +
            '<div class="small">' + esc(b.phone) + ' • ' + esc(b.bookingNo) +
            '<br><b>' + (advanceHai ? '💳 Advance' : '🧾 Baki paisa') +
            ' diya bola hai</b>' +
            (b.utr ? '<br>UTR: <b>' + esc(b.utr) + '</b>' : '<br>UTR nahi dala') +
            '<br>Bank ya soundbox me dekh ke pakka karo</div></div>' +
            '<b>' + paisa(b.amount) + '</b></div>' +
            '<div class="actions">' +
            '<button class="call" onclick="ServiceHisaab.pakka(\'' + b._id + '\',' +
            Number(b.amount || 0) + ',\'' + (b.kisKa || '') + '\')">' +
            '✅ Mil Gaya</button>' +
            '<button style="background:#fee2e2" ' +
            'onclick="ServiceHisaab.nahiAaya(\'' + b._id + '\')">' +
            '❌ Nahi Aaya</button>' +
            '</div></div>';
        }).join('')
        : '<div class="empty">Koi check baki nahi hai</div>') +

        '<h2 style="margin-top:18px">💸 Paisa Baki Hai (' +
        d.bakiList.length + ')</h2>' +
        (d.bakiList.length ? d.bakiList.map(function (b) {
          return '<div class="rate"><span>' + esc(b.customer) +
            '<div class="small">' + esc(b.phone) + ' • ' + esc(b.bookingNo) +
            '</div></span><span>' + paisa(b.baki) +
            ' <a href="https://wa.me/91' + esc(b.phone) + '?text=' +
            encodeURIComponent('Namaste ' + b.customer +
              ', aapka ' + paisa(b.baki) + ' paisa baki hai. Booking ' + b.bookingNo) +
            '" target="_blank" style="text-decoration:none;background:#dcfce7;' +
            'padding:5px 10px;border-radius:8px;font-size:12px">WhatsApp</a>' +
            '</span></div>';
        }).join('')
        : '<div class="empty">Sabka paisa aa gaya 🎉</div>');
    } catch (e) {
      box.innerHTML = '<h2>🧾 Asli Hisaab</h2>' +
        '<div class="empty">❌ ' + esc(e.message) + '</div>';
    }
    chalRaha = false;
  }

  async function pakka(bookingId, rakam, kisKa) {
    var amt = prompt(
      (kisKa === 'advance' ? 'Advance kitna aaya hai ₹ me?'
        : 'Kitna paisa aaya hai ₹ me?'), rakam);
    if (amt === null) return;
    try {
      var d = await api('/api/service-payment/booking/' + bookingId + '/pakka', {
        method: 'PATCH', body: JSON.stringify({ amount: Number(amt || 0) })
      });
      alert('✅ ' + d.message +
        (kisKa === 'advance' ? '\nAb kaam shuru kar sakte ho' : ''));
      taaza();
    } catch (e) { alert('❌ ' + e.message); }
  }

  async function nahiAaya(bookingId) {
    if (!confirm('Pakka paisa nahi aaya? Customer ko call karna padega.')) return;
    try {
      var d = await api('/api/service-payment/booking/' + bookingId + '/nahi-aaya',
        { method: 'PATCH', body: '{}' });
      alert(d.message);
      taaza();
    } catch (e) { alert('❌ ' + e.message); }
  }

  function taaza() {
    var box = document.getElementById('hisaabBox');
    if (box) box.remove();
    dikhao();
    if (window.loadKaro) loadKaro();
  }

  function shuru() {
    var panel = document.getElementById('panel');
    if (!panel) { setTimeout(shuru, 500); return; }
    new MutationObserver(function () { setTimeout(dikhao, 60); })
      .observe(panel, { childList: true });
    setInterval(dikhao, 4000);
    setInterval(function () {
      if (!paisaTabKhula() || chalRaha) return;
      var box = document.getElementById('hisaabBox');
      if (box) { box.remove(); dikhao(); }
    }, 15000);
    dikhao();
  }

  window.ServiceHisaab = { pakka: pakka, nahiAaya: nahiAaya, taaza: taaza };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', shuru);
  else shuru();
})();