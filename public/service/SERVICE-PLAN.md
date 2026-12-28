# SERVICE SYSTEM - POORA PLAN

> Ye file service ke liye hai.
> Service ka dukaan (shop-templates) se koi lena dena NAHI hai.
> Sab kuch alag folder me, alag hi banega.
> Sirf login wala User common rahega, kyunki aadmi ek hi hai.
> Baki photo, gallery, location, review, wallet, sab service ka apna hoga.

---

## 1. ABHI KYA HAI (bachho wala haal)

Abhi service me sirf itna hai:

- Naam, number, area, rate
- Rate list jodna-hatana
- Booking bhejna
- Open / Band button
- Admin approve

Kami ye hai:

- Photo nahi hai, gallery nahi hai
- Location set nahi hoti, paas wala pehle nahi dikhta
- Timing nahi hai, chhutti nahi hai
- Review nahi hai, bharosa nahi banta
- Paisa ka hisaab aadha hai
- Booking ka status customer ko nahi dikhta

Isi liye ye plan hai. 50 system, 5 phase me.
Har phase deploy karke check hoga, phir agla phase.
Ek saath sab nahi thoosna, tootega.

---

## 2. FOLDER KA HISAB (sab alag)

### Customer aur karigar ke page

    public/service/
      index.html            <- saari service ki list
      create.html           <- apni service banao (apply)
      dashboard.html        <- karigar ka dashboard
      customer-view.html    <- customer ko dukaan dikhegi
      service-map.js        <- kaun si service hai, uske fields
      SERVICE-PLAN.md       <- ye file
      common/               <- service ka APNA common, dukaan wala nahi
        photo.js            <- photo upload, gallery
        location.js         <- location set, distance
        review.js           <- review, rating
        wallet.js           <- kamai ka hisaab
        notify.js           <- nayi booking ki ghanti
        share.js            <- share, QR code

### Server

    server/models/service/
      ServiceShop.js        <- karigar / dukaan
      ServiceBooking.js     <- booking (abhi ServiceShop.js ke andar hai, alag karna hai)
      ServiceReview.js      <- review
      ServiceWallet.js      <- paisa hisaab

    server/routes/service/
      service.routes.js         <- customer + karigar
      service-admin.routes.js   <- admin
      service-photo.routes.js   <- photo, gallery upload
      service-review.routes.js  <- review
      service-wallet.routes.js  <- wallet, bill

### Rule

- shop-templates ke andar kuch nahi jayega
- shop-templates se kuch uthaya nahi jayega
- Common profile, common checkout, world product: kuch nahi lagega
- Service ka data sirf service ke model me rahega
- Sirf login (User) aur token common rahega

---

## 3. PHASE 1 - DUKAAN KI PEHCHAN

Pehle ye, kyunki bina pehchan ke customer bharosa nahi karega.

| No | System | Kya hoga |
| --- | --- | --- |
| 1 | Logo photo | Dukaan ka logo, list me dikhega |
| 2 | Banner photo | Customer page ke upar badi photo |
| 3 | Malik ki photo | Karigar ka chehra, bharosa badhega |
| 4 | Gallery | Kaam ki 10 photo tak |
| 5 | Location | Map par jagah set karna |
| 6 | Range | Kitni door tak jayega, km me |
| 7 | Area list | Kaun se area / pincode me kaam karega |
| 8 | Timing | Khulne-band ka time, har din alag |
| 9 | Chhutti | Kaun se din band rehta hai |
| 10 | Experience | Kitne saal ka kaam hai |
| 11 | Bhasha | Kaun si bhasha bolta hai |
| 12 | Verification | Aadhaar / licence, admin approve karega |
| 13 | GST number | Bill ke liye |
| 14 | WhatsApp number | Call wale number se alag ho sakta hai |
| 15 | UPI ID | Paisa lene ke liye |

### Phase 1 me model me ye jodega

    logo, banner, ownerPhoto, gallery[]
    location (map wali jagah), rangeKm, areas[], pincodes[]
    timing { mon: {open, close}, tue: ..., }
    chhuttiDin[]
    experienceSaal, bhasha[]
    verification { docPhoto, status: pending/active/reject }
    gstNumber, whatsapp, upiId

### Phase 1 ke page

- Dashboard me naya tab: Photo aur Gallery
- Dashboard me naya tab: Location aur Timing
- Customer page par banner, logo, gallery, timing dikhega
- List me logo aur distance dikhega

---

## 4. PHASE 2 - CUSTOMER KO BHAROSA

