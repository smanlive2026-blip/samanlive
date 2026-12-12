Haan bhai, bilkul sahi bol raha hai. Pehle *1 hi MD file* pakki kar lete hain, uske baad hi code likhenge, taaki baad me gadbad na ho.

Is file ko is naam se rakh de:
*`public/hospital/SEHATLIVE-RULES.md`*

Copy karke pura paste kar de, kuch mat kaatna.
# SEHATLIVE - SINGLE RULE FILE - V1 FINAL
# Brand: SehatLive
# Tagline: Sehat ka sab kuch, Ek hi jagah.
# Location: public/hospital/SEHATLIVE-RULES.md
# RULE: Code likhne se pehle ye file padhni hai. Iske bahar ka code nahi likhna hai.
# Date: 12 Dec 2026

---

## 0. BRAND KA RULE - SABSE PEHLE YE SAMAJH LO

- SehatLive alag brand hai, SamanLive se alag hai.
- SamanLive = Dukaan / Saman / Delivery / Paisa
- SehatLive = Hospital / Clinic / Lab / Doctor / Dawai / Ambulance / Blood Bank
- Dono ka dikhna alag hoga, rang alag hoga, logo alag hoga.
- Dono ka Login 1 hi hoga. Alag Login kabhi nahi banega.
- SamanLive ka rang: Orange / Black - SehatLive me kabhi use nahi hoga.
- SehatLive ka rang: Green (#16a34a) + Teal (#0d9488) + White + Light Green Background (#f0fdf4)
- SehatLive ka logo: Green Box me White "+" - SamanLive wala logo kabhi use nahi hoga.
- Language: Hinglish hi rahegi. English me lambi line nahi likhni hai.
    - Sahi: "Hospital dhundho", "Doctor chuno", "Appointment Book karo"
    - Galat: "Find the best healthcare provider near you"
- Mobile pehle banega, Desktop baad me. Pehle Mobile ka design pakka hoga.

---

## 1. FOLDER STRUCTURE - SHOP TEMPLATE JAISA HI BANEGA

- Shop me jaise bana hua hai, waise hi Hospital me banega. Naya pattern invent nahi karna hai.
- Ek file me 2 kaam nahi karne hain. Hospital wali file me Clinic ka kaam nahi aayega.
- Chahe kitni bhi file banani pade, sab alag-alag banegi. Chhota karke mix nahi karna hai.

public/
  index.html - SamanLive Main App - HAATH NAHI LAGANA - Sirf Service me SehatLive ka card jodna hai
  hospital/
    SEHATLIVE-RULES.md - YE FILE - Isi folder me rahegi
    index.html - SehatLive ka Main App - Home - 8 Service Card
    search.html - Search - Hospital / Clinic / Lab / Doctor / Pharmacy
    detail.html - Ek Hospital / Clinic ka Detail + Doctor List
    book.html - Appointment Book Karo
    my.html - Meri Sehat - Meri Appointment + Meri Dawai Order
    pharmacy.html - Dawai Search + Order
    ambulance.html - Ambulance List + Book
    blood.html - Blood Bank List + Request
    business.html - SehatLive Business Join - 8 Card wala - Request bhejo
    dashboard/
      hospital-dashboard.html - Hospital Owner ka Dashboard
      clinic-dashboard.html - Clinic Owner ka Dashboard
      lab-dashboard.html - Lab Owner ka Dashboard
      doctor-dashboard.html - Doctor ka Dashboard
      pharmacy-dashboard.html - Medical Store Owner ka Dashboard
    admin/
      dashboard.html - Admin ka Dashboard - Sab Control Yahi Se

  hospital-templates/
    common/
      core/
        hospital-core.js - Hospital ka Common - Search, Filter, Card Banana - Common Logic
        admin-core.js - Admin Control ke liye - RULE 7 dekho
        api-core.js - Hospital API call ka Common - Token + Headers 1 jagah se
        appointment-core.js - Appointment Book / Cancel / Reschedule - Common
        pharmacy-core.js - Dawai Cart - Add / Remove / Total - CartCore jaisa hi

server/
  routes/
    auth.js - PURANA WALA HI - Login 1 hi rahega - Isme haath nahi lagana, sirf business me hospital jodna hai
    hospital/
      hospitals.js - Hospital CRUD + List + Detail + Request + Admin Approve/Reject
      clinics.js - Clinic CRUD - Hospital se alag file, mix nahi karni
      labs.js - Lab CRUD
      doctors.js - Doctor CRUD + List
      appointments.js - Appointment Book / My / Hospital List / Status
      pharmacy.js - Dawai / Medicine CRUD + Order
      diagnostics.js - Test CRUD - Blood Test, X-Ray, MRI, CT Scan
      ambulance.js - Ambulance CRUD + Book
      blood-bank.js - Blood Bank CRUD + Request
      admin.js - Admin Control - Sab Approve / Reject / Block - Yahi se
  models/
    hospital/
      Hospital.js - Bade Hospital
      Clinic.js - Chhoti Clinic
      Lab.js - Lab
      Doctor.js - Doctor
      Appointment.js - Appointment
      Medicine.js - Dawai
      DiagnosticTest.js - Test
      Ambulance.js - Ambulance
      BloodBank.js - Blood Bank
      HospitalBusinessRequest.js - Hospital / Clinic / Lab Join Request

---

## 2. AUTH KA RULE - 1 LOGIN, 1 TOKEN, KOI ALAG LOGIN NAHI

- Login sirf Main App me hoga - `/api/auth/login-phone` - wahi wala jo V2 me pakka kiya hai.
- Token 1 hi hai - `AuthCore` - `SL_TOKEN` Cookie wala.
- Hospital / Clinic / Lab / Doctor / Pharmacy - kisi ka alag token NAHI banega.
- `productManagerToken`, `managerId`, `hospitalToken`, `doctorToken` - aisa kuch bhi kabhi nahi banega.
- Kisi bhi Dashboard me Login check aise hi hoga:
  ```js
  if (!window.AuthCore || !window.AuthCore.getToken()) return window.AuthCore.requireLogin();
  const token = window.AuthCore.getToken();
- API call me Header aise hi jayega:
  headers: window.AuthCore.getHeaders()
  // isme Authorization: Bearer + x-buyer-id + x-role apne aap aa jayega
- Logout aise hi hoga:
  window.AuthCore.logout();
  location.href = '/';
- `localStorage.getItem('hospitalId')` / `localStorage.getItem('doctorId')` se ID nahi leni hai.
- ID aise leni hai:
  // 1. Pehle AuthCore.getBusiness() se - Login ke baad Business me aa jayega
  const b = window.AuthCore.getBusiness();
  const myHospitalId = b && b.hospitals && b.hospitals[0] && b.hospitals[0]._id;
  // 2. Nahi mile toh URL se - ?hospitalId=xxx
  const hospitalId = new URLSearchParams(location.search).get('hospitalId') || myHospitalId || '';
- Login ke baad `AuthCore.getBusiness()` me ye sab aayega:
  business = {
    shops: [], manager: null, productManager: null,
    hospitals: [], clinics: [], labs: [], pharmacies: [],
    doctor: null, requests: [], roles: []
  }
- `server/routes/auth.js` me `getBusinessForPhone()` me Hospital / Clinic / Lab / Doctor bhi jodna hai - Phone se dhundhna hai.

---

## 3. PROFILE HI HUB HOGA - PROFILE ME 2 SECTION HONGE
Profile Page - /profile.html
  |
  |-- 💼 Business - Join & Earn - SamanLive wala - PURANA WALA - Haath nahi lagana
  |     Shop / Area Manager / Product Manager / Executive / Delivery
  |
  |-- 🏥 SehatLive - Join & Earn - NAYA - HAMESHA DIKHEGA, SABKO DIKHEGA
  |     -> Click karo -> /hospital/business.html khulega
  |     -> 8 Card honge - Hospital, Clinic, Lab, Doctor, Pharmacy, Diagnostics, Ambulance, Blood Bank
  |     -> Card chuno -> Form bharo -> Request Admin ke paas jayegi
  |     -> Customer bhi kal ko Hospital wala ban sakta hai - Ye card kabhi chhupana nahi hai
  |
  |-- 🏥 Mera SehatLive - SIRF APPROVE WALE KO DIKHEGA
  |     -> Hospital Approve hua toh - Mera Hospital -> Dashboard
  |     -> Clinic Approve hui toh - Meri Clinic -> Dashboard
  |     -> Lab Approve hua toh - Meri Lab -> Dashboard
  |     -> Doctor Approve hua toh - Mera Doctor Dashboard
  |     -> Pharmacy Approve hui toh - Meri Pharmacy -> Dashboard
- Join wala card = Naye logo ke liye, hamesha khula.
- Mera wala = Purane / Approve walo ke liye, uske baad dikhega.
- Dono ek saath rahenge, ek dusre ko kaat-enge nahi.

---

## 4. ISME SAB AAYEGA - KOI CHEEZ CHHODNI NAHI HAI

- 1. 🏥 Bade Hospital - ICU, OT, Emergency, Ward, Bed Count, Facilities
- 2. 🩺 Clinic - Chhoti Clinic - Gali / Mohalla wali - Fees, Time, Din, Specialization
- 3. 🧪 Lab - Blood Test Lab - Test List + Price
- 4. 🔬 Diagnostics - X-Ray, MRI, CT Scan, Ultrasound, ECG, Sugar, BP
- 5. 👨‍⚕️ Doctor - General, Child, Skin, Heart, Bone, Eye, Dental, Women, Physio, Other
- 6. 💊 Pharmacy / Medical Store - Dawai Search + Order + Home Delivery + Prescription Upload (baad me)
- 7. 🚑 Ambulance - Normal + ICU Ambulance - Phone se Book
- 8. 🩸 Blood Bank - Blood Group Wise - A+, A-, B+, B-, O+, O-, AB+, AB-
- 9. 🏥 Nursing / Home Care - Ghar pe Nurse, Ghar pe Doctor - Baad me banega, par jagah chhod ke rakhni hai
- 10. 🦷 Dental / Eye / Physio - Chhote Specialist Clinic - Clinic me hi aayenge, alag folder nahi banega

---

## 5. DATA KA RULE - PHONE HI PEHCHAN HAI

- Hospital / Clinic / Lab / Doctor / Pharmacy - sabki pehchan Phone hogi, Email NAHI.
- Phone hamesha aakhri 10 digit hoga - +91 / 0 kat jayega.
- Har Model me ye function hoga:
  function normPhone(v){
    if(v === undefined || v === null) return v;
    const d = String(v).replace(/\D/g,'');
    if(!d) return v;
    return d.length > 10 ? d.slice(-10) : d;
  }
- Ek Phone pe Ek se Zyada Business ho sakta hai.
    - Ek aadmi ka Hospital bhi ho sakta hai, Clinic bhi, Lab bhi.
    - Isliye `phone` / `ownerPhone` pe `unique: true` kabhi nahi lagana hai.
- Har Model me ye 3 field honge:
    - `status`: 'pending' | 'approved' | 'rejected' | 'blocked' - Default 'pending' hoga.
    - `rejectReason`: String - Reject kiya toh wajah likhni hai.
    - `createdAt` / `updatedAt`: timestamps: true se apne aap aayega.
- Location hamesha aise hoga:
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0,0] } // [lng, lat] - Pehle lng, phir lat - Ulta mat karna
  }
- Index hamesha lagana hai:
  schema.index({ ownerPhone: 1 });
  schema.index({ city: 1 });
  schema.index({ status: 1 });
  schema.index({ location: '2dsphere' });
---

## 6. MODEL KA RULE - HAR MODEL ALAG FILE ME HOGA

- Hospital.js - Hospital ka Model - Clinic ka kaam isme nahi aayega.
- Clinic.js - Clinic ka Model - Hospital se alag, par field same pattern ke honge.
- Doctor.js - Doctor ka Model - Hospital se alag hai, Clinic se alag hai.
- Appointment.js - Appointment ka Model - Order jaisa hai, par Order nahi hai. Order me saman aata hai, isme aadmi jata hai.
- Medicine.js - Dawai ka Model - Product jaisa hai, par Product nahi hai. Dawai me Expiry + Power + Company hoti hai.
- Har Model ke upar ye 2 line hongi:
  // LOCATION: server/models/hospital/XXX.js - SEHATLIVE - V1
  // RULE: Phone hi pehchan hai - aakhri 10 digit. Email kabhi pehchan nahi hai.
### Appointment Model - Fix Field
hospitalId, hospitalName, hospitalKind,
doctorId, doctorName, specialization,
patientName, patientPhone, patientAge, patientGender, userId,
date (2026-12-13), time (10:00), reason,
status: pending | confirmed | completed | cancelled | rejected - Default pending,
fees, paymentMode: cash | upi | online - Default cash,
notes
- Ek hi Doctor / Hospital pe ek hi Time pe 2 Appointment nahi honi chahiye - Book karte waqt `dup` check karna hai.
- Patient ka Phone + UserId dono save karna hai - taaki `My Appointment` me dono se mil jaye.

### Medicine Model - Fix Field
name, company, power (500mg), type (Tablet / Syrup / Injection),
price, mrp, stock, expiry, photo,
pharmacyId, pharmacyName,
status: pending | approved | rejected | blocked
---

## 7. ADMIN CONTROL - ADMIN-CORE.JS - ALAG FUNCTION BANEGA

- Admin ke liye alag se `hospital-templates/common/core/admin-core.js` banega.
- Admin sab kuch yahi se control karega, alag-alag jagah jaake nahi.
- Server me bhi `server/routes/hospital/admin.js` hoga.
AdminCore = {
  approveHospital(id),
  rejectHospital(id, reason),
  blockHospital(id),
  approveClinic(id),
  approveLab(id),
  approveDoctor(id),
  approvePharmacy(id),
  approveAppointment(id),
  getAllRequests(),
  getAllHospitals(),
  getStats() // Kitne Hospital, Kitni Clinic, Kitni Appointment - Sab Count
}
- Admin check aise hoga: `req.user.role === 'admin'` - bas, aur kuch nahi.
- Admin ka Token bhi wahi 1 Token hoga - Alag Admin Token NAHI banega.
- Frontend me Admin ka button tabhi dikhega jab `AuthCore.getUser().role === 'admin'` hoga.

---

## 8. API KA RULE - HAR ROUTE ALAG FILE ME HOGA

- Har Route file ke upar ye 2 line hongi:
  // LOCATION: server/routes/hospital/XXX.js - SEHATLIVE - V1
  // RULE: Auth 1 hi hai - Main wala AuthCore Token. Alag Token kabhi nahi banega.
- Public API - Bina Login ke chalegi:
    - `GET /api/hospital/list?type=hospital&city=&q=` - Sirf `status: 'approved'` wale dikhenge. Pending wale kabhi List me nahi dikhenge.
    - `GET /api/hospital/detail?id=xxx` - Ek ka Detail + Doctor List
    - `GET /api/hospital/doctors?specialization=&city=&q=` - Sab Doctor - Sirf Approved wale
- Protected API - Login chahiye - `authenticateToken` lagega:
    - `POST /api/hospital/request` - Hospital / Clinic Jodne ki Request
    - `POST /api/hospital/appointment/book` - Appointment Book
    - `GET /api/hospital/appointment/my` - Meri Appointment - Patient dekhega
    - `GET /api/hospital/appointment/hospital?hospitalId=xxx` - Hospital wala apni Appointment dekhega
    - `POST /api/hospital/appointment/status` - Hospital / Doctor Status badlega - pending / confirmed / completed / cancelled / rejected
- Admin Only API - Login + Admin chahiye:
    - `POST /api/hospital/admin/approve` - Approve
    - `POST /api/hospital/admin/reject` - Reject + Reason
    - `POST /api/hospital/admin/block` - Block
- Server me `server/index.js` ya `server/app.js` me ye line jodni hai:
  app.use('/api/hospital', require('./routes/hospital/hospitals'));
  app.use('/api/hospital/appointment', require('./routes/hospital/appointments'));
  app.use('/api/hospital/admin', require('./routes/hospital/admin'));
- Har API ka jawab aisa hi hoga:
  // Success
  res.json({ success: true, hospitals: [...] });
  // Fail
  res.status(400).json({ success: false, error: 'Naam + Phone dalo' });
- `success: false` pe `error` hi bhejna hai, `message` nahi. Frontend me `data.error || data.message` se padhna hai.

---

## 9. FRONTEND KA RULE - HAR PAGE ALAG FILE ME HOGA

- Har Page ke upar ye hoga:
  <!-- LOCATION: public/hospital/XXX.html - SEHATLIVE - V1 -->
- Har Page me ye 2 Script honge, upar se neeche isi order me:
  <script src="/shop-templates/common/core/auth-core.js"></script>
  <script> /* Page ka Logic */ </script>
- Koi bhi Page `localStorage.getItem('hospitalToken')` nahi padhega.
- Koi bhi Page `fetch()` me `Authorization` haath se nahi likhega - `AuthCore.getHeaders()` se lega.
- Search Page me Filter aise hoga:
    - Type Chip: Sab | Hospital | Clinic | Lab | Doctor | Pharmacy
    - Search Box: Naam se - `q` se
    - City Filter: Baad me jodega, pehle Type + Naam hi kaafi hai.
- Detail Page me ye sab dikhega:
    - Photo / Cover, Naam, Kind, City, Area, Address, Phone
    - Facilities - Pill me - ICU, OT, Emergency, Ward
    - Bed Count, Time - Open / Close
    - Doctor List - Us Hospital ke Doctor - Click karo toh Book Page pe jao
    - Book Button - Neeche Fixed - `📅 Appointment Book Karo`
- Book Page me ye sab hoga:
    - Patient Naam, Phone (10 digit), Age, Gender, Date, Time Slot, Reason
    - Time Slot Fix honge: 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 16:00, 16:30, 17:00, 17:30, 18:00, 18:30, 19:00
    - Date me Aaj se pehle ki Date nahi leni hai - `min = Aaj ki Date`
    - Login wala User ho toh Naam + Phone apne aap bhar jayega - `AuthCore.getUser()` se
    - Book karte waqt pehle Login check karna hai - Nahi hai toh `AuthCore.requireLogin()` se Main App pe bhejna hai
    - Book hone ke baad `alert` + `/hospital/my.html` pe bhejna hai
- My Page me ye sab dikhega:
    - Meri Appointment List - Date + Time + Hospital + Doctor + Status Pill
    - Status Pill ka Rang: pending = Yellow, confirmed = Green, completed = Blue, cancelled / rejected = Red
    - Cancel Button - Sirf pending / confirmed wali pe dikhega

---

## 10. COMMON CHEEZ DOBARA NAHI BANANI HAI

- AuthCore - Dobara NAHI banana - Main wala hi use hoga.
- ProfileCore - Dobara NAHI banana - Main wala hi use hoga.
- CartCore - Dawai ke liye COPY karke `pharmacy-core.js` banana hai, par Logic wahi rahega - Add, Remove, Total.
- Location - Wahi `location.core.js` use hoga - Nearby Hospital bhi wahi se nikalega.
- Payment - Wahi Payment wala Logic use hoga - UPI / Cash - Naya Payment NAHI banana.

---

## 11. KAAM KA ORDER - AISE BANEGA - KOI STEP SKIP NAHI KARNA HAI

- STEP 0: Ye MD File - SEHATLIVE-RULES.md - Pakki - DONE
- STEP 1: Folder + Brand Name + Home Page - DONE - public/hospital/index.html
- STEP 2: Model + Route - Hospital + Clinic + Doctor - DONE
- STEP 3: Frontend - Search + Detail + Book Appointment - DONE
- STEP 4: My Page + Hospital Dashboard - Meri Appointment List + Hospital wala apni Appointment dekhega, Confirm / Cancel karega
- STEP 5: Pharmacy - Dawai Search + Order - Medicine Model + Pharmacy Route + pharmacy.html
- STEP 6: Lab + Diagnostics - Test List + Book - Lab Model + Test Route + lab.html
- STEP 7: Ambulance + Blood Bank - Ambulance Model + Blood Model + ambulance.html + blood.html
- STEP 8: Business Join - Hospital Business Page - 8 Card wala - Request -> Admin Approve -> Dashboard
- STEP 9: Admin Dashboard - Sab Control - Approve / Reject / Block / Stats
- STEP 10: Profile me SehatLive Card Jodna + Index ke Service me SehatLive Trending Card Jodna
- STEP 11: Final Testing - Login -> Search -> Book -> Confirm -> My Page - Pura Flow 1 baar chala ke dekhna hai

---

## 12. GALTIYAAN JO DOBARA NAHI KARNI HAIN

- Alag Token mat banana - Auth ka lafda dobara nahi karna hai.
- Pending wala Hospital List me mat dikhana - Sirf Approved wala dikhega.
- Ek file me 2 kaam mat karna - Hospital wali file me Clinic ka kaam nahi aayega.
- Phone ko Email se mat jodna - Phone hi pehchan hai.
- Location me [lat, lng] ulta mat karna - Hamesha [lng, lat] hoga.
- `unique: true` Phone pe mat lagana - Ek Phone pe Ek se Zyada Business ho sakta hai.
- SamanLive wala Orange / Black rang SehatLive me mat lagana.
- English me lambi line mat likhna - Hinglish me likhna hai.
- Bina MD File padhe code mat likhna - Pehle ye file, phir code.

---

Bhai, **ye wali MD file `public/hospital/SEHATLIVE-RULES.md` me daal de.**

Ab iske baad jo bhi code likhenge, isi file se likhenge, gadbad nahi hogi.

Bata, **ye file daal di?** Ab **STEP 4** karun - `my.html` + Hospital Dashboard wala?