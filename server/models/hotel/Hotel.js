// LOCATION: server/models/hotel/Hotel.js - V2 HOTEL SYSTEM - DHABA/RESTAURANT/HOTEL - FULL CODE
// FIX V2: pre('save') se next() hataya, naya Mongoose usko nahi deta
// RULE: Ek hi model teeno ke liye, mode se feature on/off honge. Table har mode me rahegi.
const mongoose = require('mongoose');

function normPhone(v){ if(!v) return v; const d=String(v).replace(/\D/g,''); return d.length>10?d.slice(-10):d; }

const hotelSchema = new mongoose.Schema({
  ownerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null,index:true},
  createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},
  hotelName:{type:String,required:true,trim:true},
  ownerName:{type:String,required:true,trim:true},
  phone:{type:String,required:true,trim:true,set:normPhone,index:true},
  whatsapp:{type:String,default:'',set:normPhone},
  email:{type:String,default:'',lowercase:true,trim:true},

  // dhaba / restaurant / hotel - yahi mode hai
  mode:{type:String,enum:['dhaba','restaurant','hotel'],default:'dhaba',index:true},
  foodType:{type:String,enum:['veg','nonveg','both'],default:'both'},

  address:{line1:{type:String,default:''},city:{type:String,default:''},state:{type:String,default:''},pincode:{type:String,default:''}},
  areaCode:{type:String,default:'',uppercase:true,trim:true,index:true},
  location:{type:{type:String,enum:['Point'],default:'Point'},coordinates:{type:[Number],default:[0,0]}},

  logo:{type:String,default:''}, banner:{type:String,default:''},
  gallery:[{type:String}],
  description:{type:String,default:''},

  gstNo:{type:String,default:'',uppercase:true,trim:true},
  fssaiNo:{type:String,default:'',trim:true},
  gstPercent:{type:Number,default:5},

  openTime:{type:String,default:'08:00'}, closeTime:{type:String,default:'23:00'},
  isOpen:{type:Boolean,default:true},
  isLive:{type:Boolean,default:false,index:true}, // admin live karega tabhi customer ko dikhega
  isActive:{type:Boolean,default:true},

  // Feature on/off - mode ke hisaab se default, malik badal sakta hai
  features:{
    table:{type:Boolean,default:true},        // dhaba me bhi ON
    onlineOrder:{type:Boolean,default:true},
    delivery:{type:Boolean,default:false},
    tableBooking:{type:Boolean,default:false},
    rooms:{type:Boolean,default:false},
    banquet:{type:Boolean,default:false},
    stock:{type:Boolean,default:true},
    staff:{type:Boolean,default:true}
  },
  deliveryCharge:{type:Number,default:0},
  minOrder:{type:Number,default:0},
  rating:{type:Number,default:0}, totalReviews:{type:Number,default:0},
  plan:{type:String,enum:['free','basic','pro'],default:'free'},
  planExpiry:{type:Date,default:null}
},{timestamps:true});

hotelSchema.index({location:'2dsphere'});
// mode badle toh feature apne aap set ho jaye
// RULE: Yahan next mat lagana
hotelSchema.pre('save',function(){
  if(this.mode==='hotel'){ this.features.rooms=true; this.features.banquet=true; this.features.tableBooking=true; }
  if(this.mode==='restaurant'){ this.features.tableBooking=true; }
  this.features.table=true; // table kabhi band nahi
});
module.exports = mongoose.models.Hotel || mongoose.model('Hotel',hotelSchema);