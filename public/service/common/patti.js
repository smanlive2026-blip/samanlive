// LOCATION: public/service/common/patti.js - V1 - HOTEL WALI PATTI - FULL CODE
// Page me ye do line chahiye:
// <script src="/assets/js/direct-upi.js"></script>
// <script src="/service/common/patti.js"></script>
// Booking hote hi: ServicePatti.yaadRakho(bookingNo, phone)
// Phir patti har page par neeche chipki rahegi, hotel ki tarah.

(function () {
  var booking = null;
  var puranaHaal = '';
  var saafTimer = null;
  var chuneStar = 5;

  function esc(x) {
    return String(x || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paisa(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function no() { return localStorage.getItem('lastServiceBookingNo') || ''; }
  function phone() { return localStorage.getItem('lastServicePhone') || ''; }

  function yaadRakho(bookingNo, ph) {
    localStorage.setItem('lastServiceBookingNo', bookingNo);
    localStorage.setItem('lastServicePhone', ph);
    puranaHaal = '';
    laao();
  }
  function saafKaro() {
    localStorage.removeItem('lastServiceBookingNo');
    localStorage.removeItem('lastServicePhone');
    booking = null;
    var p = document.getElementById('servicePatti');
    if (p) p.remove();
    bandKaro();
  }

  // Patti par kya likha aayega, hotel ke liveInfo jaisa
  function haal(b) {
    if (b.status === 'cancel') {
      return { icon: '❌', step: 0, rang: '#991b1b',
        title: 'Booking cancel ho gayi',
        sub: b.cancelWajah || 'Nayi booking kar sakte ho' };
    }
    if (b.paisaDiyaBola) {
      return { icon: '🔔', step: b.paisaKisKa === 'advance' ? 2 : 5,
        rang: '#b45309',
        title: (b.paisaKisKa === 'advance' ? 'Advance' : 'Paisa') +
          ' check ho raha hai',
        sub: 'Karigar bank me dekh ke pakka karega' };
    }
    if (b.status === 'new') {
      return { icon: '⏳', step: 1, rang: '#b45309',
        title: 'Booking karigar ko gayi hai',
        sub: 'Uske pakka karne ka wait karo' +
          (b.advanceAmount ? ' • Advance ' + paisa(b.advanceAmount) + ' lagega' : '') };
    }
    if (b.status === 'accept' && b.denaKisKa === 'advance') {
      return { icon: '💳', step: 2, rang: '#dc2626',
        title: 'Pakka ho gaya, advance do',
        sub: paisa(b.denaRakam) + ' advance • Patti dabakar UPI QR kholo' };
    }
    if (b.status === 'accept') {
      return { icon: '✅', step: 3, rang: '#16a34a',
        title: 'Pakka ho gaya' + (b.advanceAmount ? ', advance mil gaya' : ''),
        sub: 'Karigar kaam shuru karega' };
    }
    if (b.status === 'chalu') {
      return { icon: '🛠️', step: 4, rang: '#2563eb',
        title: 'Kaam chalu hai',
        sub: b.paidAmount ? paisa(b.paidAmount) + ' diya ja chuka hai' : 'Kaam ho raha hai' };
    }
    if (b.status === 'done' && b.denaRakam > 0) {
      return { icon: '🧾', step: 5, rang: '#dc2626',
        title: 'Kaam ho gaya, ' + paisa(b.denaRakam) + ' baki hai',
        sub: 'Patti dabakar UPI QR kholo' };
    }
    if (b.status === 'done') {
      return { icon: '✅', step: 6, rang: '#16a34a',
        title: 'Paisa mil gaya, kaam complete',
        sub: b.reviewHoGaya ? 'Dhanyavaad, dobara zaroor bulana'
          : 'Patti dabakar review do' };
    }
    return { icon: '📦', step: 1, rang: '#0f172a',
      title: 'Booking ka haal', sub: b.bookingNo };
  }

  function finalHai(b) {
    return b.status === 'cancel' ||
      (b.status === 'done' && b.paisaHoGaya && b.reviewHoGaya);
  }

  function pattiDikhao() {
    if (!booking) return;
    var h = haal(booking);
    var p = document.getElementById('servicePatti');
    if (!p) {
      p = document.createElement('div');
      p.id = 'servicePatti';
      document.body.appendChild(p);
    }
    p.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:90;' +
      'background:#0f172a;color:#fff;border-radius:18px;padding:13px 15px;' +
      'box-shadow:0 18px 40px rgba(0,0,0,.35);cursor:pointer;' +
      'border-left:6px solid ' + h.rang;
    p.innerHTML =
      '<div style="display:flex;gap:11px;align-items:center">' +
      '<div style="font-size:27px">' + h.icon + '</div>' +
      '<div style="flex:1;min-width:0">' +
      '<b style="font-size:15px;display:block">' + esc(h.title) + '</b>' +
      '<span style="font-size:12px;opacity:.85;font-weight:600">' +
      esc(h.sub) + '</span></div>' +
      '<button onclick="event.stopPropagation();ServicePatti.saafKaro()" ' +
      'style="background:rgba(255,255,255,.16);border:none;color:#fff;' +
      'width:30px;height:30px;border-radius:9px;font-weight:900;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:flex;gap:5px;margin-top:11px">' +
      [1, 2, 3, 4, 5, 6].map(function (i) {
        return '<div style="flex:1;height:5px;border-radius:99px;background:' +
          (i <= h.step ? h.rang : 'rgba(255,255,255,.22)') + '"></div>';
      }).join('') + '</div>';
    p.onclick = kholo;

    if (finalHai(booking) && !saafTimer) {
      saafTimer = setTimeout(saafKaro, 12000);
    }
  }

  function stepLine(b) {
    var h = haal(b);
    var naam = ['Booking bheji', 'Advance', 'Pakka', 'Kaam chalu',
      'Baki paisa', 'Complete'];
    return '<div style="margin:16px 0">' + naam.map(function (n, i) {
      var stepNo = i + 1;
      var hoGaya = stepNo < h.step, abhi = stepNo === h.step;
      return '<div style="display:flex;gap:11px;align-items:center;padding:7px 0">' +
        '<div style="width:27px;height:27px;border-radius:50%;flex-shrink:0;' +
        'display:grid;place-items:center;font-size:12px;font-weight:900;color:#fff;' +
        'background:' + (hoGaya || abhi ? h.rang : '#cbd5e1') + '">' +
        (hoGaya ? '✓' : stepNo) + '</div>' +
        '<b style="font-size:14px;opacity:' + (hoGaya || abhi ? '1' : '.45') + '">' +
        n + '</b></div>';
    }).join('') + '</div>';
  }

  function kholo() {
    if (!booking) return;
    var b = booking, h = haal(b), shop = b.shop || {};
    bandKaro();

    var box = document.createElement('div');
    box.id = 'servicePattiPopup';
    box.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(15,23,42,.55);' +
      'overflow:auto;padding:14px';
    box.innerHTML =
      '<div style="max-width:520px;margin:20px auto;background:#fff;border-radius:22px;' +
      'padding:20px">' +
      '<div style="text-align:center"><div style="font-size:50px">' + h.icon + '</div>' +
      '<b style="font-size:21px;display:block">' + esc(h.title) + '</b>' +
      '<div style="color:#64748b;font-weight:600;font-size:13px;margin-top:5px">' +
      esc(h.sub) + '</div></div>' +

      '<div style="background:#f8fafc;border-radius:14px;padding:14px;margin-top:16px;' +
      'font-size:14px;font-weight:700;line-height:2">' +
      'Booking: <b>' + esc(b.bookingNo) + '</b><br>' +
      (shop.name ? 'Karigar: <b>' + esc(shop.name) + '</b><br>' : '') +
      (b.chunaKaam ? 'Kaam: <b>' + esc(b.chunaKaam) + '</b><br>' : '') +
      (b.amount ? 'Kul rakam: <b>' + paisa(b.amount) + '</b><br>' : '') +
      (b.advanceAmount ? 'Advance: <b>' + paisa(b.advanceAmount) + '</b>' +
        (b.advanceHoGaya && b.paidAmount ? ' ✅' : '') + '<br>' : '') +
      (b.paidAmount ? 'Diya ja chuka: <b>' + paisa(b.paidAmount) + '</b><br>' : '') +
      (b.paisaBaki && b.status === 'done'
        ? 'Baki: <b>' + paisa(b.paisaBaki) + '</b>' : '') +
      '</div>' +

      stepLine(b) +

      '<div id="pattiPayment"></div>' +

      (b.status === 'done' && b.paisaHoGaya && !b.reviewHoGaya
        ? '<div style="text-align:center;border-top:1px solid #f1f5f9;padding-top:14px">' +
          '<b>Kaam kaisa raha?</b><div style="margin:8px 0">' +
          [1, 2, 3, 4, 5].map(function (i) {
            return '<button id="pattiStar' + i + '" ' +
              'onclick="ServicePatti.starChuno(' + i + ')" ' +
              'style="background:none;border:none;font-size:32px;cursor:pointer">' +
              (i <= chuneStar ? '⭐' : '☆') + '</button>';
          }).join('') + '</div>' +
          '<input id="pattiBaat" placeholder="Kuch likhna hai to likho" ' +
          'style="width:100%;padding:13px;border:1.5px solid #e2e8f0;border-radius:12px;' +
          'box-sizing:border-box">' +
          '<button onclick="ServicePatti.reviewBhejo()" style="width:100%;padding:15px;' +
          'margin-top:11px;border:none;border-radius:14px;background:#16a34a;color:#fff;' +
          'font-weight:900;font-size:15px;cursor:pointer">Review Bhejo</button></div>'
        : '') +

      (shop.phone
        ? '<div style="display:flex;gap:9px;margin-top:14px">' +
          '<a href="tel:' + esc(shop.phone) + '" style="flex:1;text-align:center;' +
          'text-decoration:none;padding:13px;border-radius:13px;font-weight:900;' +
          'background:#dcfce7;color:#0f172a">📞 Call Karo</a>' +
          '<a target="_blank" href="https://wa.me/91' + esc(shop.whatsapp || shop.phone) +
          '" style="flex:1;text-align:center;text-decoration:none;padding:13px;' +
          'border-radius:13px;font-weight:900;background:#22c55e;color:#fff">WhatsApp</a></div>'
        : '') +

      (b.cancelHoSaktaHai
        ? '<button onclick="ServicePatti.cancelKaro()" style="width:100%;padding:13px;' +
          'margin-top:11px;border:1.5px solid #fecaca;background:#fff;color:#dc2626;' +
          'border-radius:13px;font-weight:900;cursor:pointer">' +
          '❌ Booking Cancel Karni Hai</button>'
        : '') +

      '<button onclick="ServicePatti.bandKaro()" style="width:100%;padding:14px;' +
      'margin-top:11px;border:none;border-radius:13px;background:#f1f5f9;' +
      'font-weight:900;cursor:pointer">Band Karo</button>' +
      '</div>';
    document.body.appendChild(box);

    var payBox = document.getElementById('pattiPayment');
    if (b.denaRakam > 0 && !b.paisaDiyaBola && window.DirectUPI) {
      payBox.innerHTML = DirectUPI.paymentHtml(b.payment);
      DirectUPI.paymentStart(b.payment, { onPaidClaim: paisaDiya });
    } else if (b.denaRakam > 0 && !b.paisaDiyaBola) {
      payBox.innerHTML = '<div style="text-align:center;padding:14px;color:#991b1b;' +
        'font-weight:800">UPI wala hissa nahi mila, karigar ko call karo</div>';
    }
  }

  function bandKaro() {
    var box = document.getElementById('servicePattiPopup');
    if (box) box.remove();
  }

  async function paisaDiya(claim) {
    try {
      var res = await fetch('/api/service-payment/' +
        encodeURIComponent(no()) + '/diya', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone(), utr: claim.utr || '' })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Khabar nahi gayi');
      }
      alert('✅ ' + data.message);
      bandKaro();
      laao();
    } catch (e) { alert('❌ ' + e.message); }
  }

  async function cancelKaro() {
    if (!confirm('Pakka booking cancel karni hai?')) return;
    var wajah = prompt('Wajah kya hai? (likhna zaroori nahi hai)') || '';
    try {
      var res = await fetch('/api/service-track/' +
        encodeURIComponent(no()) + '/cancel', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone(), wajah: wajah.trim() })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Cancel nahi hui');
      }
      bandKaro();
      laao();
    } catch (e) { alert('❌ ' + e.message); }
  }

  function starChuno(n) {
    chuneStar = n;
    for (var i = 1; i <= 5; i++) {
      var el = document.getElementById('pattiStar' + i);
      if (el) el.textContent = i <= n ? '⭐' : '☆';
    }
  }

  async function reviewBhejo() {
    var baat = document.getElementById('pattiBaat');
    try {
      var res = await fetch('/api/service-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: no(), phone: phone(),
          star: chuneStar, baat: baat ? baat.value.trim() : ''
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Review nahi gaya');
      }
      alert('✅ Review ke liye dhanyavaad');
      bandKaro();
      laao();
    } catch (e) { alert('❌ ' + e.message); }
  }

  async function laao() {
    if (!no() || !phone()) return;
    try {
      var res = await fetch('/api/service-track/' +
        encodeURIComponent(no()) + '?phone=' + encodeURIComponent(phone()));
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.success === false) { saafKaro(); return; }
      booking = data.data;

      var abhiHaal = [booking.status, booking.paisaDiyaBola,
        booking.paidAmount, booking.denaRakam, booking.reviewHoGaya].join('|');
      if (puranaHaal && puranaHaal !== abhiHaal && navigator.vibrate) {
        navigator.vibrate(180);
      }
      puranaHaal = abhiHaal;
      pattiDikhao();
    } catch (e) {}
  }

  window.ServicePatti = {
    yaadRakho: yaadRakho, saafKaro: saafKaro, bandKaro: bandKaro,
    kholo: kholo, cancelKaro: cancelKaro,
    starChuno: starChuno, reviewBhejo: reviewBhejo
  };

  function shuru() {
    laao();
    setInterval(laao, 12000);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', shuru);
  } else shuru();
})();