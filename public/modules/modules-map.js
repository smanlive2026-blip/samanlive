// LOCATION: public/modules/modules-map.js - V1 - SAB MODULE KI LIST - FULL CODE
// Naya module banana ho to MODULES me ek line jod do, page apne aap dikha dega.
// status: 'live' = chal raha hai, 'jald' = ban raha hai, 'band' = chhupa rahega
// popular: naya banda aaye to kitna upar dikhe, zyada number = zyada upar

window.MODULE_CATEGORIES = [
  { id:'roz',     name:'Roz Ka Saman', icon:'🛒', color:'#10b981' },
  { id:'khana',   name:'Khana Peena',  icon:'🍽️', color:'#ef4444' },
  { id:'sehat',   name:'Sehat',        icon:'🏥', color:'#06b6d4' },
  { id:'service', name:'Service',      icon:'🛠️', color:'#f97316' },
  { id:'safar',   name:'Safar',        icon:'🚗', color:'#f59e0b' },
  { id:'ghar',    name:'Ghar',         icon:'🏠', color:'#8b5cf6' },
  { id:'kaam',    name:'Kaam Padhai',  icon:'💼', color:'#3b82f6' },
  { id:'paisa',   name:'Paisa Bill',   icon:'💰', color:'#16a34a' }
];

