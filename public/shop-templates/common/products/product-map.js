// LOCATION: public/shop-templates/common/product/product-map.js
// V1 - 30 SIRF PRODUCT BECHNE WALI DUKAAN KI ALAG PEHCHAN - FULL CODE
// Dashboard ek hoga, par ye map har dukaan ko alag dikhayega

window.PRODUCT_SHOPS = {

  /* ---------- ROZ KA SAMAN ---------- */
  kirana: { group:'roz', name:'Kirana Shop', icon:'🛒', color:'#16a34a', soft:'#f0fdf4',
    tagline:'Roz ka saman, sahi daam', productLabel:'Kirana Saman',
    units:['piece','kg','gram','litre','packet'],
    productFields:['Company','Wazan','Expiry Date'],
    categories:['Aata Chawal','Dal','Tel Ghee','Masala','Chai Cheeni','Namkeen','Safai'],
    stats:['Aaj Ke Order','Aaj Ki Bikri','Stock Khatam Hone Wala','Udhaar Baki'] },

  patanjali: { group:'roz', name:'Patanjali Store', icon:'🌿', color:'#15803d', soft:'#f0fdf4',
    tagline:'Ayurvedic saman', productLabel:'Patanjali Product',
    units:['piece','packet','bottle'],
    productFields:['Company','Wazan','Expiry Date','Kis Kaam Ka Hai'],
    categories:['Dawai','Khana','Tel','Sabun Shampoo','Juice'],
    stats:['Aaj Ke Order','Aaj Ki Bikri','Expiry Paas Hai','Udhaar Baki'] },

  'grocery-sweet': { group:'roz', name:'Grocery & Sweet', icon:'🍬', color:'#db2777', soft:'#fdf2f8',
    tagline:'Mithaas aur roz ka saman', productLabel:'Mithai & Grocery',
    units:['kg','piece','packet','dabba'],
    productFields:['Wazan','Ghee / Tel','Kitne Din Chalega'],
    categories:['Mithai','Namkeen','Dry Fruit','Grocery'],
    stats:['Aaj Ke Order','Mithai Biki','Aaj Ki Bikri','Udhaar Baki'] },

  pansari: { group:'roz', name:'Pansari Shop', icon:'🌶️', color:'#b45309', soft:'#fffbeb',
    tagline:'Masale aur jadi booti', productLabel:'Masale',
    units:['gram','kg','packet'],
    productFields:['Wazan','Pisa / Sabut','Expiry Date'],
    categories:['Masala','Jadi Booti','Dry Fruit','Pooja Saman'],
    stats:['Aaj Ke Order','Aaj Ki Bikri','Stock Kam Hai','Udhaar Baki'] },

  /* ---------- KHANA PEENA ---------- */
  sabji: { group:'khana', name:'Sabji Wala', icon:'🥬', color:'#16a34a', soft:'#f0fdf4',
    tagline:'Aaj ki taza sabji', productLabel:'Sabjiyan',
    units:['kg','gram','piece','gaddi'],
    productFields:['Aaj Ka Bhaav','Taza Hai Ya Kal Ki'],
    categories:['Hari Sabji','Aalu Pyaaz','Mirch Nimbu','Fal'],
    stats:['Aaj Ka Bhaav Badla','Aaj Biki','Bachi Sabji','Udhaar Baki'] },

  fruit: { group:'khana', name:'Fruit Shop', icon:'🍎', color:'#dc2626', soft:'#fef2f2',
    tagline:'Taze fal, sahi daam', productLabel:'Fal',
    units:['kg','dozen','piece','peti'],
    productFields:['Kahan Se Aaya','Paka Hai Ya Kaccha'],
    categories:['Seb Kela','Aam','Angoor','Mausami Fal','Dry Fruit'],
    stats:['Aaj Ke Order','Fal Bika','Kharaab Hone Wala','Udhaar Baki'] },

  meat: { group:'khana', name:'Meat Shop', icon:'🍗', color:'#991b1b', soft:'#fef2f2',
    tagline:'Taza aur saaf', productLabel:'Meat & Murga',
    units:['kg','piece'],
    productFields:['Kata Hua Ya Pura','Safai'],
    categories:['Murga','Bakara','Machli','Anda'],
    stats:['Aaj Ke Order','Kilo Bika','Bacha Hua','Udhaar Baki'] },

  juice: { group:'khana', name:'Juice Corner', icon:'🧃', color:'#ea580c', soft:'#fff7ed',
    tagline:'Taza juice, thanda thanda', productLabel:'Juice & Shake',
    units:['glass','bottle'],
    productFields:['Glass Size','Cheeni Kam Zyada'],
    categories:['Fal Juice','Shake','Soda','Lassi'],
    stats:['Aaj Ke Glass','Aaj Ki Bikri','Fal Bacha','Udhaar Baki'] },

  tea: { group:'khana', name:'Chai Wala', icon:'☕', color:'#92400e', soft:'#fffbeb',
    tagline:'Kadak chai', productLabel:'Chai & Nashta',
    units:['cup','plate','piece'],
    productFields:['Cup Size'],
    categories:['Chai','Coffee','Biscuit','Nashta'],
    stats:['Aaj Ke Cup','Aaj Ki Bikri','Doodh Bacha','Udhaar Baki'] },

  thela: { group:'khana', name:'Thela Wala', icon:'🛺', color:'#ca8a04', soft:'#fefce8',
    tagline:'Gali gali taza saman', productLabel:'Thele Ka Saman',
    units:['kg','piece','plate'],
    productFields:['Aaj Kahan Khada Hai'],
    categories:['Sabji','Fal','Chaat','Nashta'],
    stats:['Aaj Kahan Hai','Aaj Bika','Bacha Saman','Udhaar Baki'] },

  'achar-shop': { group:'khana', name:'Achar Shop', icon:'🫙', color:'#c2410c', soft:'#fff7ed',
    tagline:'Ghar jaisa achar', productLabel:'Achar',
    units:['kg','dabba','packet'],
    productFields:['Wazan','Tel Wala Ya Sukha','Kitne Din Chalega'],
    categories:['Aam Achar','Nimbu','Mirch','Mix Achar'],
    stats:['Aaj Ke Order','Dabba Bika','Stock Kam Hai','Udhaar Baki'] },

  /* ---------- KAPDA AUR PEHNAWA ---------- */
  'child-clothes': { group:'kapda', name:'Baccho Ke Kapde', icon:'👶', color:'#ec4899', soft:'#fdf2f8',
    tagline:'Chhoto ke liye naram kapde', productLabel:'Baccho Ke Kapde',
    units:['piece','set'],
    productFields:['Umar','Size','Rang'],
    categories:['0-2 Saal','2-5 Saal','5-10 Saal','Set'],
    stats:['Aaj Ke Order','Kapda Bika','Size Khatam','Udhaar Baki'] },

  'kids-wear': { group:'kapda', name:'Kids Wear', icon:'🧒', color:'#2563eb', soft:'#eff6ff',
    tagline:'Baccho ka fashion', productLabel:'Kids Kapde',
    units:['piece','set'],
    productFields:['Umar','Size','Rang','Ladka / Ladki'],
    categories:['T-Shirt','Jeans','Frock','School Dress'],
    stats:['Aaj Ke Order','Kapda Bika','Size Khatam','Udhaar Baki'] },

  'winter-wear': { group:'kapda', name:'Garam Kapde', icon:'🧥', color:'#0369a1', soft:'#f0f9ff',
    tagline:'Thand ka poora intezaam', productLabel:'Garam Kapde',
    units:['piece'],
    productFields:['Size','Rang','Oon / Jacket'],
    categories:['Sweater','Jacket','Topi Dastana','Shawl'],
    stats:['Aaj Ke Order','Kapda Bika','Size Khatam','Udhaar Baki'] },

  'saree-shop': { group:'kapda', name:'Saree Shop', icon:'🥻', color:'#be185d', soft:'#fdf2f8',
    tagline:'Har mauke ki saree', productLabel:'Saree',
    units:['piece'],
    productFields:['Kapda Kaun Sa','Rang','Blouse Piece Hai'],
    categories:['Suti','Resham','Shaadi Wali','Roz Wali'],
    stats:['Aaj Ke Order','Saree Biki','Nayi Aayi','Udhaar Baki'] },

  'fabric-shop': { group:'kapda', name:'Kapda Than Wala', icon:'🧵', color:'#7c3aed', soft:'#f5f3ff',
    tagline:'Than se kata kapda', productLabel:'Kapda Than',
    units:['meter'],
    productFields:['Chaudai','Rang','Kapda Kaun Sa'],
    categories:['Suti','Suit Ka Kapda','Parda','Bistar'],
    stats:['Aaj Ke Order','Meter Bika','Than Khatam','Udhaar Baki'] },

  'kambal-shop': { group:'kapda', name:'Kambal Shop', icon:'🛌', color:'#6d28d9', soft:'#f5f3ff',
    tagline:'Garam kambal, sahi daam', productLabel:'Kambal & Razai',
    units:['piece'],
    productFields:['Size','Wazan','Rang'],
    categories:['Kambal','Razai','Chadar','Takiya'],
    stats:['Aaj Ke Order','Kambal Bika','Stock Kam Hai','Udhaar Baki'] },

  'mat-shop': { group:'kapda', name:'Chatai Shop', icon:'🧺', color:'#65a30d', soft:'#f7fee7',
    tagline:'Chatai aur dari', productLabel:'Chatai Dari',
    units:['piece'],
    productFields:['Size','Material','Rang'],
    categories:['Chatai','Dari','Carpet','Yoga Mat'],
    stats:['Aaj Ke Order','Chatai Biki','Stock Kam Hai','Udhaar Baki'] },

  purse: { group:'kapda', name:'Purse Shop', icon:'👜', color:'#a21caf', soft:'#fdf4ff',
    tagline:'Har style ka purse', productLabel:'Purse & Bag',
    units:['piece'],
    productFields:['Size','Rang','Chain Wala Ya Nahi'],
    categories:['Ladies Purse','Wallet','School Bag','Travel Bag'],
    stats:['Aaj Ke Order','Purse Bika','Naya Aaya','Udhaar Baki'] },

  /* ---------- GHAR KA SAMAN ---------- */
  bartan: { group:'ghar', name:'Bartan Shop', icon:'🍳', color:'#475569', soft:'#f1f5f9',
    tagline:'Steel, peetal, sab milega', productLabel:'Bartan',
    units:['piece','set','kg'],
    productFields:['Steel / Peetal / Aluminium','Size','Set Me Kitne'],
    categories:['Thali Katori','Kadhai','Cooker','Glass'],
    stats:['Aaj Ke Order','Bartan Bika','Set Khatam','Udhaar Baki'] },

  plastic: { group:'ghar', name:'Plastic Shop', icon:'🪣', color:'#0891b2', soft:'#ecfeff',
    tagline:'Balti mug se kursi tak', productLabel:'Plastic Saman',
    units:['piece','set'],
    productFields:['Size','Rang','Mazbooti'],
    categories:['Balti Mug','Kursi Table','Dabba','Jhadu'],
    stats:['Aaj Ke Order','Saman Bika','Stock Kam Hai','Udhaar Baki'] },

  'ply-board': { group:'ghar', name:'Ply Board Shop', icon:'🪵', color:'#92400e', soft:'#fffbeb',
    tagline:'Ply, board, mica', productLabel:'Ply & Board',
    units:['sheet','sqft'],
    productFields:['Size','Motai MM','Company'],
    categories:['Ply','Board','Mica','Darwaza'],
    stats:['Aaj Ke Order','Sheet Biki','Stock Kam Hai','Udhaar Baki'] },

  brick: { group:'ghar', name:'Eent Shop', icon:'🧱', color:'#b91c1c', soft:'#fef2f2',
    tagline:'Eent, ret, bajri', productLabel:'Building Saman',
    units:['hazaar','trolley','bori'],
    productFields:['Gaadi Ka Kiraya','Kahan Pahunchana Hai'],
    categories:['Eent','Ret','Bajri','Cement'],
    stats:['Aaj Ke Order','Gaadi Gayi','Stock Bacha','Udhaar Baki'] },

  'murti-shop': { group:'ghar', name:'Murti Shop', icon:'🛕', color:'#d97706', soft:'#fffbeb',
    tagline:'Bhagwan ki sundar murti', productLabel:'Murti',
    units:['piece'],
    productFields:['Size Inch','Kis Cheez Ki Bani','Bhagwan Kaun'],
    categories:['Ganesh','Lakshmi','Shiv','Hanuman'],
    stats:['Aaj Ke Order','Murti Biki','Nayi Aayi','Udhaar Baki'] },

  puja: { group:'ghar', name:'Pooja Saman', icon:'🪔', color:'#ea580c', soft:'#fff7ed',
    tagline:'Pooja ka poora saman', productLabel:'Pooja Saman',
    units:['piece','packet','set'],
    productFields:['Packet Wazan'],
    categories:['Agarbatti','Dhoop','Kapoor','Mala','Diya'],
    stats:['Aaj Ke Order','Saman Bika','Tyohar Paas Hai','Udhaar Baki'] },

  handicraft: { group:'ghar', name:'Handicraft', icon:'🎨', color:'#0f766e', soft:'#f0fdfa',
    tagline:'Haath ki bani cheezein', productLabel:'Handicraft Saman',
    units:['piece'],
    productFields:['Kis Cheez Ka Bana','Kahan Ka Kaam Hai','Size'],
    categories:['Mitti Ka','Lakdi Ka','Kapde Ka','Sajawat'],
    stats:['Aaj Ke Order','Saman Bika','Naya Aaya','Udhaar Baki'] },

  'toy-shop': { group:'ghar', name:'Khilona Shop', icon:'🧸', color:'#f59e0b', soft:'#fffbeb',
    tagline:'Baccho ki khushi', productLabel:'Khilone',
    units:['piece'],
    productFields:['Umar Kitni Ke Liye','Battery Wala Hai'],
    categories:['Naram Khilona','Gaadi','Puzzle','Khel'],
    stats:['Aaj Ke Order','Khilona Bika','Battery Khatam','Udhaar Baki'] },

  /* ---------- BAAKI ---------- */
  stationery: { group:'baaki', name:'Stationery Shop', icon:'✏️', color:'#2563eb', soft:'#eff6ff',
    tagline:'Copy kitab pen sab', productLabel:'Stationery',
    units:['piece','packet','dozen'],
    productFields:['Class','Copy Ke Panne','Company'],
    categories:['Copy','Pen Pencil','Kitab','Bag'],
    stats:['Aaj Ke Order','Saman Bika','School Khulne Wala','Udhaar Baki'] },

  sports: { group:'baaki', name:'Sports Shop', icon:'🏏', color:'#15803d', soft:'#f0fdf4',
    tagline:'Khel ka poora saman', productLabel:'Khel Saman',
    units:['piece','set'],
    productFields:['Khel Kaun Sa','Size','Company'],
    categories:['Cricket','Football','Badminton','Gym'],
    stats:['Aaj Ke Order','Saman Bika','Stock Kam Hai','Udhaar Baki'] },

  fuel: { group:'baaki', name:'Petrol Pump', icon:'⛽', color:'#111827', soft:'#f9fafb',
    tagline:'Petrol diesel, sahi naap', productLabel:'Petrol Diesel',
    units:['litre'],
    productFields:['Aaj Ka Daam'],
    categories:['Petrol','Diesel','CNG','Mobil Oil'],
    stats:['Aaj Ka Daam','Litre Bika','Tank Me Bacha','Udhaar Baki'] }
};

window.productShop = function(type){
  return window.PRODUCT_SHOPS[type] || null;
};
window.productShopList = function(){
  return Object.keys(window.PRODUCT_SHOPS);
};