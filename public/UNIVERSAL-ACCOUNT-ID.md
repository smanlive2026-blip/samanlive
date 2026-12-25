# UNIVERSAL ACCOUNT ID SYSTEM

## Project Rule

**Ek aadmi = Ek Universal Account**

Mobile number aadmi ki permanent pehchan nahi hai.
Mobile number sirf login aur contact ke liye hai.

Asli pehchan hogi:

```text
Universal User ID
Example: SLU-8K4P2X9
```

Ye ID kabhi change nahi hogi.
Mobile number change ho jaye, naam change ho jaye,
phir bhi saara purana data isi ID se juda rahega.

---

# 1. Teen ID Hamesha Alag Rakho

## 1.1 User ID

Aadmi ki permanent pehchan.

```text
SLU-8K4P2X9
```

Use:

- Customer order
- My Bills
- My Bookings
- Hotel owner
- Shop owner
- Hospital patient
- Doctor
- Staff
- Manager
- Delivery boy

## 1.2 Business ID

Hotel, shop, hospital, clinic, medical, lab aadi ki pehchan.

```text
Hotel ID
Shop ID
Hospital ID
Clinic ID
```

Ek user ke paas kai business ho sakte hain.

Example:

```text
User ID: SLU-8K4P2X9

Business:
- Hotel ID: 64f...
- Shop ID: 64a...
- Hospital ID: 64b...
```

## 1.3 Order / Bill ID

Har order aur bill ki apni ID hogi.

Bill customer se User ID dwara judega.
Bill business se Business ID dwara judega.

```text
Bill
- customerUserId
- businessId
- billNo
- orderId
```

---

# 2. Mobile Number Ka Kaam

Mobile number sirf in kaamon ke liye hai:

- OTP login
- Customer ko call karna
- WhatsApp message
- Order ke samay contact
- Guest bill ko baad me account se jodna

Mobile number in kaamon ke liye primary pehchan nahi hoga:

- Bill profile me bhejna
- Order ka malik decide karna
- Hotel ka owner decide karna
- Staff ki pehchan
- Purana data dhoondhna

## Rule

```text
Phone = Contact
User ID = Pehchan
```

Mobile number darwaza hai.
Universal ID ghar hai.
Darwaza badal sakta hai, ghar nahi badalna chahiye.

---

# 3. User Model

Har user ke paas ye cheezein hongi:

```js
{
  _id: ObjectId,
  universalId: "SLU-8K4P2X9",
  name: "Ramesh Kumar",
  phone: "9876543210",
  email: "",
  photo: "",
  role: "customer",
  isActive: true,
  createdAt: Date,
  updatedAt: Date
}
```

## Universal ID Rules

- Har user ki ID alag hogi
- ID kabhi change nahi hogi
- ID delete karke dobara kisi aur ko nahi milegi
- ID mobile number se nahi banegi
- ID naam se nahi banegi
- ID random aur unique hogi
- Database me unique index hoga

Example format:

```text
SLU-8K4P2X9
SLU-K7M4Q2A
SLU-9X2P7KD
```

Database ke andar asli relation ke liye MongoDB `_id` use hoga.
Customer ko dikhane ke liye `universalId` use hogi.

---

# 4. Ek Account, Kai Role

Ek aadmi ke kai role ho sakte hain.

```text
SLU-8K4P2X9
- Customer
- Hotel Owner
- Shop Owner
- Hospital Staff
```

Har role ke liye naya account nahi banega.

Galat system:

```text
Customer account alag
Hotel account alag
Shop account alag
Staff account alag
```

Sahi system:

```text
Ek User Account
Uske andar kai Business aur kai Role
```

---

# 5. Business Owner

Har business me owner ki User ID save hogi.

Hotel example:

```js
{
  _id: ObjectId,
  hotelName: "Sharma Dhaba",
  ownerUserId: ObjectId,
  ownerUniversalId: "SLU-8K4P2X9",
  phone: "9876543210"
}
```

Shop example:

```js
{
  _id: ObjectId,
  shopName: "Ramesh Kirana",
  ownerUserId: ObjectId,
  ownerUniversalId: "SLU-8K4P2X9",
  phone: "9876543210"
}
```

Business ka phone contact ke liye hai.
Owner ki pehchan `ownerUserId` hai.

Owner mobile number badal de to bhi business usi ka rahega.

---

# 6. Staff System

Staff ka bhi apna Universal Account hoga.

Staff ko business se alag membership record dwara jodo.

```js
{
  businessId: ObjectId,
  businessType: "hotel",
  userId: ObjectId,
  universalId: "SLU-K7M4Q2A",
  role: "waiter",
  permissions: [
    "order-view",
    "order-served"
  ],
  isActive: true,
  joinedAt: Date,
  leftAt: null
}
```

Staff hotel chhod de to:

```text
isActive = false
```

Uska personal account delete nahi hoga.
Uske personal bill aur booking safe rahenge.

---

# 7. Customer Order

## Login customer

Jab customer login hai, order me uski User ID automatic save hogi.

