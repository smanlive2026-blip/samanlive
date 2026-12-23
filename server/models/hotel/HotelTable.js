// LOCATION: server/models/hotel/HotelTable.js - V3 HOTEL SYSTEM - TABLE MAP - FULL CODE
// RULE: Table by default LIVE rahegi. Malik sirf live/band kar sakta hai, booking nahi rok sakta.
const mongoose = require('mongoose');

const hotelTableSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  tableNo:{type:String,required:true,trim:true},
  capacity:{type:Number,default:4},
  area:{type:String,default:'Main'},
  shape:{type:String,enum:['chaukor','gol','lambi'],default:'chaukor'},
  jagah:{type:String,default:''},
  isLive:{type:Boolean,default:true,index:true},       // malik ka ekmatra control
  status:{type:String,enum:['khali','bhara','bill','booked','band'],default:'khali',index:true},
  currentOrderId:{type:mongoose.Schema.Types.ObjectId,ref:'FoodOrder',default:null},
  waiterId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelStaff',default:null},
  bookedFor:{name:{type:String,default:''},phone:{type:String,default:''},time:{type:Date,default:null}},
  sortOrder:{type:Number,default:0},
  isActive:{type:Boolean,default:true}
},{timestamps:true});

hotelTableSchema.index({hotelId:1,tableNo:1},{unique:true});
module.exports = mongoose.models.HotelTable || mongoose.model('HotelTable',hotelTableSchema);