// LOCATION: public/service/common/advance-setting.js - V1 - ADVANCE SETTING - FULL CODE
// Dashboard me: <script src="/service/common/advance-setting.js"></script>
// Pehchan tab me advance wala dabba khud jud jayega.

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
  function pehchanTabKhula() {
    var on = document.querySelector('#tabs .chip.on');
    return on && on.textContent.indexOf('Pehchan') !== -1;
  }

  async function dikhao() {
    if (chalRaha || !pehchanTabKhula()) return;
    if (document.getElementById('advanceBox')) return;
    var panel = document.getElementById('panel');
    if (!panel) return;
    chalRaha = true;

    var box = document.createElement('div');
    box.id = 'advanceBox';
    box.className = 'card';
    box.innerHTML = '<h2>💳 Advance Paisa</h2><div class="empty">Aa raha hai...</div>';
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
      var shop = (await api('/api/service/' + shopId)).data;
      var type = shop.advanceType || 'nahi';
      var value = shop.advanceValue || '';

      box.innerHTML = '<h2>💳 Advance Paisa</h2>' +
        '<div class="small" style="margin-bottom:11px">' +
        'Booking pakki hote hi customer ko advance ka UPI QR dikhega. ' +
        'Advance mile bina kaam shuru mat karna, yahi iska fayda hai.' +
        (shop.upiId ? '' : '<br><b style="color:#dc2626">Pehle upar UPI ID lagao, ' +
          'bina uske QR nahi banega.</b>') +
        '</div>' +
        '<select id="advType" onchange="ServiceAdvance.badlo()">' +
        '<option value="nahi"' + (type === 'nahi' ? ' selected' : '') +
        '>Advance nahi chahiye, paisa kaam ke baad</option>' +
        '<option value="fix"' + (type === 'fix' ? ' selected' : '') +
        '>Fix rakam advance, jaise ₹200</option>' +
        '<option value="percent"' + (type === 'percent' ? ' selected' : '') +
        '>Percent advance, jaise 50%</option>' +
        '</select>' +
        '<input id="advValue" type="number" value="' + value + '" ' +
        'placeholder="' + (type === 'percent' ? 'Kitne percent, jaise 50'
          : 'Kitne rupaye, jaise 200') + '" ' +
        (type === 'nahi' ? 'style="display:none"' : '') + '>' +
        '<div class="small" id="advSamjhao" style="margin-bottom:11px"></div>' +
        '<button class="btn" style="background:#0f172a" ' +
        'onclick="ServiceAdvance.saveKaro()">Advance Setting Save Karo</button>';
      badlo();
    } catch (e) {
      box.innerHTML = '<h2>💳 Advance Paisa</h2>' +
        '<div class="empty">❌ ' + e.message + '</div>';
    }
    chalRaha = false;
  }

  function badlo() {
    var typeEl = document.getElementById('advType');
    var valueEl = document.getElementById('advValue');
    var samjhao = document.getElementById('advSamjhao');
    if (!typeEl || !valueEl) return;
    var type = typeEl.value;
    valueEl.style.display = type === 'nahi' ? 'none' : '';
    valueEl.placeholder = type === 'percent'
      ? 'Kitne percent, jaise 50' : 'Kitne rupaye, jaise 200';
    if (samjhao) {
      samjhao.textContent =
        type === 'nahi' ? 'Customer poora paisa kaam hone ke baad dega.'
        : type === 'fix' ? 'Har booking par itna advance pehle aayega, ' +
            'rate chuna ho ya na ho.'
        : 'Rate chuna hoga tabhi percent ginega. Rate nahi chuna to ' +
          'advance nahi lagega, isliye rate list zaroor banao.';
    }
  }

  async function saveKaro() {
    var type = document.getElementById('advType').value;
    var value = Number(document.getElementById('advValue').value || 0);
    if (type !== 'nahi' && !value) {
      alert(type === 'percent' ? 'Kitne percent likho' : 'Kitne rupaye likho');
      return;
    }
    try {
      await api('/api/service-profile/' + shopId, {
        method: 'PUT',
        body: JSON.stringify({ advanceType: type, advanceValue: value })
      });
      alert('✅ Advance setting save ho gayi');
    } catch (e) { alert('❌ ' + e.message); }
  }

  function shuru() {
    var panel = document.getElementById('panel');
    if (!panel) { setTimeout(shuru, 500); return; }
    new MutationObserver(function () { setTimeout(dikhao, 80); })
      .observe(panel, { childList: true });
    setInterval(dikhao, 4000);
  }

  window.ServiceAdvance = { badlo: badlo, saveKaro: saveKaro };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', shuru);
  } else shuru();
})();