```js
{
  hotelId: ObjectId,
  customerUserId: ObjectId,
  customerUniversalId: "SLU-8K4P2X9",
  customer: {
    name: "Ramesh Kumar",
    phone: "9876543210",
    address: ""
  }
}
```

Customer order me mobile galat bhi likh de,
bill phir bhi uski profile me jayega,
kyunki bill User ID se juda hai.

## Guest customer

Jab customer login nahi hai:

```js
{
  customerUserId: null,
  customerUniversalId: "",
  customer: {
    name: "Ramesh Kumar",
    phone: "9876543210"
  }
}
```

Guest ka bill mobile number ke saath save hoga.

Baad me jab wo usi number se login karega,
system purane guest bill uske account se jod dega.

---

# 8. My Bills System

Har bill me ye save hoga:

```js
{
  customerUserId: ObjectId,
  customerUniversalId: "SLU-8K4P2X9",
  customerName: "Ramesh Kumar",
  customerPhone: "9876543210",

  businessId: ObjectId,
  businessType: "hotel",
  businessName: "Sharma Dhaba",

  sourceType: "hotel",
  sourceId: "order-id",
  billNo: "12",
  orderNo: "ORD-123",

  items: [],
  totalAmount: 500,
  paidAmount: 500,
  dueAmount: 0,
  paymentStatus: "paid",
  billStatus: "paid"
}
```

Bill dhoondhne ka order:

1. Pehle `customerUserId` se
2. Phir `customerUniversalId` se
3. Guest bill ke liye mobile number se

Mobile number bill ka snapshot hai.
Bill ka asli malik User ID hai.

---

# 9. Guest Bill Claim

Guest customer ne order kiya:

```text
Mobile: 9876543210
Bill: 12
Amount: ₹500
```

Baad me customer usi mobile se login karta hai.

System bolega:

```text
Is mobile number par 3 purane bill mile hain.
Kya ye bill aapke hain?

[ Haan, mere My Bills me jodo ]
```

OTP confirm hone ke baad:

```js
bill.customerUserId = user._id;
bill.customerUniversalId = user.universalId;
```

Ek baar bill account se jud gaya,
phir mobile number badalne par bhi bill profile me rahega.

## Safety Rule

Sirf mobile number likhne se kisi ka bill dusre ko nahi milega.
Guest bill jodne ke liye OTP ya login wala wahi mobile number zaroori hoga.

---

# 10. Mobile Number Change

Customer mobile number badalna chahe to:

1. Purane account me login kare
2. Naya mobile number daale
3. Naye number par OTP confirm kare
4. User ka phone update ho jaye
5. Universal ID wahi rahe

Result:

```text
Pehle:
SLU-8K4P2X9
9876543210

Baad me:
SLU-8K4P2X9
9123456789
```

Saare purane bill, order, hotel, shop sab safe rahenge.

---

# 11. Family Aur Ek Mobile Number

Ek mobile number par kai log ho sakte hain.

Isliye mobile number ko ek hi aadmi ki pehchan mat bano.

Har aadmi ka alag Universal Account hoga.

Agar ek hi mobile se kai account banein,
to login ke samay account select karna pad sakta hai.

Lekin normal system me:

```text
Ek mobile number = Ek main account
```

Family member ke liye alag account aur alag mobile best rahega.

---

# 12. Login Token

Login token ke andar User ID jayegi.

```js
{
  userId: user._id,
  universalId: user.universalId,
  phone: user.phone,
  role: user.role
}
```

Backend har request me token se user pehchanega.

Frontend se bheji hui User ID par bharosa nahi karna hai.
Backend token wali User ID hi asli manega.

## Security Rule

```text
Frontend bole: Main Ramesh hoon
Backend token dekhe: Asli user kaun hai
```

Customer dusre ki User ID bhejkar uska bill nahi dekh sakta.

---

# 13. Frontend AuthCore

Poore project me ek hi AuthCore hoga.

Usme ye function honge:

```js
AuthCore.getToken()
AuthCore.getUserId()
AuthCore.getUniversalId()
AuthCore.getUser()
AuthCore.isLoggedIn()
AuthCore.requireLogin()
AuthCore.logout()
```

Har page apna alag token system nahi banayega.

Galat:

```text
Hotel page alag token dhoondhe
Profile page alag token dhoondhe
Shop page alag token dhoondhe
Hospital page alag token dhoondhe
```

Sahi:

```text
Sab page AuthCore se token aur User ID lein
```

---

# 14. Har Naye Record Ka Rule

Jab bhi naya record bane, ye socho:

## Customer ka record hai?

```js
customerUserId
customerUniversalId
customerName
customerPhone
```

## Business ka record hai?

```js
businessId
businessType
ownerUserId
```

## Staff ne kaam kiya hai?

```js
createdByUserId
updatedByUserId
staffUserId
```

## Payment kisne confirm kiya?

```js
paymentConfirmedByUserId
```

Naam aur mobile snapshot ke liye save karo.
Relation hamesha ID se banao.

