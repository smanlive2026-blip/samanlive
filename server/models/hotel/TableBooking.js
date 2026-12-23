// LOCATION: server/models/hotel/TableBooking.js - V2 HOTEL SYSTEM - TIME WALI BOOKING - FULL CODE
// RULE: Booking time ke hisaab se apne aap pakki, malik ka confirm nahi chahiye
// RULE: Time khatam toh booking complete, table apne aap khali
const mongoose = require('mongoose');

const tableBookingSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  type:{type:String,enum:['table','banquet'],default:'table',index:true},
  customerName:{type:String,required:true,trim:true},
  customerPhone:{type:String,required:true,trim:true},
  customerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},

  tableId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelTable',default:null,index:true},
  tableNo:{type:String,default:''},
  totalPeople:{type:Number,default:2},
  bookingDate:{type:Date,required:true,index:true},
  bookingTime:{type:String,default:''},                // 19:30
  startAt:{type:Date,default:null,index:true},         // kab aayega
  endAt:{type:Date,default:null,index:true},           // kab tak table uski
  durationMin:{type:Number,default:60},                // kitni der baithna hai

  // Banquet ke liye
  occasion:{type:String,default:''},
  perPlateRate:{type:Number,default:0},
  totalAmount:{type:Number,default:0},
  advanceAmount:{type:Number,default:0},

  status:{type:String,enum:['pending','confirm','aaya','complete','cancel','no-show'],
          default:'confirm',index:true},
  cancelBy:{type:String,enum:['','customer','owner'],default:''},
  note:{type:String,default:''}
},{timestamps:true});

tableBookingSchema.virtual('bakiAmount').get(function(){
  return Math.max(0,this.totalAmount-this.advanceAmount);
});
tableBookingSchema.index({hotelId:1,bookingDate:1});
tableBookingSchema.index({tableId:1,startAt:1,endAt:1});
module.exports = mongoose.models.TableBooking || mongoose.model('TableBooking',tableBookingSchema);