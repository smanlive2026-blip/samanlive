// LOCATION: server/models/hotel/Expense.js - V2 HOTEL SYSTEM - KHARCHA + SUPPLIER UDHAAR - FULL CODE
// FIX V2: pre('save') se next() hataya
// RULE: Purchase bhi isi me aayega, alag file nahi. type se pehchano.
const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  type:{type:String,enum:['purchase','kharcha','salary','bill','rent','other'],
        default:'kharcha',index:true},
  title:{type:String,required:true,trim:true},         // 50kg Aata, Bijli bill, Ramesh salary
  amount:{type:Number,required:true,min:0},
  paidAmount:{type:Number,default:0},                  // kitna de diya
  // bacha hua = udhaar, apne aap niklega
  paymentMode:{type:String,enum:['cash','upi','card','udhaar'],default:'cash'},

  supplierName:{type:String,default:''},
  supplierPhone:{type:String,default:''},
  stockItemId:{type:mongoose.Schema.Types.ObjectId,ref:'StockItem',default:null},
  qty:{type:Number,default:0}, unit:{type:String,default:''},

  staffId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelStaff',default:null},
  date:{type:Date,default:Date.now,index:true},
  note:{type:String,default:''},
  addedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null}
},{timestamps:true});

expenseSchema.virtual('udhaar').get(function(){
  return Math.max(0,this.amount-this.paidAmount);
});
// RULE: Yahan next mat lagana
expenseSchema.pre('save',function(){
  if(this.paymentMode!=='udhaar' && !this.paidAmount) this.paidAmount=this.amount;
});
expenseSchema.index({hotelId:1,date:-1});
module.exports = mongoose.models.Expense || mongoose.model('Expense',expenseSchema);