---

# 15. Hotel System Me Use

## Hotel

```js
{
  ownerUserId,
  ownerUniversalId,
  hotelName,
  phone
}
```

## Food Order

```js
{
  hotelId,
  customerUserId,
  customerUniversalId,
  customer: {
    name,
    phone,
    address
  },
  billNo,
  totalAmount,
  paidAmount,
  status
}
```

## Customer Bill

```js
{
  customerUserId,
  customerUniversalId,
  customerPhone,
  businessId: hotelId,
  sourceType: "hotel",
  sourceId: orderId,
  billNo
}
```

## Table Booking

```js
{
  hotelId,
  tableId,
  customerUserId,
  customerUniversalId,
  customerName,
  customerPhone
}
```

---

# 16. Shop System Me Use

```js
{
  shopId,
  ownerUserId,
  customerUserId,
  customerUniversalId,
  customerPhone,
  billNo,
  totalAmount
}
```

Shop owner aur customer ek hi aadmi ho sakta hai.
Phir bhi dono jagah wahi User ID use hogi.

---

# 17. Hospital System Me Use

Patient ka Universal Account hoga.

```js
{
  hospitalId,
  patientUserId,
  patientUniversalId,
  patientName,
  patientPhone,
  doctorUserId,
  appointmentId
}
```

Doctor ka bhi Universal Account hoga.

```js
{
  doctorUserId,
  hospitalId,
  role: "doctor"
}
```

Patient mobile badal de to bhi purani report,
appointment aur bill uski ID me rahenge.

---

# 18. Purane Data Ko Jodna

Purane record me sirf mobile number hai.
Unko ek baar Universal ID se jodna hoga.

Migration steps:

1. Sab purane user ko Universal ID do
2. Mobile number se purane order dhoondho
3. Order me `customerUserId` bharo
4. Bill me `customerUserId` bharo
5. Hotel me `ownerUserId` bharo
6. Shop me `ownerUserId` bharo
7. Hospital record me patient/doctor ID bharo
8. Jiska mobile match na ho, use guest record rakho

Purana data delete nahi karna hai.
Sirf ID jodni hai.

---

# 19. Database Index

User:

```js
universalId: unique index
phone: unique index
```

Bill:

```js
customerUserId + issuedAt
customerPhone + issuedAt
businessId + billNo
sourceType + sourceId unique
```

Order:

```js
customerUserId + createdAt
hotelId + createdAt
hotelId + billNo
customerPhone + createdAt
```

Business:

```js
ownerUserId
ownerUniversalId
```

Staff Membership:

```js
businessId + userId unique
userId + isActive
```

---

# 20. Galtiyan Jo Nahi Karni

## Galti 1

Mobile number ko primary ID banana.

## Galti 2

Har business ke liye naya user account banana.

## Galti 3

Customer ka naam dekhkar bill jodna.

## Galti 4

Frontend se aayi User ID par bina token check bharosa karna.

## Galti 5

Staff ka account hotel ke andar alag banana.

## Galti 6

Mobile number change par naya account bana dena.

## Galti 7

Bill me sirf mobile number save karna, User ID nahi.

## Galti 8

Owner ko sirf business phone se pehchanna.

---

# 21. Final Architecture

```text
                 UNIVERSAL USER
                SLU-8K4P2X9
                       |

        |              |               |
     Customer       Business        Staff
        |              |               |
   Order/Bill     Hotel/Shop     Membership
   Booking        Hospital       Role/Permission
```

Ek aadmi.
Ek account.
Ek permanent ID.
Kai business.
Kai role.
Saara purana data safe.

---

# 22. Implementation Order

## Phase 1: User Identity

- User model me `universalId` add karo
- Purane sab user ko Universal ID do
- Naye user ko automatic Universal ID mile
- Profile me Universal ID dikhao
- Login token me Universal ID bhejo

## Phase 2: AuthCore

- Ek common AuthCore banao
- Token ek jagah save ho
- User ID ek jagah se mile
- Sab page wahi AuthCore use karein

## Phase 3: Hotel

- Hotel me `ownerUserId` pakka karo
- Order me login customer ki `customerUserId` save karo
- Bill me `customerUserId` save karo
- Guest bill claim system banao

## Phase 4: Shop

- Shop owner ko User ID se jodo
- Shop order aur bill ko customer ID se jodo

## Phase 5: Hospital

- Patient ko User ID se jodo
- Doctor ko User ID se jodo
- Appointment, report aur bill ko ID se jodo

## Phase 6: Staff

- Staff membership system banao
- Role aur permission business ke hisaab se do

## Phase 7: Purana Data Migration

- Mobile match karke purane record ID se jodo
- Guest record ko claim ke liye rakho
- Duplicate account check karo

---

# 23. Ek Line Ka Rule

```text
Mobile number login ke liye hai,
Universal ID pehchan ke liye hai,
Business ID dukaan/hotel ke liye hai,
Order ID order ke liye hai.
```

Is rule ko poore project me follow karna hai.