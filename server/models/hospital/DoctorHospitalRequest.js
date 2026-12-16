// LOCATION: server/models/hospital/DoctorHospitalRequest.js - MODEL - V1
// RULE 1: One Record = One Request OR One Invitation - type Field Defines Which One
// RULE 2: Join Request - Doctor Sends, Hospital Approves - Invitation - Hospital Sends, Doctor Accepts
// RULE 3: Status Flow - pending -> approved / rejected (Join Request) - pending -> accepted / rejected (Invitation)
// RULE 4: Professional Terminology Only - Join Request / Invitation / Approval

const mongoose = require('mongoose');

const DoctorHospitalRequestSchema = new mongoose.Schema({
  // ===== HOSPITAL - Request / Invitation Kis Hospital Ki Hai =====
  hospitalId: { type: String, required: true, index: true },
  hospitalName: { type: String, default: '' },

  // ===== DOCTOR - Request / Invitation Kis Doctor Ki Hai =====
  doctorId: { type: String, required: true, index: true },
  doctorName: { type: String, default: '' },
  doctorPhone: { type: String, default: '' },
  specialization: { type: String, default: 'General' },

  // ===== TYPE - Join Request Ya Invitation =====
  type: {
    type: String,
    required: true,
    enum: ['join-request', 'invitation'],
    index: true
    // join-request = Doctor Sends To Hospital - Hospital Approves / Rejects
    // invitation = Hospital Sends To Doctor - Doctor Accepts / Rejects
  },

  // ===== STATUS - Request Kahan Tak Pahunchi =====
  status: {
    type: String,
    default: 'pending',
    enum: ['pending', 'approved', 'rejected', 'accepted'],
    index: true
    // pending = Approval / Response Pending
    // approved = Hospital Approved Join Request - Doctor Is Now Associated
    // accepted = Doctor Accepted Invitation - Doctor Is Now Associated
    // rejected = Request / Invitation Rejected
  },

  // ===== MESSAGE - Request / Invitation Ka Message =====
  message: { type: String, default: '' },

  // ===== DATE - Request / Invitation Kis Date Ko Bheji Gayi =====
  date: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('DoctorHospitalRequest', DoctorHospitalRequestSchema);