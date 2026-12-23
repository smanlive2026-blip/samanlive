// LOCATION: server/models/hotel/StockItem.js - V1 HOTEL SYSTEM - RAW MATERIAL STOCK - FULL CODE
const mongoose = require('mongoose');

const stockItemSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  name:{type:String,required:true,trim:true},          // Aata, Chawal, Pyaaz, Gas, Doodh
  category:{type:String,default:'Kirana',trim:true},   // Kirana, Sabji, Dairy, Gas, Masala
  unit:{type:String,default:'kg'},                     // kg, litre, piece, packet
  qty:{type:Number,default:0},                         // abhi kitna bacha hai
  lowQty:{type:Number,default:5},                      // isse kam ho toh alert
  purchasePrice:{type:Number,default:0},               // per kg/litre rate
  supplierName:{type:String,default:''},
  supplierPhone:{type:String,default:''},
  expiryDate:{type:Date,default:null},
  isActive:{type:Boolean,default:true}
},{timestamps:true});

stockItemSchema.index({hotelId:1,name:1},{unique:true});
stockItemSchema.virtual('isLow').get(function(){return this.qty<=this.lowQty;});
module.exports = mongoose.models.StockItem || mongoose.model('StockItem',stockItemSchema);