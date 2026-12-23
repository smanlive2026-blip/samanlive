// LOCATION: public/hotellive/assets/hotel-core.js - V1 HOTEL SYSTEM - COMMON API - FULL CODE
// Har hotel page me sabse pehle ye file lagana
(function(){
  const API = '/api/hotel';

  function token(){
    return localStorage.getItem('userToken') || localStorage.getItem('TOKEN')
        || localStorage.getItem('token') || '';
  }
  async function call(method, path, body){
    const res = await fetch(API + path, {
      method,
      headers:{ 'Content-Type':'application/json',
                'Authorization':'Bearer ' + token() },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(()=>({}));
    if (!res.ok || data.success === false)
      throw new Error(data.error || 'Kuch gadbad ho gayi');
    return data;
  }

  window.HotelAPI = {
    get:  p => call('GET', p),
    post: (p,b) => call('POST', p, b),
    put:  (p,b) => call('PUT', p, b),
    patch:(p,b) => call('PATCH', p, b || {}),
    del:  p => call('DELETE', p),

    // Kaunsa hotel khula hai, yaad rakho
    setHotelId: id => localStorage.setItem('hotelId', id),
    hotelId: () => new URLSearchParams(location.search).get('hotelId')
                || localStorage.getItem('hotelId') || '',

    paisa: n => '₹' + Number(n || 0).toLocaleString('en-IN'),
    aaj: () => new Date().toISOString().slice(0,10),
    mahina: () => new Date().toISOString().slice(0,7),

    toast(msg, galat){
      let t = document.getElementById('hotel-toast');
      if (!t){ t = document.createElement('div'); t.id = 'hotel-toast';
               document.body.appendChild(t); }
      t.textContent = msg;
      t.className = 'hotel-toast show' + (galat ? ' galat' : '');
      setTimeout(()=> t.className = 'hotel-toast', 2600);
    },
    loading(on){
      let l = document.getElementById('hotel-loading');
      if (!l){ l = document.createElement('div'); l.id = 'hotel-loading';
               l.innerHTML = '<div class="ghumta"></div>'; document.body.appendChild(l); }
      l.style.display = on ? 'flex' : 'none';
    },
    // Login nahi hai toh bhej do
    loginCheck(){
      if (!token()){ location.href = '/profile.html'; return false; }
      return true;
    },
    // Neeche wala menu, har dashboard page me
    bottomNav(active){
      const hotelId = this.hotelId();
      const q = '?hotelId=' + hotelId;
      const item = (key, icon, naam, page) =>
        `<a href="/hotellive/dashboard/${page}${q}" class="${active===key?'active':''}">
           <span>${icon}</span>${naam}</a>`;
      return `<nav class="hotel-bottom-nav">
        ${item('home','🏠','Home','index.html')}
        ${item('pos','🧾','Bill','pos.html')}
        ${item('tables','🪑','Table','tables.html')}
        ${item('menu','🍽️','Menu','menu.html')}
        ${item('report','📊','Hisab','reports.html')}
      </nav>`;
    }
  };
})();