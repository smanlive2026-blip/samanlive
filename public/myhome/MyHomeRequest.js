// LOCATION: server/models/myhome/MyHomeRequest.js - APPLY WALI REQUEST - V1
// FLOW: myhome/business.html -> POST /api/myhome/request -> Admin approve ->
//       Property ban jayega status approved ke saath -> Dashboard ka button milega
const mongoose = require('mongoose');

function normPhone(v){
  if(v === undefined || v === null) return '';
  var d = String(v).replace(/\D/g,'');
  return d.length > 10 ? d.slice(-10) : d;
}

var s = new mongoose.Schema({
  ownerName:{ type:String, required:true, trim:true },
  ownerPhone:{ type:String, required:true, trim:true, set:normPhone, index:true },

  type:{ type:String, enum:['room','flat','pg','hotel'], default:'room' },
  title:{ type:String, required:true, trim:true },
  city:{ type:String, required:true, trim:true },
  area:{ type:String, default:'', trim:true },
  address:{ type:String, default:'', trim:true },
  pricePerNight:{ type:Number, required:true, min:0 },
  maxGuests:{ type:Number, default:2 },
  message:{ type:String, default:'', trim:true },

  documents:[{
    label:{ type:String, default:'' },
    name:{ type:String, default:'' },
    url:{ type:String, default:'' }
  }],

  status:{ type:String, enum:['pending','approved','rejected'], default:'pending', index:true },
  adminNote:{ type:String, default:'' },
  propertyId:{ type:mongoose.Schema.Types.ObjectId, ref:'MyHomeProperty', default:null },
  decidedAt:{ type:Date, default:null }
},{ timestamps:true });

s.index({ ownerPhone:1, status:1 });
module.exports = mongoose.models.MyHomeRequest || mongoose.model('MyHomeRequest', s);