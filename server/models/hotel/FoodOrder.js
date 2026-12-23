// LOCATION: server/models/hotel/FoodOrder.js - V2 HOTEL SYSTEM - ORDER/BILL/KOT - FULL CODE
// FIX V2: Mongoose naye wale me pre('save') me next() nahi chalta tha, "next is not a function" aata tha. Hata diya.
// FLOW: Order khula -> KOT kitchen -> Ready -> Bill -> Payment -> Table khali
const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItemId:{type:mongoose.Schema.Types.ObjectId,ref:'MenuItem',default:null},
  name:{type:String,required:true},
  price:{type:Number,required:true},
  qty:{type:Number,default:1,min:1},
  size:{type:String,enum:['half','full'],default:'full'},
  note:{type:String,default:''},                        // kam mirchi, bina pyaaz
  kotStatus:{type:String,enum:['pending','bann-raha','ready','served','cancel'],default:'pending'}
},{_id:true});

const foodOrderSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  orderNo:{type:String,unique:true,index:true,
    default:function(){return 'FO-'+Date.now()+'-'+Math.random().toString(36).substr(2,4).toUpperCase();}},
  billNo:{type:Number,default:0},                       // roz ka 1,2,3 wala number

  orderType:{type:String,enum:['table','parcel','online','delivery'],default:'table',index:true},
  tableId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelTable',default:null},
  tableNo:{type:String,default:''},

  customer:{name:{type:String,default:''},phone:{type:String,default:''},
            address:{type:String,default:''}},
  customerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},

  items:[orderItemSchema],

  subTotal:{type:Number,default:0},
  discount:{type:Number,default:0},
  gstPercent:{type:Number,default:5},
  gstAmount:{type:Number,default:0},
  deliveryCharge:{type:Number,default:0},
  totalAmount:{type:Number,default:0},

  paymentMode:{type:String,enum:['cash','upi','card','udhaar','online',''],default:''},
  paymentStatus:{type:String,enum:['pending','paid','udhaar','cancel'],default:'pending',index:true},
  paidAmount:{type:Number,default:0},

  status:{type:String,enum:['khula','kot-gaya','ready','bill-bana','complete','cancel'],
          default:'khula',index:true},
  waiterId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelStaff',default:null},
  cashierId:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},
  note:{type:String,default:''},
  completedAt:{type:Date,default:null}
},{timestamps:true});

// Bill ka hisaab apne aap lag jaye, galti na ho
// RULE: Yahan next mat lagana, naya Mongoose usko nahi deta
foodOrderSchema.pre('save',function(){
  this.subTotal = this.items
    .filter(i=>i.kotStatus!=='cancel')
    .reduce((sum,i)=>sum+(i.price*i.qty),0);
  const taxable = Math.max(0,this.subTotal-this.discount);
  this.gstAmount = Math.round(taxable*this.gstPercent/100);
  this.totalAmount = taxable+this.gstAmount+this.deliveryCharge;
  if(this.status==='complete' && !this.completedAt) this.completedAt=new Date();
});
foodOrderSchema.index({hotelId:1,createdAt:-1});
module.exports = mongoose.models.FoodOrder || mongoose.model('FoodOrder',foodOrderSchema);