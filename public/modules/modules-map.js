// LOCATION: public/modules/modules-map.js - V2 - EXPLORE MODULES - FULL CODE
// Explore lists platform modules only. Shops belong to Local Market
// and are intentionally not included here.
// Each module appears exactly once. Sub-services (plumber, salon, etc.)
// live inside the Services module, not as separate Explore entries.
// status: 'live' | 'coming-soon' | 'hidden'
// priority: lower number appears first for new users.

window.EXPLORE_CATEGORIES = [
  { id: 'food',      name: 'Food',          icon: '🍽️', color: '#ef4444' },
  { id: 'services',  name: 'Home Services', icon: '🛠️', color: '#f97316' },
  { id: 'housing',   name: 'Housing',       icon: '🏠', color: '#8b5cf6' },
  { id: 'transport', name: 'Transport',     icon: '🏍️', color: '#f59e0b' },
  { id: 'travel',    name: 'Travel',        icon: '🧳', color: '#0ea5e9' },
  { id: 'careers',   name: 'Careers',       icon: '💼', color: '#3b82f6' },
  { id: 'finance',   name: 'Finance',       icon: '💰', color: '#16a34a' }
];

window.EXPLORE_MODULES = [
  {
    id: 'food',
    name: 'Food',
    icon: '🍽️',
    color: '#ef4444',
    category: 'food',
    link: '/hotellive/',
    businessLink: '/hotellive/create.html',
    status: 'live',
    priority: 1,
    description: 'Restaurants, dhabas and hotels near you',
    keywords: 'food restaurant dhaba hotel khana order dining'
  },
  {
    id: 'services',
    name: 'Services',
    icon: '🛠️',
    color: '#f97316',
    category: 'services',
    link: '/service/',
    businessLink: '/service/create.html',
    status: 'live',
    priority: 2,
    description: 'Plumbers, electricians, salons and more',
    keywords: 'service plumber electrician salon mechanic mistri repair home'
  },
  {
    id: 'my-home',
    name: 'My Home',
    icon: '🏠',
    color: '#8b5cf6',
    category: 'housing',
    link: '/myhome/',
    businessLink: '/myhome/business.html',
    status: 'live',
    priority: 3,
    description: 'Rooms and homes available for rent',
    keywords: 'room home rent pg housing kiraya makan'
  },
  {
    id: 'wallet',
    name: 'Wallet',
    icon: '💰',
    color: '#16a34a',
    category: 'finance',
    link: '/shop-templates/common/wallet/wallet.html',
    status: 'live',
    priority: 4,
    description: 'Balance and transaction history',
    keywords: 'wallet balance money payment history'
  },
  {
    id: 'my-bills',
    name: 'My Bills',
    icon: '🧾',
    color: '#d97706',
    category: 'finance',
    link: '/profile/bills.html',
    status: 'live',
    priority: 5,
    description: 'All your bills in one place',
    keywords: 'bills invoice payment due history'
  },
  {
    id: 'riding',
    name: 'Riding',
    icon: '🏍️',
    color: '#f59e0b',
    category: 'transport',
    link: '/riding/',
    businessLink: '/riding/create.html',
    status: 'coming-soon',
    priority: 6,
    description: 'Book a bike, auto or cab',
    keywords: 'ride bike auto cab taxi transport travel'
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: '🧳',
    color: '#0ea5e9',
    category: 'travel',
    link: '/travel/',
    businessLink: '/travel/create.html',
    status: 'coming-soon',
    priority: 7,
    description: 'Bus tickets and tour packages',
    keywords: 'travel bus ticket tour trip journey'
  },
  {
    id: 'jobs',
    name: 'Jobs',
    icon: '💼',
    color: '#3b82f6',
    category: 'careers',
    link: '/jobs/',
    businessLink: '/jobs/create.html',
    status: 'coming-soon',
    priority: 8,
    description: 'Find work or hire people near you',
    keywords: 'jobs work naukri hiring vacancy career'
  }
];

// ---------- Helpers ----------

window.getExploreModule = function (id) {
  return window.EXPLORE_MODULES.find(function (m) { return m.id === id; }) || null;
};

window.getExploreCategory = function (id) {
  return window.EXPLORE_CATEGORIES.find(function (c) { return c.id === id; }) || null;
};

// Visible modules, live first, then by priority.
window.getExploreModules = function (categoryId) {
  return window.EXPLORE_MODULES
    .filter(function (m) {
      return m.status !== 'hidden' &&
        (!categoryId || categoryId === 'all' || m.category === categoryId);
    })
    .sort(function (a, b) {
      if (a.status !== b.status) return a.status === 'live' ? -1 : 1;
      return (a.priority || 99) - (b.priority || 99);
    });
};

window.searchExploreModules = function (query) {
  query = String(query || '').toLowerCase().trim();
  if (!query) return window.getExploreModules('all');
  return window.getExploreModules('all').filter(function (m) {
    return (m.name + ' ' + m.description + ' ' + (m.keywords || ''))
      .toLowerCase().includes(query);
  });
};

// Recommended row: the user's most-used modules first,
// filled with live modules by priority for new users.
window.getRecommendedModules = function (preferredIds, limit) {
  limit = limit || 4;
  var selected = [];
  (preferredIds || []).forEach(function (id) {
    var m = window.getExploreModule(id);
    if (m && m.status === 'live' && selected.indexOf(m) === -1 && selected.length < limit)
      selected.push(m);
  });
  window.getExploreModules('all').forEach(function (m) {
    if (m.status === 'live' && selected.indexOf(m) === -1 && selected.length < limit)
      selected.push(m);
  });
  return selected;
};

console.log('Explore modules:', window.EXPLORE_MODULES.length,
  '| Live:', window.EXPLORE_MODULES.filter(function (m) { return m.status === 'live'; }).length,
  '| Coming soon:', window.EXPLORE_MODULES.filter(function (m) { return m.status === 'coming-soon'; }).length);