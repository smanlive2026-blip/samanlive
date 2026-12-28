// LOCATION: public/shop-templates/common/products/achar-shop.seed.js - ACHAR - 100 ITEMS - 50 PHOTO KE SAATH - FULL CODE
// RULE: NO "use strict", NO exports. - Sirf export const FORM_CONFIG + export const PRODUCTS
// PRODUCT-FORM: product-form.html -> loadSeedFixed() isi format ko padhta hai
// SAVE RULE: name, price, mrp, stock, lowStockAlert, category, brand, thumbnail, unit, weight = top-level
//            price500, price1kg, spiceLevel, jarType, description = extraData me jayega (product-form.html khud karega)
// READ RULE: Dashboard / Customer me hamesha p.price500 || p.extraData?.price500 aise padhna hai
// PHOTO RULE: thumbnail ab khaali nahi jayega, category dekh ke PHOTOS me se baari-baari photo lagegi

export const FORM_CONFIG = {
  title: "Achar Product",
  icon: "🥒",
  fields: [
    { name: "name", label: "Product Name *", type: "text", placeholder: "Aam ka Achar 500g", col: "full" },
    { name: "brand", label: "Brand *", type: "text", placeholder: "Maa Ke Haath Ka, Ghar Ka Bana", col: "half" },
    { name: "category", label: "Category", type: "select", options: ["Aam", "Nimbu", "Mix", "Murabba", "Gajar", "Lahsun", "Mirchi", "Amla", "Karela", "Baingan", "Gobhi", "Adrak", "Imli", "Haldi", "Keri", "Other"], col: "half" },
    { name: "price", label: "Selling Price 500g *", type: "number", placeholder: "150", col: "half" },
    { name: "mrp", label: "MRP 500g", type: "number", placeholder: "180", col: "half" },
    { name: "stock", label: "Stock Kg *", type: "number", value: "20", col: "half" },
    { name: "lowStockAlert", label: "Low Stock Alert", type: "number", value: "2", col: "half" },
    { name: "price500", label: "500g Price *", type: "number", placeholder: "150", col: "half" },
    { name: "price1kg", label: "1Kg Price *", type: "number", placeholder: "280", col: "half" },
    { name: "spiceLevel", label: "Spice Level", type: "select", options: ["Mild", "Medium", "Teekha", "Extra Teekha"], col: "half" },
    { name: "jarType", label: "Jar Type", type: "select", options: ["Glass", "Plastic", "Ceramic"], col: "half" },
    { name: "weight", label: "Weight", type: "text", placeholder: "500g", col: "half" },
    { name: "unit", label: "Unit", type: "select", options: ["jar", "packet", "kg", "piece"], col: "half" },
    { name: "thumbnail", label: "Image URL", type: "text", placeholder: "https://...", col: "full" },
    { name: "description", label: "Description", type: "text", placeholder: "Maa ke haath ka bana hua...", col: "full" }
  ]
};