window.MODULES = [
  // ---------- ROZ KA SAMAN ----------
  { id:'local-market', name:'Local Market', icon:'🛒', color:'#10b981', category:'roz',
    link:'/nearby-shops.html', businessLink:'/business.html', status:'live', popular:100,
    tagline:'Paas ki dukaan se saman', keywords:'kirana dukaan saman grocery shop bazaar' },
  { id:'kirana', name:'Kirana', icon:'🧺', color:'#059669', category:'roz',
    link:'/nearby-shops.html?type=kirana', status:'live', popular:88,
    tagline:'Atta, chawal, dal, tel', keywords:'atta chawal dal tel masala grocery' },
  { id:'sabji', name:'Sabji Phal', icon:'🥬', color:'#22c55e', category:'roz',
    link:'/nearby-shops.html?type=sabji', status:'live', popular:82,
    tagline:'Taazi sabji aur phal', keywords:'sabji phal fruit vegetable aloo tamatar' },
  { id:'dairy', name:'Dairy', icon:'🥛', color:'#0ea5e9', category:'roz',
    link:'/nearby-shops.html?type=dairy', status:'live', popular:80,
    tagline:'Doodh, dahi, paneer', keywords:'doodh dahi paneer makkhan milk' },
  { id:'kapde', name:'Kapde', icon:'👕', color:'#ec4899', category:'roz',
    link:'/nearby-shops.html?type=cloth', status:'live', popular:70,
    tagline:'Kapde, saree, jute', keywords:'kapda saree suit jute chappal fashion' },
  { id:'mobile-shop', name:'Mobile Dukaan', icon:'📱', color:'#6366f1', category:'roz',
    link:'/nearby-shops.html?type=mobile', status:'live', popular:68,
    tagline:'Mobile aur saman', keywords:'mobile phone charger cover recharge' },

  // ---------- KHANA PEENA ----------
  { id:'khana', name:'Khana', icon:'🍽️', color:'#ef4444', category:'khana',
    link:'/hotellive/', businessLink:'/hotellive/create.html', status:'live', popular:96,
    tagline:'Dhaba, restaurant, hotel', keywords:'khana dhaba restaurant hotel roti sabji order' },
  { id:'hotel-room', name:'Hotel Room', icon:'🛏️', color:'#b45309', category:'khana',
    link:'/hotellive/', businessLink:'/hotellive/create.html', status:'live', popular:64,
    tagline:'Room book karo', keywords:'hotel room rukna thaharna booking' },
  { id:'tiffin', name:'Tiffin', icon:'🍱', color:'#f97316', category:'khana',
    link:'/service/?type=tiffin-service', businessLink:'/service/create.html',
    status:'live', popular:58,
    tagline:'Ghar jaisa khana roz', keywords:'tiffin khana mess dabba' },
  { id:'halwai', name:'Mithaas', icon:'🍬', color:'#eab308', category:'khana',
    link:'/nearby-shops.html?type=halwai', status:'live', popular:55,
    tagline:'Mithai aur namkeen', keywords:'mithai halwai laddu jalebi namkeen' },

  // ---------- SEHAT ----------
  { id:'sehat', name:'SehatLive', icon:'🏥', color:'#06b6d4', category:'sehat',
    link:'/hospital/', businessLink:'/hospital/business.html', status:'live', popular:94,
    tagline:'Hospital, doctor, dawai', keywords:'hospital doctor ilaj sehat bimar' },
  { id:'doctor', name:'Doctor', icon:'👨‍⚕️', color:'#0891b2', category:'sehat',
    link:'/hospital/search.html?type=doctor', status:'live', popular:78,
    tagline:'Appointment book karo', keywords:'doctor appointment dikhana checkup' },
  { id:'dawai', name:'Dawai', icon:'💊', color:'#16a34a', category:'sehat',
    link:'/hospital/pharmacy.html', status:'live', popular:76,
    tagline:'Dawai ghar mangao', keywords:'dawai medicine pharmacy medical goli' },
  { id:'lab-test', name:'Lab Test', icon:'🧪', color:'#7c3aed', category:'sehat',
    link:'/hospital/lab.html', status:'live', popular:60,
    tagline:'Khoon, sugar, test', keywords:'lab test khoon sugar report janch' },
  { id:'ambulance', name:'Ambulance', icon:'🚑', color:'#dc2626', category:'sehat',
    link:'/hospital/ambulance.html', status:'live', popular:52,
    tagline:'Turant ambulance bulao', keywords:'ambulance emergency turant hospital le jao' },
  { id:'blood', name:'Blood Bank', icon:'🩸', color:'#be123c', category:'sehat',
    link:'/hospital/blood.html', status:'live', popular:48,
    tagline:'Khoon chahiye to yahan', keywords:'blood khoon bank donor' },

  // ---------- SERVICE ----------
  { id:'service', name:'Service', icon:'🛠️', color:'#f97316', category:'service',
    link:'/service/', businessLink:'/service/create.html', status:'live', popular:92,
    tagline:'Plumber, mistri, salon, mechanic', keywords:'service karigar mistri kaam wala bulao' },
  { id:'plumber', name:'Plumber', icon:'🔧', color:'#0284c7', category:'service',
    link:'/service/?category=ghar&type=plumber', businessLink:'/service/create.html',
    status:'live', popular:74,
    tagline:'Nal, tanki, leakage', keywords:'plumber nal tanki pani leakage bathroom' },
  { id:'electrician', name:'Electrician', icon:'⚡', color:'#eab308', category:'service',
    link:'/service/?category=ghar&type=electrician', businessLink:'/service/create.html',
    status:'live', popular:72,
    tagline:'Bijli, pankha, wiring', keywords:'electrician bijli pankha light wiring mistri' },
  { id:'salon', name:'Salon', icon:'💇', color:'#ec4899', category:'service',
    link:'/service/?category=sundarta&type=salon-ladko-ka', businessLink:'/service/create.html',
    status:'live', popular:66,
    tagline:'Baal, dadhi, parlour', keywords:'salon baal dadhi parlour beauty cutting' },
  { id:'mechanic', name:'Mechanic', icon:'🚗', color:'#64748b', category:'service',
    link:'/service/?category=gaadi', businessLink:'/service/create.html',
    status:'live', popular:62,
    tagline:'Gaadi, bike thik karo', keywords:'mechanic gaadi bike car repair puncture' },
  { id:'mistri', name:'Mistri Mazdoor', icon:'👷', color:'#a16207', category:'service',
    link:'/service/?category=anya', businessLink:'/service/create.html',
    status:'live', popular:59,
    tagline:'Raj mistri, mazdoor, badhai', keywords:'mistri mazdoor labour badhai carpenter makan' },

  // ---------- SAFAR ----------
  { id:'riding', name:'Riding', icon:'🏍️', color:'#f59e0b', category:'safar',
    link:'/riding/', businessLink:'/riding/create.html', status:'jald', popular:90,
    tagline:'Bike, auto, car bulao', keywords:'riding bike auto car taxi sawari jana' },
  { id:'traveling', name:'Traveling', icon:'🧳', color:'#0ea5e9', category:'safar',
    link:'/travel/', businessLink:'/travel/create.html', status:'jald', popular:84,
    tagline:'Bus, train, tour package', keywords:'travel yatra bus train tour ghumna ticket' },
  { id:'courier', name:'Courier', icon:'📦', color:'#475569', category:'safar',
    link:'/service/?category=office&type=courier', businessLink:'/service/create.html',
    status:'live', popular:50,
    tagline:'Saman bhejo kahin bhi', keywords:'courier parcel saman bhejna delivery' },

  // ---------- GHAR ----------
  { id:'myhome', name:'My Home', icon:'🏠', color:'#8b5cf6', category:'ghar',
    link:'/myhome/', businessLink:'/myhome/business.html', status:'live', popular:86,
    tagline:'Room, ghar kiraye par', keywords:'room ghar kiraya pg makan rent' },
  { id:'property', name:'Property', icon:'🏡', color:'#7c3aed', category:'ghar',
    link:'/property/', businessLink:'/property/create.html', status:'jald', popular:57,
    tagline:'Plot, makan kharido becho', keywords:'property plot makan jameen kharidna bechna' },
  { id:'rental', name:'Kiraya Saman', icon:'🔑', color:'#14b8a6', category:'ghar',
    link:'/service/?category=rental', businessLink:'/service/create.html',
    status:'live', popular:46,
    tagline:'Tent, generator, gaadi kiraya', keywords:'rental kiraya tent generator bartan' },

  // ---------- KAAM PADHAI ----------
  { id:'jobs', name:'Jobs', icon:'💼', color:'#3b82f6', category:'kaam',
    link:'/jobs/', businessLink:'/jobs/create.html', status:'jald', popular:81,
    tagline:'Naukri dhundo, kaam do', keywords:'job naukri kaam rozgar vacancy' },
  { id:'coaching', name:'Coaching', icon:'📚', color:'#2563eb', category:'kaam',
    link:'/service/?category=padhai&type=coaching', businessLink:'/service/create.html',
    status:'live', popular:54,
    tagline:'Padhai, tuition, computer', keywords:'coaching tuition padhai computer class school' },
  { id:'csc', name:'CSC Jan Seva', icon:'🏦', color:'#0f172a', category:'kaam',
    link:'/service/?category=office&type=csc-jan-seva', businessLink:'/service/create.html',
    status:'live', popular:63,
    tagline:'Form, aadhar, sarkari kaam', keywords:'csc form aadhar pan sarkari jan seva' },

  // ---------- PAISA BILL ----------
  { id:'wallet', name:'Wallet', icon:'💰', color:'#16a34a', category:'paisa',
    link:'/shop-templates/common/wallet/wallet.html', status:'live', popular:65,
    tagline:'Balance aur hisaab', keywords:'wallet paisa balance' },
  { id:'my-bills', name:'My Bills', icon:'🧾', color:'#d97706', category:'paisa',
    link:'/profile/bills.html', status:'live', popular:61,
    tagline:'Saare bill ek jagah', keywords:'bill hisaab payment baki' },
  { id:'recharge-bill', name:'Recharge Bill', icon:'📲', color:'#0891b2', category:'paisa',
    link:'/recharge/', status:'jald', popular:77,
    tagline:'Mobile recharge, bijli bill', keywords:'recharge bill bijli mobile dth payment' }
];

