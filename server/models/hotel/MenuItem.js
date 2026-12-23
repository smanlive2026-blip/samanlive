// LOCATION: server/models/hotel/MenuItem.js - V1 HOTEL SYSTEM - MENU/PRODUCT - FULL CODE
const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  name:{type:String,required:true,trim:true},
  category:{type:String,default:'Main Course',trim:true,index:true}, // Starter, Roti, Sabji, Chinese, Sweet, Drink
  description:{type:String,default:''},
  image:{type:String,default:''},
  foodType:{type:String,enum:['veg','nonveg','egg'],default:'veg'},
  spicy:{type:String,enum:['no','less','medium','hot'],default:'medium'},

  price:{type:Number,required:true,min:0},        // full plate
  halfPrice:{type:Number,default:0},              // 0 matlab half nahi milta
  mrp:{type:Number,default:0},
  unit:{type:String,default:'plate'},             // plate, piece, kg, glass
  prepTime:{type:Number,default:15},              // minute

  isAvailable:{type:Boolean,default:true,index:true}, // aaj khatam ho gaya toh band
  isBestseller:{type:Boolean,default:false},
  sortOrder:{type:Number,default:0},
  // kharcha nikaalne ke liye, ek plate me kitna kharcha
  costPrice:{type:Number,default:0}
},{timestamps:true});

menuItemSchema.index({hotelId:1,category:1,sortOrder:1});
module.exports = mongoose.models.MenuItem || mongoose.model('MenuItem',menuItemSchema);