// ===== 50 PHOTO - category wise =====
var U = "https://images.unsplash.com/photo-";
var Q = "?w=800&q=80&auto=format&fit=crop";
var PHOTOS = {
  Aam: [
    U + "1553279768-865429fa0078" + Q,
    U + "1591073113125-e46713c829ed" + Q,
    U + "1601493700631-2b16ec4b4716" + Q,
    U + "1626082927389-6cd097cdc6ec" + Q,
    U + "1596040033229-a9821ebd058d" + Q
  ],
  Nimbu: [
    U + "1590502593747-42a996133562" + Q,
    U + "1587496679742-bad502958fbf" + Q,
    U + "1600271886742-f049cd451bba" + Q,
    U + "1553530666-ba11a7da3888" + Q
  ],
  Mix: [
    U + "1596040033229-a9821ebd058d" + Q,
    U + "1532336414038-cf19250c5757" + Q,
    U + "1506368249639-73a05d6f6488" + Q,
    U + "1587049352846-4a222e784d38" + Q,
    U + "1474979266404-7eaacbcd87c5" + Q
  ],
  Murabba: [
    U + "1587049352846-4a222e784d38" + Q,
    U + "1587049352851-8d4e89133924" + Q,
    U + "1553279768-865429fa0078" + Q,
    U + "1590502593747-42a996133562" + Q
  ],
  Gajar: [
    U + "1598170845058-32b9d6a5da37" + Q,
    U + "1445282768818-728615cc910a" + Q,
    U + "1447175008436-054170c2e979" + Q,
    U + "1596040033229-a9821ebd058d" + Q
  ],
  Lahsun: [
    U + "1540148426945-6cf22a6b2383" + Q,
    U + "1532336414038-cf19250c5757" + Q,
    U + "1506368249639-73a05d6f6488" + Q
  ],
  Mirchi: [
    U + "1526346698789-22fd84314424" + Q,
    U + "1588252303783-cb6a9a3d0c3c" + Q,
    U + "1596040033229-a9821ebd058d" + Q,
    U + "1532336414038-cf19250c5757" + Q
  ],
  Amla: [
    U + "1615485290382-441e4d049cb5" + Q,
    U + "1587049352846-4a222e784d38" + Q,
    U + "1506368249639-73a05d6f6488" + Q
  ],
  Karela: [
    U + "1518843875459-f738682238a6" + Q,
    U + "1540420773420-3366772f4999" + Q
  ],
  Baingan: [
    U + "1659261200833-ec8761558af7" + Q,
    U + "1613881556211-0f0a1a0a0a0a" + Q,
    U + "1596040033229-a9821ebd058d" + Q
  ],
  Gobhi: [
    U + "1510627498534-cf7e9002facc" + Q,
    U + "1568584711075-3d021a7c3e3a" + Q,
    U + "1540420773420-3366772f4999" + Q
  ],
  Adrak: [
    U + "1615485500704-8e990f9900f7" + Q,
    U + "1606913084603-3e7702b01627" + Q,
    U + "1590502593747-42a996133562" + Q
  ],
  Imli: [
    U + "1596040033229-a9821ebd058d" + Q,
    U + "1532336414038-cf19250c5757" + Q
  ],
  Haldi: [
    U + "1615485500834-bc10199bc727" + Q,
    U + "1596040033229-a9821ebd058d" + Q
  ],
  Keri: [
    U + "1601493700631-2b16ec4b4716" + Q,
    U + "1591073113125-e46713c829ed" + Q,
    U + "1553279768-865429fa0078" + Q
  ],
  Other: [
    U + "1587049352846-4a222e784d38" + Q,
    U + "1596040033229-a9821ebd058d" + Q,
    U + "1474979266404-7eaacbcd87c5" + Q
  ]
};
var photoGinti = {};
function photoChuno(category) {
  var list = PHOTOS[category] || PHOTOS.Other;
  var n = photoGinti[category] || 0;
  photoGinti[category] = n + 1;
  return list[n % list.length];
}

function P(name, category, price500, price1kg, spice, jar, badge, desc) {
  return {
    name: name,
    brand: "Maa Ke Haath Ka",
    category: category,
    price: price500,
    mrp: price500 + 30,
    stock: 20,
    lowStockAlert: 2,
    weight: "500g",
    unit: "jar",
    thumbnail: photoChuno(category),
    // Ye sab product-form.html save karte waqt extraData me daal dega
    // Seed me flat rakha hai taaki Quick Add / Bulk me seedha chala jaye
    price500: price500,
    price1kg: price1kg,
    spiceLevel: spice || "Medium",
    jarType: jar || "Glass",
    description: desc || ("Maa ke haath ka bana hua shuddh " + name + ". Ghar ka swad, bina preservative."),
    badge: badge || "",
    isSpecial: badge ? "true" : "false"
  };
}

