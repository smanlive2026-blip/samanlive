// LOCATION: server/models/hotel/HotelStaff.js - V1 HOTEL SYSTEM - STAFF/SALARY/HAZIRI - FULL CODE
const mongoose = require('mongoose');

const hotelStaffSchema = new mongoose.Schema({
  hotelId:{type:mongoose.Schema.Types.ObjectId,ref:'Hotel',required:true,index:true},
  name:{type:String,required:true,trim:true},
  phone:{type:String,default:'',trim:true},
  role:{type:String,enum:['manager','cashier','waiter','chef','helper','safai','delivery'],
        default:'waiter',index:true},
  pin:{type:String,default:''},                        // waiter/chef login ke liye 4 digit
  monthlySalary:{type:Number,default:0},
  joiningDate:{type:Date,default:Date.now},
  isActive:{type:Boolean,default:true},

  // Haziri: har din ek entry, mahina report isi se banegi
  attendance:[{
    date:{type:String},                                // 2026-12-23
    status:{type:String,enum:['present','absent','half','chhutti'],default:'present'},
    _id:false
  }],
  // Advance / udhaar jo salary se katega
  advances:[{
    amount:{type:Number,required:true},
    date:{type:Date,default:Date.now},
    note:{type:String,default:''},
    settled:{type:Boolean,default:false}
  }],
  salaryPaid:[{
    month:{type:String},                               // 2026-12
    amount:{type:Number},
    date:{type:Date,default:Date.now},
    mode:{type:String,default:'cash'}
  }]
},{timestamps:true});

hotelStaffSchema.index({hotelId:1,phone:1});
module.exports = mongoose.models.HotelStaff || mongoose.model('HotelStaff',hotelStaffSchema);