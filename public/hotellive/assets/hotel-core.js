// LOCATION: public/hotellive/assets/hotel-core.js - V2 HOTEL SYSTEM - COMMON API + OWNER PAYMENT ALERT - FULL CODE
// Har hotel page me sabse pehle ye file lagana
// Owner dashboard ke kisi bhi page par ho, naya order/payment claim alert upar dikhega
(function () {
  const API = '/api/hotel';

  function token() {
    return localStorage.getItem('userToken') ||
      localStorage.getItem('TOKEN') ||
      localStorage.getItem('token') ||
      '';
  }

  async function call(method, path, body) {
    const res = await fetch(API + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token()
      },
      body: body ? JSON.stringify(body) : undefined
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Kuch gadbad ho gayi');
    }

    return data;
  }

  window.HotelAPI = {
    get: p => call('GET', p),
    post: (p, b) => call('POST', p, b),
    put: (p, b) => call('PUT', p, b),
    patch: (p, b) => call('PATCH', p, b || {}),
    del: p => call('DELETE', p),

    setHotelId: id => localStorage.setItem('hotelId', id),

    hotelId: () =>
      new URLSearchParams(location.search).get('hotelId') ||
      localStorage.getItem('hotelId') ||
      '',

    paisa: n => '₹' + Number(n || 0).toLocaleString('en-IN'),
    aaj: () => new Date().toISOString().slice(0, 10),
    mahina: () => new Date().toISOString().slice(0, 7),

    toast(msg, galat) {
      let t = document.getElementById('hotel-toast');

      if (!t) {
        t = document.createElement('div');
        t.id = 'hotel-toast';
        document.body.appendChild(t);
      }

      t.textContent = msg;
      t.className =
        'hotel-toast show' + (galat ? ' galat' : '');

      setTimeout(() => {
        t.className = 'hotel-toast';
      }, 2600);
    },

    loading(on) {
      let l = document.getElementById('hotel-loading');

      if (!l) {
        l = document.createElement('div');
        l.id = 'hotel-loading';
        l.innerHTML = '<div class="ghumta"></div>';
        document.body.appendChild(l);
      }

      l.style.display = on ? 'flex' : 'none';
    },

    loginCheck() {
      if (!token()) {
        location.href = '/profile.html';
        return false;
      }
      return true;
    },

    bottomNav(active) {
      const hotelId = this.hotelId();
      const q = '?hotelId=' + encodeURIComponent(hotelId);

      const item = (key, icon, naam, page) =>
        `<a href="/hotellive/dashboard/${page}${q}"
          class="${active === key ? 'active' : ''}">
          <span>${icon}</span>${naam}
        </a>`;

      return `<nav class="hotel-bottom-nav">
        ${item('home', '🏠', 'Home', 'index.html')}
        ${item('pos', '🧾', 'Bill', 'pos.html')}
        ${item('tables', '🪑', 'Table', 'tables.html')}
        ${item('menu', '🍽️', 'Menu', 'menu.html')}
        ${item('report', '📊', 'Hisab', 'reports.html')}
      </nav>`;
    }
  };

  // --------------------------------------------------
  // OWNER GLOBAL ALERT
  // Sirf dashboard pages par chalega
  // --------------------------------------------------

  const dashboardPage =
    location.pathname.includes('/hotellive/dashboard/');

  const ordersPage =
    location.pathname.endsWith('/orders.html');

  const dashboardHome =
    location.pathname.endsWith('/dashboard/index.html') ||
    location.pathname.endsWith('/dashboard/');

  if (!dashboardPage) return;

  let puranaPendingCount = -1;
  let puranaClaimCount = -1;
  let alertLoading = false;

  function alertStyleLagao() {
    if (document.getElementById('hotel-owner-alert-style')) return;

    const style = document.createElement('style');
    style.id = 'hotel-owner-alert-style';
    style.textContent = `
      #hotel-owner-alert{
        position:fixed;
        left:10px;
        right:10px;
        top:10px;
        z-index:9999;
        max-width:760px;
        margin:auto;
        display:none;
        align-items:center;
        gap:11px;
        padding:13px 14px;
        border-radius:16px;
        color:#fff;
        cursor:pointer;
        box-shadow:0 16px 38px rgba(0,0,0,.34);
        border:1.5px solid rgba(255,255,255,.4);
        font-family:inherit;
      }
      #hotel-owner-alert.show{display:flex}
      #hotel-owner-alert.payment{
        background:linear-gradient(135deg,#991b1b,#dc2626);
        animation:hotelAlertPulse 1s infinite;
      }
      #hotel-owner-alert.order{
        background:linear-gradient(135deg,#92400e,#d97706);
      }
      #hotel-owner-alert .alert-icon{
        width:44px;
        height:44px;
        border-radius:50%;
        background:rgba(255,255,255,.2);
        display:grid;
        place-items:center;
        font-size:24px;
        flex:0 0 auto;
      }
      #hotel-owner-alert .alert-main{
        flex:1;
        min-width:0;
      }
      #hotel-owner-alert .alert-title{
        font-weight:900;
        font-size:15px;
        line-height:1.3;
      }
      #hotel-owner-alert .alert-sub{
        font-size:12px;
        opacity:.94;
        line-height:1.45;
        margin-top:2px;
      }
      #hotel-owner-alert .alert-action{
        font-weight:900;
        white-space:nowrap;
        font-size:13px;
      }
      @keyframes hotelAlertPulse{
        0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.35)}
        50%{box-shadow:0 0 0 8px rgba(220,38,38,0)}
      }
    `;

    document.head.appendChild(style);
  }

  function alertBoxBanao() {
    let box = document.getElementById('hotel-owner-alert');

    if (box) return box;

    alertStyleLagao();

    box = document.createElement('div');
    box.id = 'hotel-owner-alert';

    box.onclick = function () {
      const hotelId = window.HotelAPI.hotelId();

      location.href =
        '/hotellive/dashboard/orders.html?hotelId=' +
        encodeURIComponent(hotelId);
    };

    document.body.appendChild(box);
    return box;
  }

  function ghanti(paymentWali) {
    try {
      const AudioCtx =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioCtx) return;

      const ctx = new AudioCtx();

      const bajao = (frequency, delay) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();

        oscillator.connect(gain);
        gain.connect(ctx.destination);

        oscillator.frequency.value = frequency;
        gain.gain.value = 0.15;

        oscillator.start(ctx.currentTime + delay);
        oscillator.stop(ctx.currentTime + delay + 0.35);
      };

      bajao(880, 0);

      if (paymentWali) {
        bajao(1175, 0.42);
        bajao(880, 0.84);
      }
    } catch (e) {}

    if (navigator.vibrate) {
      navigator.vibrate(
        paymentWali
          ? [300, 120, 300, 120, 300]
          : [250, 120, 250]
      );
    }
  }

  function orderJagah(order) {
    if (!order) return '';

    if (order.orderType === 'table') {
      return 'Table ' + (order.tableNo || '');
    }

    if (order.orderType === 'delivery') {
      return 'Delivery order';
    }

    return 'Parcel order';
  }

  async function ownerAlertCheck() {
    const hotelId = window.HotelAPI.hotelId();

    if (!hotelId || !token() || alertLoading) return;

    alertLoading = true;

    try {
      const response =
        await call('GET', '/order/pending/' + hotelId);

      const orders = response.data || [];
      const pendingCount = response.count || 0;
      const claimCount = response.paymentClaimCount || 0;

      const claimOrder = orders.find(order =>
        order.status === 'payment-pending' &&
        order.paymentClaimStatus === 'claimed'
      );

      const nayaOrder = orders.find(order =>
        order.status === 'pending-approval'
      );

      const box = alertBoxBanao();

      // Orders aur Dashboard home par pehle se bada alert hai,
      // isliye wahan upar wala duplicate alert nahi dikhayenge
      if (ordersPage || dashboardHome) {
        box.className = '';
        box.style.display = 'none';
      } else if (claimCount > 0 && claimOrder) {
        box.className = 'show payment';
        box.style.display = 'flex';

        box.innerHTML = `
          <div class="alert-icon">🔔</div>
          <div class="alert-main">
            <div class="alert-title">
              Customer ne payment kar diya
            </div>
            <div class="alert-sub">
              ${orderJagah(claimOrder)} ·
              ${claimOrder.customer?.name || 'Customer'} ·
              ${window.HotelAPI.paisa(
                claimOrder.paymentClaimAmount ||
                claimOrder.totalAmount
              )}
              <br>
              Dabba sunkar payment confirm karein
            </div>
          </div>
          <div class="alert-action">Confirm ›</div>
        `;
      } else if (pendingCount > 0 && nayaOrder) {
        box.className = 'show order';
        box.style.display = 'flex';

        box.innerHTML = `
          <div class="alert-icon">⏳</div>
          <div class="alert-main">
            <div class="alert-title">
              Naya customer order aaya hai
            </div>
            <div class="alert-sub">
              ${orderJagah(nayaOrder)} ·
              ${nayaOrder.customer?.name || 'Customer'} ·
              ${window.HotelAPI.paisa(nayaOrder.totalAmount)}
              <br>
              Accept ya Reject karein
            </div>
          </div>
          <div class="alert-action">Dekhein ›</div>
        `;
      } else {
        box.className = '';
        box.style.display = 'none';
      }

      if (
        puranaClaimCount >= 0 &&
        claimCount > puranaClaimCount
      ) {
        ghanti(true);

        if (!ordersPage && !dashboardHome) {
          window.HotelAPI.toast(
            '🔔 Customer ne payment karne ko kaha hai'
          );
        }
      } else if (
        puranaPendingCount >= 0 &&
        pendingCount > puranaPendingCount &&
        claimCount === puranaClaimCount
      ) {
        ghanti(false);

        if (!ordersPage && !dashboardHome) {
          window.HotelAPI.toast(
            '🔔 Naya customer order aaya hai'
          );
        }
      }

      puranaPendingCount = pendingCount;
      puranaClaimCount = claimCount;
    } catch (e) {
      // Alert check fail ho to page ka kaam nahi rokna
    }

    alertLoading = false;
  }

  function alertShuru() {
    ownerAlertCheck();
    setInterval(ownerAlertCheck, 5000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', alertShuru);
  } else {
    alertShuru();
  }
})();