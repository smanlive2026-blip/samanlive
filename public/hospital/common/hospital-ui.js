// LOCATION: public/hospital/common/hospital-ui.js - SEHATLIVE - COMMON UI - V2
// RULE: Ek hi File - Footer + Bottom Nav + SOS Button - Sab Hospital Page pe lagega
// KAAM: Isko kisi bhi Hospital Page me <script src="/hospital/common/hospital-ui.js"></script> daal do - Footer + Nav khud aa jayega - Har Page me alag se likhne ki zaroorat nahi
// RULE: Doctor ka Phone kabhi nahi dikhega - SOS sirf Ambulance Page pe bhejega
// FIX V2: 1) Bottom Nav se Doctor Dashboard ka Button HATA DIYA - Pehle Patient bhi ⚙️ dabake Doctor Dashboard me ghus jata tha - Wahi gadbad thi 2) 5va Button ab ⚙️ Setting hai - Patient ki apni Setting kholega - Doctor Dashboard ab sirf /hospital/dashboard/?type=doctor se khulega 3) Dashboard wale Page pe ye Nav kabhi nahi lagega - Dashboard ka apna Nav alag hai
(function(){
  if(window.__SL_HOSP_UI__) return; window.__SL_HOSP_UI__ = 1;

  // FIX V2 - Dashboard wale Page pe ye Nav mat lagao - Dashboard ka apna Nav / Tabs alag hain - Nahi toh 2 Nav ek saath dikhenge
  var _p = location.pathname || '';
  if(_p.indexOf('/hospital/dashboard/') >= 0) return;

  // ===== CSS - Ek baar inject hoga =====
  var css = `
  .sl-bottom-nav{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#0f172a;display:flex;justify-content:space-around;padding:8px 4px calc(8px + env(safe-area-inset-bottom));border-top:2px solid #16a34a}
  .sl-bottom-nav a{flex:1;text-align:center;color:#94a3b8;text-decoration:none;font-size:10px;font-weight:800;padding:4px 2px;border-radius:10px}
  .sl-bottom-nav a span{display:block;font-size:20px;line-height:1.2}
  .sl-bottom-nav a.on{color:#fff;background:#16a34a}
  .sl-footer{background:#0f172a;color:#cbd5e1;padding:20px 16px 90px;margin-top:18px;font-size:13px}
  .sl-footer b{color:#fff;font-size:15px}
  .sl-footer a{color:#86efac;text-decoration:none;font-weight:700}
  .sl-footer .flinks{display:flex;flex-wrap:wrap;gap:8px 14px;margin:10px 0}
  .sl-footer .flinks a{font-size:12px}
  .sl-footer .fsmall{font-size:11px;color:#64748b;margin-top:10px}
  .sl-sos{position:fixed;right:14px;bottom:78px;z-index:60;background:#dc2626;color:#fff;border:none;width:58px;height:58px;border-radius:50%;font-size:26px;box-shadow:0 6px 16px rgba(220,38,38,.5);cursor:pointer}
  body{padding-bottom:0 !important}
  `;
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ===== Kahan khade hain - Nav me wahi Active dikhega =====
  var path = location.pathname || '';
  function on(p){ return path.indexOf(p) >= 0 ? 'on' : ''; }

  // ===== Bottom Nav - Home / Search / My Booking / Doctor / Setting - PATIENT WALA NAV =====
  // FIX V2 - Yahan Doctor Dashboard ka Link KABHI NAHI aayega - Patient ka Nav hai - Doctor Dashboard sirf Doctor ke liye hai, /hospital/dashboard/?type=doctor se khulega
  var nav = document.createElement('div');
  nav.className = 'sl-bottom-nav';
  nav.innerHTML =
    '<a href="/hospital/" class="'+on('/hospital/')+'"><span>🏠</span>Home</a>' +
    '<a href="/hospital/search.html" class="'+on('search')+'"><span>🔍</span>Search</a>' +
    '<a href="/hospital/my.html" class="'+on('/my.html')+'"><span>📅</span>My Booking</a>' +
    '<a href="/hospital/doctor-detail.html" class="'+on('doctor-detail')+'"><span>👨‍⚕️</span>Doctor</a>' +
    '<a href="/profile/settings.html" class="'+on('/profile/settings')+'"><span>⚙️</span>Setting</a>';
  document.body.appendChild(nav);

  // ===== SOS Button - Ambulance Page pe bhejega =====
  var sos = document.createElement('button');
  sos.className = 'sl-sos'; sos.title = 'Emergency - Ambulance Bulao'; sos.innerText = '🚨';
  sos.onclick = function(){ location.href = '/hospital/ambulance.html'; };
  document.body.appendChild(sos);

  // ===== Footer - About / Help / Terms / Privacy / Contact / Report =====
  var ft = document.createElement('div');
  ft.className = 'sl-footer';
  ft.innerHTML =
    '<b>🩺 SehatLive - SamanLive</b><br><span>Doctor, Hospital, Lab, Pharmacy, Ambulance - Ek hi jagah.</span>' +
    '<div class="flinks">' +
    '<a href="/hospital/">🏠 Home</a>' +
    '<a href="/hospital/search.html">🔍 Doctor Search</a>' +
    '<a href="/hospital/my.html">📅 My Booking</a>' +
    '<a href="/hospital/ambulance.html">🚨 Ambulance</a>' +
    '<a href="/hospital/blood.html">🩸 Blood Bank</a>' +
    '<a href="/hospital/lab.html">🧪 Lab Test</a>' +
    '<a href="/hospital/pharmacy.html">💊 Pharmacy</a>' +
    '</div>' +
    '<div class="flinks">' +
    '<a href="/hospital/help.html">❓ Help / Support</a>' +
    '<a href="/hospital/about.html">ℹ️ About SehatLive</a>' +
    '<a href="/hospital/terms.html">📜 Terms</a>' +
    '<a href="/hospital/privacy.html">🔒 Privacy Policy</a>' +
    '<a href="/hospital/refund.html">💰 Refund Policy</a>' +
    '<a href="/hospital/contact.html">📞 Contact</a>' +
    '<a href="/hospital/report.html">🚩 Report Doctor</a>' +
    '</div>' +
    '<div class="fsmall">⚠️ Emergency me 108 pe Call karo. Ye App Doctor ki salah ki jagah nahi hai - Badi problem me turant Hospital jao.<br>© 2026 SehatLive - SamanLive - Surat, Gujarat</div>';
  document.body.appendChild(ft);
})();