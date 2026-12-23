// LOCATION: server/models/hotel/TableBooking.js - V1 HOTEL SYSTEM - TABLE + BANQUET BOOKING - FULL CODE
// RULE: Banquet bhi isi me hai, type se pehchano. Alag file nahi.
const mongoose = require('mongoose');

const tableBookingSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  type:{type:String,enum:['table','banquet'],default:'table',index:true},
  customerName:{type:String,required:true,trim:true},
  customerPhone:{type:String,required:true,trim:true},
  customerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},

  tableId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelTable',default:null},
  tableNo:{type:String,default:''},
  totalPeople:{type:Number,default:2},
  bookingDate:{type:Date,required:true,index:true},
  bookingTime:{type:String,default:''},                // 19:30

  // Banquet ke liye
  occasion:{type:String,default:''},                   // Shaadi, Birthday, Party
  perPlateRate:{type:Number,default:0},
  totalAmount:{type:Number,default:0},
  advanceAmount:{type:Number,default:0},

  status:{type:String,enum:['pending','confirm','aaya','complete','cancel','no-show'],
          default:'pending',index:true},
  note:{type:String,default:''}
},{timestamps:true});

tableBookingSchema.virtual('bakiAmount').get(function(){
  return Math.max(0,this.totalAmount-this.advanceAmount);
});
tableBookingSchema.index({hotelId:1,bookingDate:1});
module.exports = mongoose.models.TableBooking || mongoose.model('TableBooking',tableBookingSchema);