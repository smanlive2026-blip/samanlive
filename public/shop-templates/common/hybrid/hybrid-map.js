// LOCATION: public/shop-templates/common/hybrid/hybrid-map.js
// V1 - 32 DONO WALI DUKAAN KI ALAG PEHCHAN - FULL CODE
// Dashboard ek hoga, par ye map har dukaan ko alag dikhayega

window.HYBRID_SHOPS = {

  /* ---------- 1. REPAIR WALA ---------- */
  mobile: { group:'repair', name:'Mobile Shop', icon:'📱', color:'#2563eb', soft:'#eff6ff',
    tagline:'Phone bhi, repair bhi', productLabel:'Phones & Accessories', bookingLabel:'Repair Job Card',
    kaamLabel:'Repair Book Karo', units:['piece'],
    productFields:['Brand','Model','RAM','Storage','Colour','Warranty'],
    bookingFields:['Phone Model','Dikkat Kya Hai','IMEI Number','Lock / Pattern','Advance ₹'],
    stats:['Aaj Ke Repair','Taiyaar Phone','Aaj Ki Bikri','Pending Job'] },

  electronics: { group:'repair', name:'Electronics', icon:'📺', color:'#7c3aed', soft:'#f5f3ff',
    tagline:'TV fridge bhi, lagana aur repair bhi', productLabel:'Electronics Saman', bookingLabel:'Service Call',
    kaamLabel:'Service Book Karo', units:['piece'],
    productFields:['Brand','Model','Size','Warranty','Star Rating'],
    bookingFields:['Cheez Kaun Si','Brand Model','Dikkat','Ghar Aana Hai Ya Dukaan','Advance ₹'],
    stats:['Aaj Ki Call','Pending Repair','Aaj Ki Bikri','Lagana Baki'] },

  auto: { group:'repair', name:'Auto Garage', icon:'🚗', color:'#475569', soft:'#f1f5f9',
    tagline:'Parts bhi, gaadi ka kaam bhi', productLabel:'Spare Parts', bookingLabel:'Job Card',
    kaamLabel:'Gaadi Book Karo', units:['piece','set'],
    productFields:['Part Ka Naam','Gaadi Kaun Si','Company','Guarantee'],
    bookingFields:['Gaadi Number','Gaadi Model','Dikkat','Meter Reading','Advance ₹'],
    stats:['Aaj Ki Gaadi','Kaam Chal Raha','Taiyaar Gaadi','Parts Bikri'] },

  battery: { group:'repair', name:'Battery Shop', icon:'🔋', color:'#ca8a04', soft:'#fefce8',
    tagline:'Battery bhi, charge aur badli bhi', productLabel:'Battery', bookingLabel:'Battery Service',
    kaamLabel:'Battery Check Karo', units:['piece'],
    productFields:['Company','Ampere','Gaadi / Inverter','Guarantee Mahine'],
    bookingFields:['Gaadi Ya Inverter','Purani Battery Hai','Ghar Aana Hai','Advance ₹'],
    stats:['Aaj Ki Service','Badli Baki','Battery Biki','Guarantee Wale'] },

  'watch-shop': { group:'repair', name:'Watch Shop', icon:'⌚', color:'#0f766e', soft:'#f0fdfa',
    tagline:'Ghadi bhi, repair bhi', productLabel:'Ghadiyan', bookingLabel:'Repair',
    kaamLabel:'Ghadi Thik Karo', units:['piece'],
    productFields:['Brand','Type','Belt','Warranty'],
    bookingFields:['Ghadi Kaun Si','Dikkat','Cell Badalna Hai','Advance ₹'],
    stats:['Aaj Ke Repair','Taiyaar Ghadi','Ghadi Biki','Pending'] },

  optical: { group:'repair', name:'Optical', icon:'👓', color:'#0891b2', soft:'#ecfeff',
    tagline:'Chashma bhi, aankh check bhi', productLabel:'Frame & Lens', bookingLabel:'Eye Test',
    kaamLabel:'Aankh Check Karo', units:['piece','pair'],
    productFields:['Frame Type','Lens Type','Rang','Brand'],
    bookingFields:['Mareez Ka Naam','Umar','Purana Number Hai','Time'],
    stats:['Aaj Ke Test','Chashma Taiyaar','Frame Bika','Order Baki'] },

  jewellery: { group:'repair', name:'Jewellery', icon:'💍', color:'#b45309', soft:'#fffbeb',
    tagline:'Sona bhi, purana thik bhi', productLabel:'Gehne', bookingLabel:'Repair / Order',
    kaamLabel:'Gehna Banwao', units:['gram','piece'],
    productFields:['Sona / Chandi','Wazan Gram','Carat','Banwai ₹'],
    bookingFields:['Kya Banwana Hai','Wazan Andaza','Purana Sona Hai','Advance ₹','Taiyaar Date'],
    stats:['Aaj Ka Order','Ban Raha Hai','Taiyaar Gehna','Aaj Ka Bhaav'] },

  'vet-shop': { group:'repair', name:'Janwar Dawai', icon:'🐄', color:'#16a34a', soft:'#f0fdf4',
    tagline:'Dawai bhi, janwar dekhna bhi', productLabel:'Dawai & Chara', bookingLabel:'Janwar Check',
    kaamLabel:'Doctor Bulao', units:['piece','packet','kg'],
    productFields:['Janwar Kaun Sa','Dawai Ka Naam','Expiry'],
    bookingFields:['Janwar Kaun Sa','Umar','Bimari Kya Hai','Ghar Aana Hai'],
    stats:['Aaj Ke Case','Ghar Jana Hai','Dawai Biki','Pending'] },

  /* ---------- 2. KHANA ORDER WALA (hotellive se judega) ---------- */
  bakery: { group:'khana', name:'Bakery', icon:'🎂', color:'#db2777', soft:'#fdf2f8',
    tagline:'Cake bhi, shaadi ka order bhi', productLabel:'Cake & Namkeen', bookingLabel:'Cake Order',
    kaamLabel:'Cake Book Karo', units:['piece','kg','packet'],
    productFields:['Swaad','Wazan','Eggless Hai'],
    bookingFields:['Cake Par Kya Likhe','Wazan','Date Time','Advance ₹'],
    stats:['Aaj Ke Order','Cake Taiyaar','Dukaan Bikri','Kal Ke Order'] },

  halwai: { group:'khana', name:'Halwai', icon:'🍮', color:'#ea580c', soft:'#fff7ed',
    tagline:'Mithai bhi, bhoj ka order bhi', productLabel:'Mithai', bookingLabel:'Bhoj Order',
    kaamLabel:'Order Book Karo', units:['kg','piece','thali'],
    productFields:['Mithai Ka Naam','Ghee / Tel','Expiry Din'],
    bookingFields:['Kitne Log','Kya Kya Banega','Date','Jagah','Advance ₹'],
    stats:['Aaj Ke Order','Bhoj Baki','Mithai Biki','Advance Aaya'] },

  pizza: { group:'khana', name:'Pizza & Fast Food', icon:'🍕', color:'#dc2626', soft:'#fef2f2',
    tagline:'Dukaan par bhi, ghar par bhi', productLabel:'Menu', bookingLabel:'Table / Party Order',
    kaamLabel:'Party Book Karo', units:['piece','plate'],
    productFields:['Size','Veg / Non-Veg','Kitne Log Ke Liye'],
    bookingFields:['Kitne Log','Date Time','Jagah','Advance ₹'],
    stats:['Aaj Ke Order','Kitchen Me Hai','Table Book','Aaj Ki Bikri'] },

  dairy: { group:'khana', name:'Dairy', icon:'🥛', color:'#0284c7', soft:'#f0f9ff',
    tagline:'Doodh bhi, roz ka bandha bhi', productLabel:'Doodh Dahi Paneer', bookingLabel:'Roz Ka Bandha',
    kaamLabel:'Roz Doodh Lagao', units:['litre','kg','piece'],
    productFields:['Cheez','Fat Kitna','Expiry'],
    bookingFields:['Roz Kitna Litre','Subah Ya Shaam','Ghar Ka Pata','Shuru Date'],
    stats:['Aaj Ka Doodh','Bandhe Grahak','Paneer Bika','Baki Paisa'] },

  chakki: { group:'khana', name:'Chakki', icon:'🌾', color:'#a16207', soft:'#fefce8',
    tagline:'Aata bhi, pisai bhi', productLabel:'Aata & Anaaj', bookingLabel:'Pisai',
    kaamLabel:'Pisai Book Karo', units:['kg','packet'],
    productFields:['Anaaj Kaun Sa','Packet Wazan'],
    bookingFields:['Anaaj Kaun Sa','Kitna Kilo','Bareek Ya Mota','Ghar Se Lena Hai'],
    stats:['Aaj Ki Pisai','Pisna Baki','Aata Bika','Taiyaar Bori'] },

  /* ---------- 3. MISTRI BHEJNE WALA ---------- */
  'paint-shop': { group:'mistri', name:'Paint Shop', icon:'🎨', color:'#9333ea', soft:'#faf5ff',
    tagline:'Rang bhi, painter bhi', productLabel:'Rang & Saman', bookingLabel:'Painter Book',
    kaamLabel:'Painter Bulao', units:['litre','kg','piece'],
    productFields:['Company','Rang Code','Andar / Bahar'],
    bookingFields:['Kitne Kamre','Jagah','Rang Chuna Hai','Date'],
    stats:['Aaj Ki Booking','Painter Gaya','Rang Bika','Naap Baki'] },

  hardware: { group:'mistri', name:'Hardware', icon:'🔩', color:'#334155', soft:'#f8fafc',
    tagline:'Saman bhi, mistri bhi', productLabel:'Hardware Saman', bookingLabel:'Mistri Book',
    kaamLabel:'Mistri Bulao', units:['piece','set','kg'],
    productFields:['Size','Company','Material'],
    bookingFields:['Kaam Kya Hai','Jagah','Saman Hum Denge','Date'],
    stats:['Aaj Ke Kaam','Mistri Gaya','Saman Bika','Pending'] },

  sanitary: { group:'mistri', name:'Sanitary', icon:'🚿', color:'#0e7490', soft:'#ecfeff',
    tagline:'Nal tanki bhi, fitting bhi', productLabel:'Sanitary Saman', bookingLabel:'Fitting Book',
    kaamLabel:'Plumber Bulao', units:['piece','set'],
    productFields:['Company','Size','Rang'],
    bookingFields:['Kaam Kya Hai','Bathroom Kitne','Jagah','Date'],
    stats:['Aaj Ki Fitting','Plumber Gaya','Saman Bika','Pending'] },

  tiles: { group:'mistri', name:'Tiles', icon:'🧱', color:'#0369a1', soft:'#f0f9ff',
    tagline:'Tiles bhi, lagane wala bhi', productLabel:'Tiles & Marble', bookingLabel:'Lagana Book',
    kaamLabel:'Mistri Bulao', units:['box','sqft','piece'],
    productFields:['Size','Design','Floor / Deewar'],
    bookingFields:['Kitna Area Sqft','Jagah','Purani Todni Hai','Date'],
    stats:['Aaj Ke Naap','Kaam Chal Raha','Tiles Biki','Order Baki'] },

  'door-shop': { group:'mistri', name:'Darwaza Shop', icon:'🚪', color:'#92400e', soft:'#fffbeb',
    tagline:'Darwaza bhi, lagana bhi', productLabel:'Darwaze', bookingLabel:'Naap & Lagana',
    kaamLabel:'Naap Ke Liye Bulao', units:['piece'],
    productFields:['Lakdi / Loha / PVC','Size','Design'],
    bookingFields:['Kitne Darwaze','Naap Lena Hai','Jagah','Date'],
    stats:['Naap Baki','Ban Raha Hai','Lagana Baki','Darwaza Bika'] },

  /* ---------- 4. NAAP WALA ---------- */
  cloth: { group:'naap', name:'Kapda Shop', icon:'👕', color:'#be185d', soft:'#fdf2f8',
    tagline:'Kapda bhi, silai bhi', productLabel:'Kapde', bookingLabel:'Silai Order',
    kaamLabel:'Silai Book Karo', units:['piece','meter'],
    productFields:['Size','Rang','Kapda Kaun Sa'],
    bookingFields:['Kya Silna Hai','Naap Lena Hai','Trial Date','Advance ₹'],
    stats:['Silai Baki','Trial Aaj','Kapda Bika','Taiyaar'] },

  'suit-shop': { group:'naap', name:'Suit Shop', icon:'👔', color:'#1e40af', soft:'#eff6ff',
    tagline:'Suit bhi, naap ka silna bhi', productLabel:'Suit & Coat', bookingLabel:'Naap Order',
    kaamLabel:'Suit Silwao', units:['piece'],
    productFields:['Size','Rang','Kapda'],
    bookingFields:['Naap','Design','Trial Date','Advance ₹'],
    stats:['Order Baki','Trial Aaj','Suit Bika','Taiyaar'] },

  'tripal-shop': { group:'naap', name:'Tripal Shop', icon:'⛺', color:'#15803d', soft:'#f0fdf4',
    tagline:'Tripal bhi, silai bhi', productLabel:'Tripal', bookingLabel:'Naap Silai',
    kaamLabel:'Tripal Silwao', units:['piece','sqft'],
    productFields:['Size','Motai','Rang'],
    bookingFields:['Naap Lambai Chaudai','Kiske Liye','Date','Advance ₹'],
    stats:['Silai Baki','Taiyaar','Tripal Bika','Order'] },

  footwear: { group:'naap', name:'Joota Shop', icon:'👟', color:'#c2410c', soft:'#fff7ed',
    tagline:'Joota bhi, silai bhi', productLabel:'Joote Chappal', bookingLabel:'Repair',
    kaamLabel:'Joota Thik Karo', units:['pair'],
    productFields:['Number','Rang','Company'],
    bookingFields:['Joota Kaun Sa','Dikkat','Advance ₹'],
    stats:['Repair Baki','Taiyaar','Joota Bika','Pending'] },

  mochi: { group:'naap', name:'Mochi', icon:'🥾', color:'#78350f', soft:'#fffbeb',
    tagline:'Silai bhi, chappal bhi', productLabel:'Chappal & Saman', bookingLabel:'Silai Kaam',
    kaamLabel:'Kaam Book Karo', units:['pair','piece'],
    productFields:['Number','Rang'],
    bookingFields:['Kaam Kya Hai','Advance ₹'],
    stats:['Kaam Baki','Taiyaar','Bikri','Pending'] },

  furniture: { group:'naap', name:'Furniture', icon:'🛋️', color:'#7c2d12', soft:'#fff7ed',
    tagline:'Banana bhi, bechna bhi, repair bhi', productLabel:'Furniture', bookingLabel:'Banwana / Repair',
    kaamLabel:'Furniture Banwao', units:['piece','set'],
    productFields:['Lakdi Kaun Si','Size','Design'],
    bookingFields:['Kya Banwana Hai','Naap','Jagah','Advance ₹','Taiyaar Date'],
    stats:['Ban Raha Hai','Delivery Baki','Bika','Repair Baki'] },

  'charpai-shop': { group:'naap', name:'Charpai Shop', icon:'🛏️', color:'#65a30d', soft:'#f7fee7',
    tagline:'Charpai bhi, bunai bhi', productLabel:'Charpai', bookingLabel:'Bunai / Repair',
    kaamLabel:'Charpai Banwao', units:['piece'],
    productFields:['Size','Lakdi / Loha','Rassi Type'],
    bookingFields:['Size','Purani Thik Karni Hai','Advance ₹'],
    stats:['Ban Raha Hai','Taiyaar','Bika','Pending'] },

  'mattress-shop': { group:'naap', name:'Gadda Shop', icon:'🛌', color:'#6d28d9', soft:'#f5f3ff',
    tagline:'Gadda bhi, naap ka banana bhi', productLabel:'Gadde', bookingLabel:'Naap Order',
    kaamLabel:'Gadda Banwao', units:['piece'],
    productFields:['Size','Motai Inch','Foam / Rui'],
    bookingFields:['Palang Ka Naap','Motai','Advance ₹','Date'],
    stats:['Ban Raha Hai','Taiyaar','Bika','Order'] },

  /* ---------- 5. APPOINTMENT WALA ---------- */
  salon: { group:'appointment', name:'Salon', icon:'💈', color:'#111827', soft:'#f9fafb',
    tagline:'Baal bhi, cream shampoo bhi', productLabel:'Cream Shampoo', bookingLabel:'Appointment',
    kaamLabel:'Time Book Karo', units:['piece'],
    productFields:['Company','Size'],
    bookingFields:['Kaam Kya Hai','Kaun Karega','Time'],
    stats:['Aaj Ke Grahak','Time Book','Saman Bika','Khali Time'] },

  beauty: { group:'appointment', name:'Beauty Parlour', icon:'💄', color:'#e11d48', soft:'#fff1f2',
    tagline:'Makeup bhi, saman bhi', productLabel:'Beauty Saman', bookingLabel:'Appointment',
    kaamLabel:'Time Book Karo', units:['piece'],
    productFields:['Company','Shade / Rang'],
    bookingFields:['Kaam Kya Hai','Shaadi Hai Kya','Date Time','Advance ₹'],
    stats:['Aaj Ke Grahak','Shaadi Booking','Saman Bika','Khali Time'] },

  /* ---------- 6. DATE WALA ---------- */
  flower: { group:'date', name:'Phool Shop', icon:'🌸', color:'#ec4899', soft:'#fdf2f8',
    tagline:'Phool bhi, shaadi sajana bhi', productLabel:'Phool & Haar', bookingLabel:'Shaadi Order',
    kaamLabel:'Phool Book Karo', units:['piece','kg','haar'],
    productFields:['Phool Kaun Sa','Rang','Taza Din'],
    bookingFields:['Date','Jagah','Kya Kya Chahiye','Advance ₹'],
    stats:['Aaj Ke Order','Shaadi Baki','Phool Bika','Kal Ka Order'] },

  'decoration-shop': { group:'date', name:'Decoration', icon:'🎈', color:'#d97706', soft:'#fffbeb',
    tagline:'Saman bhi, sajana bhi', productLabel:'Sajawat Saman', bookingLabel:'Function Book',
    kaamLabel:'Function Book Karo', units:['piece','set'],
    productFields:['Theme','Rang'],
    bookingFields:['Function Kaun Sa','Date','Jagah','Kitne Log','Advance ₹'],
    stats:['Function Baki','Aaj Ka Kaam','Saman Bika','Advance Aaya'] },

  nursery: { group:'date', name:'Nursery', icon:'🌱', color:'#16a34a', soft:'#f0fdf4',
    tagline:'Paudha bhi, bagicha bhi', productLabel:'Paudhe & Gamle', bookingLabel:'Bagicha Kaam',
    kaamLabel:'Bagicha Banwao', units:['piece','packet'],
    productFields:['Paudha Kaun Sa','Gamla Size','Dhoop / Chhaon'],
    bookingFields:['Jagah Kitni Badi','Kya Lagana Hai','Date','Advance ₹'],
    stats:['Kaam Baki','Paudha Bika','Aaj Jana Hai','Order'] },

  krishi: { group:'date', name:'Krishi Kendra', icon:'🚜', color:'#15803d', soft:'#f0fdf4',
    tagline:'Beej khad bhi, khet ka kaam bhi', productLabel:'Beej Khad Dawai', bookingLabel:'Spray / Salah',
    kaamLabel:'Khet Par Bulao', units:['packet','kg','litre'],
    productFields:['Fasal Kaun Si','Company','Expiry'],
    bookingFields:['Fasal Kaun Si','Kitna Bigha','Dikkat Kya Hai','Date'],
    stats:['Aaj Ke Khet','Spray Baki','Khad Bika','Salah Baki'] }
};

window.hybridShop = function(type){
  return window.HYBRID_SHOPS[type] || null;
};
window.hybridList = function(){
  return Object.keys(window.HYBRID_SHOPS);
};