// ---------- Madad wale function ----------
window.moduleDhundo = function(id){
  return window.MODULES.find(function(m){ return m.id === id; }) || null;
};

window.moduleCategoryDhundo = function(id){
  return window.MODULE_CATEGORIES.find(function(c){ return c.id === id; }) || null;
};

// Customer ko dikhane wale: live pehle, phir jald wale, band wale nahi
window.moduleList = function(categoryId){
  return window.MODULES
    .filter(function(m){
      return m.status !== 'band' &&
        (!categoryId || categoryId === 'sab' || m.category === categoryId);
    })
    .sort(function(a, b){
      if(a.status !== b.status) return a.status === 'live' ? -1 : 1;
      return (b.popular || 0) - (a.popular || 0);
    });
};

// Naam, tagline ya Hindi shabd se dhundo: "nal" likhe to Plumber mile
window.moduleKhojo = function(shabd){
  shabd = String(shabd || '').toLowerCase().trim();
  if(!shabd) return window.moduleList('sab');
  return window.moduleList('sab').filter(function(m){
    return (m.name + ' ' + m.tagline + ' ' + (m.keywords || ''))
      .toLowerCase().includes(shabd);
  });
};

// Main app ke 8 button: 4 pakke + bande ke sabse zyada khulne wale
// pasand = server se aayi list, jaise ['khana','plumber','dawai']
window.moduleMainAppWale = function(pasand){
  const pakke = ['local-market', 'khana', 'sehat', 'service'];
  const chune = pakke.slice();
  (pasand || []).forEach(function(id){
    const m = window.moduleDhundo(id);
    if(m && m.status === 'live' && !chune.includes(id) && chune.length < 8)
      chune.push(id);
  });
  window.moduleList('sab').forEach(function(m){
    if(m.status === 'live' && !chune.includes(m.id) && chune.length < 8)
      chune.push(m.id);
  });
  return chune.map(window.moduleDhundo).filter(Boolean);
};

console.log('Total Module:', window.MODULES.length,
  '| Live:', window.MODULES.filter(m => m.status === 'live').length,
  '| Jald:', window.MODULES.filter(m => m.status === 'jald').length);