| No | System | Kya hoga |
| --- | --- | --- |
| 16 | Review aur rating | Asli booking ke baad hi, nakli nahi |
| 17 | Pehle-baad photo | Kaam se pehle aur baad ki photo |
| 18 | Pure kaam ki ginati | Apne aap badhegi, haath se nahi |
| 19 | Response time | Kitni der me jawab deta hai |
| 20 | Verified badge | Admin ne kagaz dekha hai |
| 21 | Paas wala pehle | Distance ke hisaab se list |
| 22 | Search aur filter | Rate, rating, khula hai ya nahi |
| 23 | Favourite | Customer pasand wale ko bacha ke rakhe |
| 24 | Share aur QR | Dukaan ka QR, chipkane ke liye |
| 25 | Call / WhatsApp button | Seedha baat ho |

---

## 5. PHASE 3 - BOOKING KA SYSTEM

| No | System | Kya hoga |
| --- | --- | --- |
| 26 | Slot booking | Date-time chun ke booking |
| 27 | Ek time ki limit | Ek time par kitni booking lega |
| 28 | Advance paisa | Booking par UPI se advance |
| 29 | Estimate aur final bill | Pehle andaza, baad me pakka |
| 30 | Bill / invoice | Customer ko bill milega |
| 31 | Kaam shuru ki photo | Karigar photo bhejega |
| 32 | Kaam khatam ki photo | Customer haan bolega tab pura |
| 33 | Live status | Accept, raste me, pahuch gaya |
| 34 | Live location | Karigar kahan hai, customer dekhega |
| 35 | Cancel wajah ke saath | Dono taraf se |
| 36 | Repeat booking | Dobara wahi kaam ek button se |
| 37 | Reminder | Kal ka kaam hai, yaad dilana |

### Booking ke status

    new -> accept -> raste-me -> pahucha -> chalu -> done
    beech me kabhi bhi: cancel (wajah ke saath)

---

## 6. PHASE 4 - PAISA AUR HISAAB

| No | System | Kya hoga |
| --- | --- | --- |
| 38 | Wallet | Kamai ka hisaab ek jagah |
| 39 | Kamai ka graph | Roz / hafte / mahine |
| 40 | Kharcha aur munafa | Petrol, samaan ka kharcha |
| 41 | Udhaar hisaab | Kisne kitna dena hai |
| 42 | Coupon / offer | Pehli booking par chhoot |
| 43 | Package plan | Mahine me 4 baar safai wala plan |

---

## 7. PHASE 5 - BADA SYSTEM

| No | System | Kya hoga |
| --- | --- | --- |
| 44 | Helper / staff | Apne bande jodna |
| 45 | Helper ko kaam dena | Har helper ki alag list |
| 46 | Notification | Nayi booking aate hi ghanti |
| 47 | Chat | Customer se baat, app ke andar |
| 48 | Subscription | Free me 10 booking, phir plan |
| 49 | Admin ka hisaab | Kaun kitna kama raha hai |
| 50 | Report | Kaun si service sabse zyada chal rahi hai |

---

## 8. KAAM KARNE KA TAREEKA

1. Ek phase ek baar me. Phase khatam, deploy, check, phir agla.
2. Har file full code me jayegi. Aadha tukda nahi.
3. Badi file hisso me jayegi, par poori jayegi.
4. Jo chal raha hai use nahi todna. Naya jodna hai, purana hatana nahi.
5. Model me naya field jodega to purani dukaan band nahi hogi,
   khaali rahega, dashboard se bhar lega.
6. Admin wala check abhi hata hai. Admin login bane tab wapas lagega.
   Ye baat bhoolni nahi hai.
7. next() wala purana tareeka model me nahi chalega.
   Naye Mongoose me wo toot-ta hai, booking par 500 aata hai.

---

## 9. ABHI KAHAN ATKE HAIN

- [x] Apply karne par request admin ko dikhna
- [x] Admin approve karna
- [ ] Booking par 500, next wali galti theek karna
- [ ] Phase 1: model me pehchan wale field jodna
- [ ] Phase 1: dashboard me photo, gallery, location, timing
- [ ] Phase 1: customer ko ye sab dikhana

---

## 10. AGLE KADAM

1. Booking wali galti theek karke deploy, booking bhej ke check.
2. Phase 1 ka model, full file.
3. Photo upload ka route, service ka apna.
4. Dashboard ke naye tab.
5. Customer page par dikhana.
6. Phir Phase 2.