export const PRODUCTS = [
  P("Aam ka Achar 500g", "Aam", 150, 280, "Medium", "Glass", "Bestseller", "Sabse zyada bikne wala, khatta-meetha aam ka achar."),
  P("Aam ka Teekha Achar 500g", "Aam", 160, 300, "Teekha", "Glass", "", "Teekha pasand karne walo ke liye."),
  P("Aam ka Meetha Achar 500g", "Aam", 170, 320, "Mild", "Glass", "", "Baccho ke liye meetha aam ka achar, gud wala."),
  P("Kacche Aam ka Achar 500g", "Aam", 155, 290, "Medium", "Glass", "", "Kacche aam ka khatta achar."),
  P("Aam ka Chunda 500g", "Aam", 180, 340, "Mild", "Glass", "Premium", "Gud wala meetha chunda."),
  P("Aam ka Murabba Style Achar 500g", "Aam", 175, 330, "Mild", "Glass", "", "Murabba jaisa meetha aam ka achar."),
  P("Aam Hing Achar 500g", "Aam", 165, 310, "Medium", "Glass", "", "Hing ka tadka wala."),
  P("Aam Methi Achar 500g", "Aam", 160, 300, "Medium", "Glass", "", "Methi dana wala."),
  P("Aam Rajasthani Achar 500g", "Aam", 170, 320, "Teekha", "Ceramic", "", "Rajasthani masale wala."),
  P("Aam Gujarati Achar 500g", "Aam", 165, 310, "Mild", "Glass", "", "Gujarati meetha-khatta."),
  P("Aam Punjabi Achar 500g", "Aam", 170, 320, "Teekha", "Glass", "", "Punjabi tadka wala, sarso tel me."),
  P("Aam ka Achar 1Kg Family Pack", "Aam", 280, 280, "Medium", "Plastic", "Bestseller", "Family pack, 1Kg me sasta."),
  P("Aam ka Achar Sugar Free 500g", "Aam", 190, 360, "Medium", "Glass", "Premium", "Sugar free."),
  P("Aam ka Achar Extra Oil 500g", "Aam", 155, 290, "Medium", "Glass", "", "Extra sarso tel wala."),
  P("Aam ka Achar Low Salt 500g", "Aam", 160, 300, "Mild", "Glass", "", "Kam namak wala."),
  P("Nimbu ka Achar 500g", "Nimbu", 140, 260, "Medium", "Glass", "Bestseller", "Khatta nimbu ka achar."),
  P("Nimbu ka Meetha Achar 500g", "Nimbu", 150, 280, "Mild", "Glass", "", "Meetha nimbu ka achar."),
  P("Nimbu Mirchi Achar 500g", "Nimbu", 155, 290, "Teekha", "Glass", "", "Nimbu + hari mirchi."),
  P("Nimbu ka Khatta Achar 500g", "Nimbu", 145, 270, "Medium", "Glass", "", "Extra khatta."),
  P("Nimbu Adrak Achar 500g", "Nimbu", 160, 300, "Medium", "Glass", "", "Adrak wala."),
  P("Nimbu ka Achar Oil Free 500g", "Nimbu", 150, 280, "Mild", "Glass", "Premium", "Bina tel ka."),
  P("Nimbu ka Achar 1Kg Pack", "Nimbu", 260, 260, "Medium", "Plastic", "", "1Kg family pack."),
  P("Nimbu Hing Achar 500g", "Nimbu", 155, 290, "Medium", "Glass", "", "Hing wala."),
  P("Nimbu Kala Namak Achar 500g", "Nimbu", 150, 280, "Mild", "Glass", "", "Kala namak wala."),
  P("Nimbu ka Achar Sweet & Sour 500g", "Nimbu", 160, 300, "Mild", "Glass", "", "Meetha-khatta."),
  P("Nimbu ka Achar Teekha 500g", "Nimbu", 160, 300, "Extra Teekha", "Glass", "", "Bahut teekha."),
  P("Nimbu ka Achar Garlic 500g", "Nimbu", 165, 310, "Medium", "Glass", "", "Lahsun wala."),
  P("Mix Achar 500g", "Mix", 150, 280, "Medium", "Glass", "Bestseller", "Sab kuch ek me."),
  P("Mix Achar Teekha 500g", "Mix", 160, 300, "Teekha", "Glass", "", "Teekha mix."),
  P("Mix Achar Meetha 500g", "Mix", 160, 300, "Mild", "Glass", "", "Meetha mix."),
  P("Mix Achar Punjabi 500g", "Mix", 170, 320, "Teekha", "Glass", "", "Punjabi masala wala."),
  P("Mix Achar Rajasthani 500g", "Mix", 170, 320, "Teekha", "Ceramic", "", "Rajasthani mix."),
  P("Mix Achar Gujarati 500g", "Mix", 165, 310, "Mild", "Glass", "", "Gujarati meetha-khatta."),
  P("Mix Achar 1Kg Pack", "Mix", 280, 280, "Medium", "Plastic", "Bestseller", "1Kg mix family pack."),
  P("Mix Achar Oil Free 500g", "Mix", 160, 300, "Medium", "Glass", "", "Bina tel ka mix."),
  P("Mix Achar Hing Wala 500g", "Mix", 160, 300, "Medium", "Glass", "", "Hing ka tadka."),
  P("Mix Achar Garlic Wala 500g", "Mix", 170, 320, "Medium", "Glass", "", "Lahsun wala mix."),
  P("Mix Achar Sweet Chilli 500g", "Mix", 170, 320, "Mild", "Glass", "", "Meethi mirchi wala."),
  P("Mix Achar Extra Spicy 500g", "Mix", 175, 330, "Extra Teekha", "Glass", "", "Bahut zyada teekha."),
  P("Aam ka Murabba 500g", "Murabba", 180, 340, "Mild", "Glass", "Bestseller", "Meetha aam ka murabba."),
  P("Gajar ka Murabba 500g", "Murabba", 170, 320, "Mild", "Glass", "", "Gajar ka meetha murabba."),
  P("Amla ka Murabba 500g", "Murabba", 190, 360, "Mild", "Glass", "Premium", "Amla ka murabba, immunity ke liye."),
  P("Bel ka Murabba 500g", "Murabba", 200, 380, "Mild", "Glass", "", "Bel ka murabba, pet ke liye."),
  P("Seb ka Murabba 500g", "Murabba", 190, 360, "Mild", "Glass", "", "Seb ka meetha murabba."),
  P("Aawla Murabba Sugar Free 500g", "Murabba", 210, 400, "Mild", "Glass", "Premium", "Sugar free aawla."),
  P("Harad ka Murabba 500g", "Murabba", 200, 380, "Mild", "Glass", "", "Harad ka murabba, ayurvedic."),
  P("Bael Murabba 1Kg Pack", "Murabba", 380, 380, "Mild", "Plastic", "", "1Kg bael murabba."),
  P("Aam Murabba 1Kg Pack", "Murabba", 340, 340, "Mild", "Plastic", "", "1Kg aam murabba."),
  P("Gajar Murabba 1Kg Pack", "Murabba", 320, 320, "Mild", "Plastic", "", "1Kg gajar murabba."),
  P("Amla Murabba Honey Wala 500g", "Murabba", 220, 420, "Mild", "Glass", "Premium", "Shahad wala amla."),
  P("Mix Murabba 500g", "Murabba", 190, 360, "Mild", "Glass", "", "Mix fruit murabba."),
  P("Gajar ka Achar 500g", "Gajar", 140, 260, "Medium", "Glass", "Bestseller", "Gajar ka khatta-meetha."),
  P("Gajar Gobhi Achar 500g", "Gajar", 150, 280, "Medium", "Glass", "", "Gajar + gobhi."),
  P("Gajar ka Achar Teekha 500g", "Gajar", 150, 280, "Teekha", "Glass", "", "Teekha gajar."),
  P("Gajar ka Achar Meetha 500g", "Gajar", 150, 280, "Mild", "Glass", "", "Meetha gajar."),
  P("Gajar Mooli Achar 500g", "Gajar", 155, 290, "Medium", "Glass", "", "Gajar + mooli."),
  P("Gajar ka Achar Punjabi 500g", "Gajar", 160, 300, "Teekha", "Glass", "", "Punjabi gajar."),
  P("Gajar ka Achar 1Kg Pack", "Gajar", 260, 260, "Medium", "Plastic", "", "1Kg gajar pack."),
  P("Gajar ka Achar Oil Free 500g", "Gajar", 150, 280, "Mild", "Glass", "", "Bina tel ka gajar."),
  P("Gajar ka Achar Garlic 500g", "Gajar", 160, 300, "Medium", "Glass", "", "Lahsun wala gajar."),
  P("Gajar ka Achar Sirka Wala 500g", "Gajar", 155, 290, "Medium", "Glass", "", "Sirka wala gajar."),
  P("Lahsun ka Achar 500g", "Lahsun", 170, 320, "Medium", "Glass", "Bestseller", "Lahsun ka achar."),
  P("Lahsun ka Achar Teekha 500g", "Lahsun", 180, 340, "Teekha", "Glass", "", "Teekha lahsun."),
  P("Lahsun ka Achar Meetha 500g", "Lahsun", 180, 340, "Mild", "Glass", "", "Meetha lahsun."),
  P("Lahsun Mirchi Achar 500g", "Lahsun", 180, 340, "Teekha", "Glass", "", "Lahsun + mirchi."),
  P("Lahsun ka Achar Oil Free 500g", "Lahsun", 180, 340, "Medium", "Glass", "", "Bina tel ka lahsun."),
  P("Lahsun ka Achar 1Kg Pack", "Lahsun", 320, 320, "Medium", "Plastic", "", "1Kg lahsun pack."),
  P("Lahsun ka Achar Rajasthani 500g", "Lahsun", 190, 360, "Teekha", "Ceramic", "", "Rajasthani lahsun."),
  P("Lahsun ka Achar Punjabi 500g", "Lahsun", 185, 350, "Teekha", "Glass", "", "Punjabi lahsun."),
  P("Lahsun ka Achar Sweet 500g", "Lahsun", 185, 350, "Mild", "Glass", "", "Meetha lahsun, gud wala."),
  P("Lahsun ka Achar Extra Garlic 500g", "Lahsun", 190, 360, "Medium", "Glass", "Premium", "Double lahsun."),
  P("Mirchi ka Achar 500g", "Mirchi", 150, 280, "Teekha", "Glass", "Bestseller", "Hari mirchi ka achar."),
  P("Lal Mirchi ka Achar 500g", "Mirchi", 160, 300, "Extra Teekha", "Glass", "", "Lal mirchi ka bahut teekha."),
  P("Hari Mirchi ka Achar 500g", "Mirchi", 150, 280, "Teekha", "Glass", "", "Hari mirchi ka achar."),
  P("Mirchi ka Achar Bharwa 500g", "Mirchi", 180, 340, "Teekha", "Glass", "Premium", "Bharwa mirchi, masala bhara."),
  P("Mirchi ka Achar Meetha 500g", "Mirchi", 160, 300, "Mild", "Glass", "", "Meethi mirchi."),
  P("Mirchi ka Achar 1Kg Pack", "Mirchi", 280, 280, "Teekha", "Plastic", "", "1Kg mirchi pack."),
  P("Mirchi ka Achar Rajasthani 500g", "Mirchi", 170, 320, "Teekha", "Ceramic", "", "Rajasthani mirchi."),
  P("Mirchi ka Achar Punjabi 500g", "Mirchi", 170, 320, "Teekha", "Glass", "", "Punjabi mirchi."),
  P("Mirchi ka Achar Sirka Wala 500g", "Mirchi", 160, 300, "Teekha", "Glass", "", "Sirka wali mirchi."),
  P("Mirchi ka Achar Oil Free 500g", "Mirchi", 160, 300, "Medium", "Glass", "", "Bina tel ki mirchi."),
  P("Mirchi ka Achar Garlic 500g", "Mirchi", 170, 320, "Teekha", "Glass", "", "Lahsun wali mirchi."),
  P("Mirchi ka Achar Sweet Chilli 500g", "Mirchi", 170, 320, "Mild", "Glass", "", "Meethi chilli."),
  P("Amla ka Achar 500g", "Amla", 170, 320, "Medium", "Glass", "Premium", "Amla ka achar, vitamin C."),
  P("Karela ka Achar 500g", "Karela", 160, 300, "Medium", "Glass", "", "Karela ka achar, sugar walo ke liye."),
  P("Baingan ka Achar 500g", "Baingan", 150, 280, "Medium", "Glass", "", "Baingan ka achar, Bengali style."),
  P("Gobhi ka Achar 500g", "Gobhi", 140, 260, "Medium", "Glass", "", "Gobhi ka achar."),
  P("Adrak ka Achar 500g", "Adrak", 170, 320, "Medium", "Glass", "", "Adrak ka achar, sardi me best."),
  P("Imli ka Achar 500g", "Imli", 160, 300, "Mild", "Glass", "", "Imli ka khatta-meetha."),
  P("Haldi ka Achar 500g", "Haldi", 180, 340, "Mild", "Glass", "Premium", "Kacchi haldi ka achar."),
  P("Keri ka Achar 500g", "Keri", 170, 320, "Medium", "Glass", "", "Keri ka achar, Rajasthani."),
  P("Kair Sangri Achar 500g", "Other", 200, 380, "Teekha", "Ceramic", "Premium", "Rajasthani kair sangri."),
  P("Kerda ka Achar 500g", "Other", 190, 360, "Medium", "Glass", "", "Kerda ka achar."),
  P("Bamboo Shoot Achar 500g", "Other", 200, 380, "Medium", "Glass", "", "Bans ka achar."),
  P("Mushroom Achar 500g", "Other", 220, 420, "Medium", "Glass", "Premium", "Mushroom ka achar."),
  P("Chicken Achar 500g", "Other", 350, 650, "Teekha", "Glass", "Premium", "Chicken ka achar."),
  P("Mutton Achar 500g", "Other", 450, 850, "Teekha", "Glass", "Premium", "Mutton ka achar."),
  P("Fish Achar 500g", "Other", 350, 650, "Teekha", "Glass", "Premium", "Fish ka achar, Kerala style."),
  P("Prawn Achar 500g", "Other", 400, 750, "Teekha", "Glass", "Premium", "Prawn ka achar."),
  P("Achar Combo Pack - 4 Jar", "Mix", 550, 1000, "Medium", "Glass", "Bestseller", "4 jar combo - Aam + Nimbu + Mix + Mirchi.")
];

export default { FORM_CONFIG, PRODUCTS };