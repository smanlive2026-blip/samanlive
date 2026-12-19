// LOCATION: server/models/myhome/Property.js - MY HOME ROOM - V1
// RULE: Phone hi pehchan hai, aakhri 10 digit. Photo ka URL hi jayega, base64 nahi.
const mongoose = require('mongoose');

function normPhone(v){
  if(v === undefined || v === null) return '';
  var d = String(v).replace(/\D/g,'');
  return d.length > 10 ? d.slice(-10) : d;
}

var s = new mongoose.Schema({
  ownerName:{ type:String, required:true, trim:true },
  ownerPhone:{ type:String, required:true, trim:true, set:normPhone, index:true },
  ownerId:{ type:mongoose.Schema.Types.ObjectId, ref:'User', default:null },

  type:{ type:String, enum:['room','flat','pg','hotel'], default:'room', index:true },
  title:{ type:String, required:true, trim:true },
  description:{ type:String, default:'', trim:true },

  city:{ type:String, required:true, trim:true, index:true },
  area:{ type:String, default:'', trim:true },
  address:{ type:String, default:'', trim:true },
  location:{
    type:{ type:String, enum:['Point'], default:'Point' },
    coordinates:{ type:[Number], default:[0,0] }
  },

  images:[{ type:String, default:[] }],
  amenities:[{ type:String }],

  pricePerNight:{ type:Number, required:true, min:0 },
  maxGuests:{ type:Number, default:2, min:1 },
  rooms:{ type:Number, default:1 },
  beds:{ type:Number, default:1 },
  bathrooms:{ type:Number, default:1 },

  checkInTime:{ type:String, default:'Dopahar 12 baje ke baad' },
  checkOutTime:{ type:String, default:'Subah 10 baje tak' },
  cancellation:{ type:String, default:'Aane se 1 din pehle radd karo toh poora paisa wapas' },

  // Malik ne jo date band ki hain - ['2026-12-25']
  blockedDates:[{ type:String }],

  rating:{ type:Number, default:0 },
  reviewCount:{ type:Number, default:0 },
  ownerVerified:{ type:Boolean, default:false },

  status:{ type:String, enum:['pending','approved','rejected'], default:'pending', index:true },
  isActive:{ type:Boolean, default:true },
  approvedBy:{ type:String, default:'' },
  approvedAt:{ type:Date, default:null },
  rejectionReason:{ type:String, default:'' }
},{ timestamps:true });

s.index({ city:1, type:1, status:1, isActive:1 });
module.exports = mongoose.models.MyHomeProperty || mongoose.model('MyHomeProperty', s);