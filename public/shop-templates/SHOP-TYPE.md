# DUKAAN KE TYPE - SIRF PRODUCT YA DONO

> Ye file sirf ye batati hai ki kaun si dukaan
> sirf product bechti hai aur kaun si dono,
> product bhi aur service bhi.
> Kul dukaan 69 hain. 30 sirf product, 32 dono, 7 sirf service.

---

## 1. SIRF PRODUCT BECHNE WALI (30)

### Matlab kya hai
- Sirf saman biktा hai, kaam nahi hota
- Grahak saman leta hai, paisa deta hai, baat khatam
- Booking nahi hoti, mistri nahi jata, repair nahi hota
- Dashboard me sirf product, order, hisaab hoga
- Service system se koi lena dena nahi

### Kaun kaun si hain
Roz ka saman:
- kirana, patanjali, grocery-sweet, pansari

Khana peena:
- sabji, fruit, meat, juice, tea, thela, achar-shop

Kapda aur pehnawa:
- child-clothes, kids-wear, winter-wear, saree-shop,
  fabric-shop, kambal-shop, mat-shop, purse

Ghar ka saman:
- bartan, plastic, ply-board, brick, murti-shop, puja,
  handicraft, toy-shop

Baaki:
- stationery, sports, fuel

### Pehchan
- bechtaHai = true
- kaamKartaHai = false
- serviceShopId = khali

---

## 2. DONO BECHNE WALI - PRODUCT + SERVICE (32)

### Matlab kya hai
- Saman bhi biktा hai aur kaam bhi hota hai
- Grahak saman bhi le sakta hai, kaam bhi book kar sakta hai
- Ek dukaan, ek login, ek page
- Dashboard me product wala tab bhi, booking wala tab bhi
- Booking service system me jati hai, taar judi hoti hai
- Bill ek ban sakta hai, saman + kaam mila ke

### Kaun kaun si hain
Bechna + Repair:
- mobile, electronics, auto, battery, watch-shop

Dukaan par bechna + Order lena:
- bakery, halwai, pizza, dairy, chakki

Bechna + Check / Repair:
- optical, jewellery, vet-shop

Saman bechna + Mistri bhejna:
- paint-shop, hardware, sanitary, tiles, door-shop

Naap wala kaam:
- cloth, suit-shop, tripal-shop, footwear, mochi,
  furniture, charpai-shop, mattress-shop

Appointment wala:
- salon, beauty

Date wala:
- flower, decoration-shop, nursery, krishi

### Pehchan
- bechtaHai = true
- kaamKartaHai = true
- serviceShopId = service wali dukaan ki ID

---

## 3. SIRF SERVICE WALI (7) - YAAD KE LIYE

Ye is file ka hissa nahi hain, sirf ginati poori karne ke liye hain.
Ye service system me hain, dukaan wale me nahi honi chahiye.

- csc, logistics, painting, photo-studio,
  plumbing, rental, vet-clinic

### Pehchan
- bechtaHai = false
- kaamKartaHai = true
- Dukaan wali ID khali, sirf service wali ID

---

## 4. FARAK EK NAZAR ME

| Baat | Sirf Product | Dono |
| --- | --- | --- |
| Saman biktा hai | Haan | Haan |
| Kaam book hota hai | Nahi | Haan |
| Mistri / repair | Nahi | Haan |
| Dashboard | Product wala | Hybrid wala |
| Grahak page | Sirf saman | Saman + Kaam, do button |
| Service system se taar | Nahi | Haan |
| Bill | Sirf saman ka | Saman + kaam ek saath |

---

## 5. NAYI DUKAAN AAYE TO KAISE TAY KAREIN

Ek sawal puchho: kya ye dukaan wala grahak ke liye
kuch karke bhi deta hai, ya sirf saman deta hai?

- Sirf saman deta hai = sirf product wali
- Saman bhi deta hai aur karke bhi deta hai = dono wali
- Sirf karke deta hai, saman nahi = sirf service wali

Example:
- Kirana wala sirf saman deta hai = sirf product
- Mobile wala phone bhi bechta hai, thik bhi karta hai = dono
- Plumber sirf kaam karta hai = sirf service
- Paint wala rang bhi bechta hai, painter bhi bhejta hai = dono
- Sabji wala sirf sabji deta hai = sirf product

---

## 6. GINATI

- Sirf product: 30
- Dono: 32
- Sirf service: 7
- Kul: 69