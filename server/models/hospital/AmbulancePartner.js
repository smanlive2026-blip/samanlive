// LOCATION: server/models/hospital/AmbulancePartner.js - SEHATLIVE - V1 - NAYI FILE
// RULE 1: Ek Record = Ek Judai - Ambulance + Ek Hospital / Clinic / Doctor
// RULE 2: Ek Ambulance kai jagah jud sakti hai - Isliye judai Ambulance ke andar nahi, alag File me hai
// RULE 3: Join Request - Ambulance wala bhejega, Hospital / Clinic / Doctor Approve karega
// RULE 4: Invitation - Hospital / Clinic / Doctor bhejega, Ambulance wala Accept karega
// RULE 5: Clinic bhi Hospital wali hi File me hai, bas uska kind = clinic hota hai
// RULE 6: Judai khatm karni ho toh status = removed - Record delete nahi hoga, itihaas rahega

const mongoose = require('mongoose');
function normPhone(v){
  if(v === undefined || v === null) return v;
  const d = String(v).replace(/\D/g,'');
  if(!d) return v;
  return d.length > 10 ? d.slice(-10) : d;
}

const ambulancePartnerSchema = new mongoose.Schema({
  // ===== AMBULANCE - Kaun si gaadi jud rahi hai =====
  ambulanceId: { type: String, required: true, index: true },
  vehicleNo: { type: String, trim: true, default: '' },
  ambulanceType: { type: String, default: 'Normal' },
  driverName: { type: String, trim: true, default: '' },
  driverPhone: { type: String, trim: true, set: normPhone, default: '' },
  ownerPhone: { type: String, trim: true, set: normPhone, default: '' },

  // ===== PARTNER - Kis ke saath jud rahi hai =====
  partnerType: {
    type: String,
    required: true,
    enum: ['hospital','clinic','doctor'],
    index: true
  },
  partnerId: { type: String, required: true, index: true },
  partnerName: { type: String, trim: true, default: '' },
  partnerPhone: { type: String, trim: true, set: normPhone, default: '' },
  partnerCity: { type: String, trim: true, default: '' },
  partnerArea: { type: String, trim: true, default: '' },
  specialization: { type: String, trim: true, default: '' }, // Sirf Doctor ke liye

  // ===== TYPE - Kisne pehle haath badhaya =====
  type: {
    type: String,
    required: true,
    enum: ['join-request','invitation'],
    index: true
    // join-request = Ambulance wala ne bheja - Partner Approve / Reject karega
    // invitation   = Partner ne bheja - Ambulance wala Accept / Reject karega
  },

  // ===== STATUS - Judai kahan tak pahunchi =====
  status: {
    type: String,
    default: 'pending',
    enum: ['pending','approved','accepted','rejected','removed'],
    index: true
    // pending  = Jawaab baaki hai
    // approved = Partner ne Join Request manzoor ki - Jud gayi
    // accepted = Ambulance wale ne Invitation manzoor kiya - Jud gayi
    // rejected = Mana kar diya
    // removed  = Judne ke baad alag ho gaye
  },

  message: { type: String, trim: true, default: '' },
  date: { type: String, default: '' },
  decidedAt: { type: Date, default: null }
}, { timestamps: true });

// Ek gaadi + ek partner ki chalti hui judai dhoondhne ke liye
ambulancePartnerSchema.index({ ambulanceId: 1, partnerType: 1, partnerId: 1, status: 1 });
ambulancePartnerSchema.index({ partnerType: 1, partnerId: 1, status: 1 });
ambulancePartnerSchema.index({ ownerPhone: 1, status: 1 });

module.exports = mongoose.models.AmbulancePartner || mongoose.model('AmbulancePartner', ambulancePartnerSchema);