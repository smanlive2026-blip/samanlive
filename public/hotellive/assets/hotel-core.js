// LOCATION: public/hotellive/assets/hotel-core.js - V3 HOTEL SYSTEM - DHABA RESTAURANT HOTEL MODE CONFIG - FULL CODE
// Ek engine, teen alag experience:
// Dhaba = fast bill + charpai/table + parcel + udhaar
// Restaurant = table booking + waiter + kitchen + service
// Hotel = room + guest + check-in/out + banquet + restaurant
(function () {
  const API = '/api/hotel';

  const MODE_CONFIG = {
    dhaba: {
      mode: 'dhaba',
      icon: '🛖',
      name: 'Dhaba',
      tagline: 'Charpai pe baitho, desi khana khao',
      ownerTitle: 'Dhaba Dashboard',
      customerTitle: 'Dhaba',
      tableName: 'Charpai / Table',
      tableShort: 'Table',
      orderName: 'Order',
      billName: 'Bill',
      theme: {
        primary: '#b45309',
        dark: '#78350f',
        soft: '#fef3c7',
        background: '#fdf6ec',
        card: '#ffffff',
        text: '#292524',
        border: '#e7c9a9'
      },
      features: {
        table: true,
        parcel: true,
        delivery: true,
        tableBooking: false,
        waiting: false,
        waiter: false,
        rooms: false,
        banquet: false,
        roomService: false,
        housekeeping: false,
        stock: true,
        staff: true,
        udhaar: true
      },
      defaults: {
        approvalRequired: true,
        paymentTiming: 'both',
        serviceChargePercent: 0,
        tableBookingAdvance: 0
      },
      dashboardActions: [
        { key:'pos', icon:'🧾', label:'Naya Bill', page:'pos.html', desc:'Fast bill banao' },
        { key:'orders', icon:'📦', label:'Orders', page:'orders.html', desc:'Naye aur purane bill' },
        { key:'tables', icon:'🪑', label:'Charpai / Table', page:'tables.html', desc:'Khali-bhari jagah' },
        { key:'kitchen', icon:'👨‍🍳', label:'Kitchen KOT', page:'kitchen.html', desc:'Ban raha khana' },
        { key:'menu', icon:'🍽️', label:'Menu', page:'menu.html', desc:'Khana aur rate' },
        { key:'stock', icon:'📦', label:'Stock / Kharcha', page:'stock.html', desc:'Rashan aur kharcha' },
        { key:'staff', icon:'👥', label:'Staff', page:'staff.html', desc:'Haziri aur salary' },
        { key:'report', icon:'📊', label:'Hisaab', page:'reports.html', desc:'Bikri aur munafa' },
        { key:'reviews', icon:'⭐', label:'Reviews', page:'reviews.html', desc:'Customer rating' },
        { key:'settings', icon:'⚙️', label:'Settings', page:'settings.html', desc:'Dhaba setting' }
      ],
      bottomNav: [
        { key:'home', icon:'🏠', label:'Home', page:'index.html' },
        { key:'pos', icon:'🧾', label:'Bill', page:'pos.html' },
        { key:'tables', icon:'🪑', label:'Table', page:'tables.html' },
        { key:'menu', icon:'🍽️', label:'Menu', page:'menu.html' },
        { key:'report', icon:'📊', label:'Hisab', page:'reports.html' }
      ]
    },

    restaurant: {
      mode: 'restaurant',
      icon: '🍽️',
      name: 'Restaurant',
      tagline: 'Table booking, family dining aur fast service',
      ownerTitle: 'Restaurant Dashboard',
      customerTitle: 'Restaurant',
      tableName: 'Table',
      tableShort: 'Table',
      orderName: 'Order',
      billName: 'Bill',
      theme: {
        primary: '#ea580c',
        dark: '#7c2d12',
        soft: '#ffedd5',
        background: '#f8fafc',
        card: '#ffffff',
        text: '#1e293b',
        border: '#e2e8f0'
      },
      features: {
        table: true,
        parcel: true,
        delivery: true,
        tableBooking: true,
        waiting: true,
        waiter: true,
        rooms: false,
        banquet: false,
        roomService: false,
        housekeeping: false,
        stock: true,
        staff: true,
        udhaar: true
      },
      defaults: {
        approvalRequired: true,
        paymentTiming: 'both',
        serviceChargePercent: 0,
        tableBookingAdvance: 0
      },
      dashboardActions: [
        { key:'orders', icon:'📦', label:'Orders', page:'orders.html', desc:'New, aaj ke, purane bill' },
        { key:'booking', icon:'📅', label:'Table Booking', page:'tables.html', desc:'Booking aur waiting' },
        { key:'tables', icon:'🪑', label:'Table Map', page:'tables.html', desc:'AC / Family / Hall' },
        { key:'kitchen', icon:'👨‍🍳', label:'Kitchen KOT', page:'kitchen.html', desc:'Course-wise khana' },
        { key:'pos', icon:'🧾', label:'Counter Bill', page:'pos.html', desc:'Parcel aur counter bill' },
        { key:'menu', icon:'🍽️', label:'Menu', page:'menu.html', desc:'Dish, half/full, rate' },
        { key:'stock', icon:'📦', label:'Stock / Kharcha', page:'stock.html', desc:'Inventory aur kharcha' },
        { key:'staff', icon:'👥', label:'Staff / Waiter', page:'staff.html', desc:'Haziri aur salary' },
        { key:'report', icon:'📊', label:'Hisaab', page:'reports.html', desc:'Bikri aur munafa' },
        { key:'reviews', icon:'⭐', label:'Reviews', page:'reviews.html', desc:'Customer rating' },
        { key:'settings', icon:'⚙️', label:'Settings', page:'settings.html', desc:'Restaurant setting' }
      ],
      bottomNav: [
        { key:'home', icon:'🏠', label:'Home', page:'index.html' },
        { key:'booking', icon:'📅', label:'Booking', page:'tables.html' },
        { key:'pos', icon:'🧾', label:'Bill', page:'pos.html' },
        { key:'menu', icon:'🍽️', label:'Menu', page:'menu.html' },
        { key:'report', icon:'📊', label:'Hisab', page:'reports.html' }
      ]
    },

    hotel: {
      mode: 'hotel',
      icon: '🏨',
      name: 'Hotel',
      tagline: 'Room, guest, restaurant aur banquet ek jagah',
      ownerTitle: 'Hotel Dashboard',
      customerTitle: 'Hotel',
      tableName: 'Restaurant Table',
      tableShort: 'Table',
      orderName: 'Order',
      billName: 'Guest Bill',
      theme: {
        primary: '#d4af37',
        dark: '#111827',
        soft: '#fef3c7',
        background: '#111827',
        card: '#1f2937',
        text: '#f3f4f6',
        border: '#374151'
      },
      features: {
        table: true,
        parcel: true,
        delivery: true,
        tableBooking: true,
        waiting: true,
        waiter: true,
        rooms: true,
        banquet: true,
        roomService: true,
        housekeeping: true,
        stock: true,
        staff: true,
        udhaar: true
      },
      defaults: {
        approvalRequired: true,
        paymentTiming: 'both',
        serviceChargePercent: 0,
        tableBookingAdvance: 0
      },
      dashboardActions: [
        { key:'rooms', icon:'🛏️', label:'Rooms', page:'rooms.html', desc:'Khali, bhara, safai' },
        { key:'guest', icon:'🧳', label:'Guest / Check-in', page:'rooms.html', desc:'Aane-jane wale guest' },
        { key:'orders', icon:'📦', label:'Food Orders', page:'orders.html', desc:'Restaurant aur room service' },
        { key:'booking', icon:'📅', label:'Table Booking', page:'tables.html', desc:'Restaurant booking' },
        { key:'banquet', icon:'🎉', label:'Banquet / Party', page:'banquet.html', desc:'Party booking' },
        { key:'tables', icon:'🪑', label:'Restaurant Table', page:'tables.html', desc:'Table map' },
        { key:'kitchen', icon:'👨‍🍳', label:'Kitchen KOT', page:'kitchen.html', desc:'Ban raha khana' },
        { key:'pos', icon:'🧾', label:'Counter Bill', page:'pos.html', desc:'Parcel aur counter bill' },
        { key:'menu', icon:'🍽️', label:'Menu', page:'menu.html', desc:'Dish aur rate' },
        { key:'stock', icon:'📦', label:'Stock / Kharcha', page:'stock.html', desc:'Inventory aur kharcha' },
        { key:'staff', icon:'👥', label:'Staff', page:'staff.html', desc:'Haziri aur salary' },
        { key:'report', icon:'📊', label:'Hisaab', page:'reports.html', desc:'Room + khana bikri' },
        { key:'reviews', icon:'⭐', label:'Reviews', page:'reviews.html', desc:'Guest rating' },
        { key:'settings', icon:'⚙️', label:'Settings', page:'settings.html', desc:'Hotel setting' }
      ],
      bottomNav: [
        { key:'home', icon:'🏠', label:'Home', page:'index.html' },
        { key:'rooms', icon:'🛏️', label:'Rooms', page:'rooms.html' },
        { key:'orders', icon:'📦', label:'Orders', page:'orders.html' },
        { key:'pos', icon:'🧾', label:'Bill', page:'pos.html' },
        { key:'report', icon:'📊', label:'Hisab', page:'reports.html' }
      ]
    }
  };

  function cookieToken() {
    const part = document.cookie
      .split(';')
      .map(x => x.trim())
      .find(x => x.startsWith('SL_TOKEN='));

    return part ? decodeURIComponent(part.slice(9)) : '';
  }

  function token() {
    try {
      if (window.AuthCore && window.AuthCore.getToken) {
        const authToken = window.AuthCore.getToken() || '';
        if (authToken) return authToken;
      }
    } catch (e) {}

    return localStorage.getItem('userToken') ||
      localStorage.getItem('TOKEN') ||
      localStorage.getItem('token') ||
      cookieToken() ||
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

  function modeSaaf(mode) {
    return MODE_CONFIG[mode] ? mode : 'dhaba';
  }

  window.HotelAPI = {
    get: p => call('GET', p),
    post: (p, b) => call('POST', p, b),
    put: (p, b) => call('PUT', p, b),
    patch: (p, b) => call('PATCH', p, b || {}),
    del: p => call('DELETE', p),

    setHotelId(id) {
      if (id) localStorage.setItem('hotelId', id);
    },

    hotelId() {
      return new URLSearchParams(location.search).get('hotelId') ||
        localStorage.getItem('hotelId') ||
        '';
    },

    // Hotel ka data milte hi ye call karo
    // Isse mode yaad rahega aur page ka look badal jayega
    setHotel(hotel) {
      if (!hotel) return null;

      const mode = modeSaaf(hotel.mode);
      const hotelId = hotel._id || hotel.id || this.hotelId();

      if (hotelId) {
        this.setHotelId(hotelId);
        localStorage.setItem('hotelMode_' + hotelId, mode);
      }

      localStorage.setItem('hotelMode', mode);
      this.applyMode(mode);
      return this.config(mode);
    },

    setMode(mode) {
      const finalMode = modeSaaf(mode);
      const hotelId = this.hotelId();

      localStorage.setItem('hotelMode', finalMode);
      if (hotelId) {
        localStorage.setItem('hotelMode_' + hotelId, finalMode);
      }

      this.applyMode(finalMode);
      return this.config(finalMode);
    },

    mode() {
      const hotelId = this.hotelId();

      return modeSaaf(
        (hotelId && localStorage.getItem('hotelMode_' + hotelId)) ||
        localStorage.getItem('hotelMode') ||
        'dhaba'
      );
    },

    config(mode) {
      return MODE_CONFIG[modeSaaf(mode || this.mode())];
    },

    modeConfig: MODE_CONFIG,

    feature(name, hotel) {
      const config = this.config(hotel?.mode);

      // Hotel ke apne feature setting ko pehle maano
      if (hotel?.features && hotel.features[name] !== undefined) {
        return !!hotel.features[name];
      }

      return !!config.features[name];
    },

    applyMode(mode) {
      const config = this.config(mode);
      const body = document.body;

      if (!body) return config;

      body.classList.remove(
        'dhaba', 'restaurant', 'hotel',
        'mode-dhaba', 'mode-restaurant', 'mode-hotel'
      );

      body.classList.add(config.mode, 'mode-' + config.mode);
      body.dataset.hotelMode = config.mode;

      const theme = config.theme;
      body.style.setProperty('--hotel-primary', theme.primary);
      body.style.setProperty('--hotel-dark', theme.dark);
      body.style.setProperty('--hotel-soft', theme.soft);
      body.style.setProperty('--hotel-background', theme.background);
      body.style.setProperty('--hotel-card', theme.card);
      body.style.setProperty('--hotel-text', theme.text);
      body.style.setProperty('--hotel-border', theme.border);

      return config;
    },

    dashboardActions(hotel) {
      const config = this.config(hotel?.mode);

      return config.dashboardActions.filter(action => {
        if (action.key === 'rooms' || action.key === 'guest') {
          return this.feature('rooms', hotel);
        }
        if (action.key === 'banquet') {
          return this.feature('banquet', hotel);
        }
        if (action.key === 'booking') {
          return this.feature('tableBooking', hotel);
        }
        return true;
      });
    },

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
      t.className = 'hotel-toast show' + (galat ? ' galat' : '');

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

    bottomNav(active, hotel) {
      const config = this.config(hotel?.mode);
      const hotelId = this.hotelId();
      const q = '?hotelId=' + encodeURIComponent(hotelId);

      const item = nav =>
        `<a href="/hotellive/dashboard/${nav.page}${q}"
          class="${active === nav.key ? 'active' : ''}">
          <span>${nav.icon}</span>${nav.label}
        </a>`;

      return `<nav class="hotel-bottom-nav mode-${config.mode}">
        ${config.bottomNav.map(item).join('')}
      </nav>`;
    }
  };

  // Page khulte hi purana mode look laga do
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.HotelAPI.applyMode();
    });
  } else {
    window.HotelAPI.applyMode();
  }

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
        position:fixed;left:10px;right:10px;top:10px;z-index:9999;
        max-width:760px;margin:auto;display:none;align-items:center;gap:11px;
        padding:13px 14px;border-radius:16px;color:#fff;cursor:pointer;
        box-shadow:0 16px 38px rgba(0,0,0,.34);
        border:1.5px solid rgba(255,255,255,.4);font-family:inherit;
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
        width:44px;height:44px;border-radius:50%;
        background:rgba(255,255,255,.2);display:grid;
        place-items:center;font-size:24px;flex:0 0 auto;
      }
      #hotel-owner-alert .alert-main{flex:1;min-width:0}
      #hotel-owner-alert .alert-title{
        font-weight:900;font-size:15px;line-height:1.3;
      }
      #hotel-owner-alert .alert-sub{
        font-size:12px;opacity:.94;line-height:1.45;margin-top:2px;
      }
      #hotel-owner-alert .alert-action{
        font-weight:900;white-space:nowrap;font-size:13px;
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
      location.href =
        '/hotellive/dashboard/orders.html?hotelId=' +
        encodeURIComponent(window.HotelAPI.hotelId());
    };

    document.body.appendChild(box);
    return box;
  }

  function ghanti(paymentWali) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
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
      return window.HotelAPI.config().tableShort + ' ' + (order.tableNo || '');
    }
    if (order.orderType === 'delivery') return 'Delivery order';
    if (order.orderType === 'room') return 'Room ' + (order.roomNo || '');
    return 'Parcel order';
  }

  async function ownerAlertCheck() {
    const hotelId = window.HotelAPI.hotelId();
    if (!hotelId || !token() || alertLoading) return;

    alertLoading = true;

    try {
      const response = await call('GET', '/order/pending/' + hotelId);
      const orders = response.data || [];
      const pendingCount = response.count || 0;
      const claimCount = response.paymentClaimCount || 0;

      const claimOrder = orders.find(order =>
        ['payment-pending', 'bill-bana'].includes(order.status) &&
        order.paymentClaimStatus === 'claimed'
      );

      const nayaOrder = orders.find(order =>
        order.status === 'pending-approval'
      );

      const box = alertBoxBanao();

      if (ordersPage || dashboardHome) {
        box.className = '';
        box.style.display = 'none';
      } else if (claimCount > 0 && claimOrder) {
        box.className = 'show payment';
        box.style.display = 'flex';
        box.innerHTML = `
          <div class="alert-icon">🔔</div>
          <div class="alert-main">
            <div class="alert-title">Customer ne payment kar diya</div>
            <div class="alert-sub">
              ${orderJagah(claimOrder)} ·
              ${claimOrder.customer?.name || 'Customer'} ·
              ${window.HotelAPI.paisa(
                claimOrder.paymentClaimAmount || claimOrder.totalAmount
              )}
              <br>Dabba sunkar payment confirm karein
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
            <div class="alert-title">Naya customer order aaya hai</div>
            <div class="alert-sub">
              ${orderJagah(nayaOrder)} ·
              ${nayaOrder.customer?.name || 'Customer'} ·
              ${window.HotelAPI.paisa(nayaOrder.totalAmount)}
              <br>Accept ya Reject karein
            </div>
          </div>
          <div class="alert-action">Dekhein ›</div>
        `;
      } else {
        box.className = '';
        box.style.display = 'none';
      }

      if (puranaClaimCount >= 0 && claimCount > puranaClaimCount) {
        ghanti(true);
        if (!ordersPage && !dashboardHome) {
          window.HotelAPI.toast('🔔 Customer ne payment karne ko kaha hai');
        }
      } else if (
        puranaPendingCount >= 0 &&
        pendingCount > puranaPendingCount &&
        claimCount === puranaClaimCount
      ) {
        ghanti(false);
        if (!ordersPage && !dashboardHome) {
          window.HotelAPI.toast('🔔 Naya customer order aaya hai');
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