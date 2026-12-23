// LOCATION: server/models/hotel/HotelReview.js - V1 HOTEL SYSTEM - RATING/REVIEW - FULL CODE
// RULE: Ek phone se ek hotel pe ek hi review, dobara de toh purana badal jayega
const mongoose = require('mongoose');

const hotelReviewSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  customerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},
  customerName:{type:String,required:true,trim:true},
  customerPhone:{type:String,required:true,trim:true,index:true},
  customerPhoto:{type:String,default:''},          // main profile wali photo

  rating:{type:Number,required:true,min:1,max:5},  // kul star
  foodRating:{type:Number,default:0,min:0,max:5},  // khana kaisa tha
  serviceRating:{type:Number,default:0,min:0,max:5},
  cleanRating:{type:Number,default:0,min:0,max:5}, // safai
  comment:{type:String,default:'',trim:true,maxlength:500},
  photos:[{type:String}],                          // customer ki khichi photo

  ownerReply:{type:String,default:'',trim:true,maxlength:500},
  ownerReplyAt:{type:Date,default:null},
  isVisible:{type:Boolean,default:true}
},{timestamps:true});

hotelReviewSchema.index({hotelId:1,customerPhone:1},{unique:true});
hotelReviewSchema.index({hotelId:1,createdAt:-1});
module.exports = mongoose.models.HotelReview || mongoose.model('HotelReview',hotelReviewSchema);