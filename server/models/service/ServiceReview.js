// LOCATION: server/models/service/ServiceReview.js - V1 - PHASE 2 REVIEW - FULL CODE
// Review sirf usi ka chalega jiska kaam pura hua hai.
// Ek booking par ek hi review. Nakli review ka rasta band hai.
const mongoose = require('mongoose');

const serviceReviewSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceShop',
    required: true,
    index: true
  },
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceBooking',
    required: true,
    unique: true
  },
  type: { type: String, trim: true, index: true },

  customer: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, index: true },

  star: { type: Number, required: true, min: 1, max: 5 },
  baat: { type: String, trim: true, default: '' },
  photo: { type: String, default: '' },

  // Karigar ka jawab
  jawab: { type: String, trim: true, default: '' },
  jawabAt: { type: Date },

  // Admin chhupa sakta hai, delete nahi karega
  chhupa: { type: Boolean, default: false, index: true }
}, { timestamps: true });

serviceReviewSchema.index({ shopId: 1, chhupa: 1, createdAt: -1 });

const ServiceReview =
  mongoose.models.ServiceReview ||
  mongoose.model('ServiceReview', serviceReviewSchema);

module.exports = { ServiceReview };