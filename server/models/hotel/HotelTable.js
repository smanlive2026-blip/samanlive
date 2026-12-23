// LOCATION: server/models/hotel/HotelTable.js - V2 HOTEL SYSTEM - TABLE MAP - FULL CODE
// RULE: Table dhaba, restaurant, hotel teeno me rahegi. Map My Home jaisa, area ke hisaab se.
const mongoose = require('mongoose');

const hotelTableSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  tableNo:{type:String,required:true,trim:true},        // T1, T2, Family-1
  capacity:{type:Number,default:4},                     // kitne log baith sakte hai
  area:{type:String,default:'Main'},                    // Main, Family, AC, Bahar, Upar
  shape:{type:String,enum:['chaukor','gol','lambi'],default:'chaukor'},
  jagah:{type:String,default:''},                       // Khidki ke paas, Counter ke saamne, AC ke neeche
  status:{type:String,enum:['khali','bhara','bill','booked','band'],default:'khali',index:true},
  currentOrderId:{type:mongoose.Schema.Types.ObjectId,ref:'FoodOrder',default:null},
  waiterId:{type:mongoose.Schema.Types.ObjectId,ref:'HotelStaff',default:null},
  bookedFor:{name:{type:String,default:''},phone:{type:String,default:''},time:{type:Date,default:null}},
  sortOrder:{type:Number,default:0},
  isActive:{type:Boolean,default:true}
},{timestamps:true});

hotelTableSchema.index({hotelId:1,tableNo:1},{unique:true});
module.exports = mongoose.models.HotelTable || mongoose.model('HotelTable',hotelTableSchema);