// LOCATION: server/models/hospital/EmergencyAlert.js - MODEL - V1
// RULE 1: One Record = One Emergency Alert - Hospital Sends, Doctor Receives
// RULE 2: Alert Goes To Associated Doctor Only - Doctor Must Belong To This Hospital
// RULE 3: Status Flow - sent -> acknowledged - Doctor Acknowledges After Reading The Alert
// RULE 4: Case Details Are Mandatory - Doctor Must Know What The Emergency Is
// RULE 5: Professional Terminology Only - Emergency Alert / Case Details / Acknowledged

const mongoose = require('mongoose');

const EmergencyAlertSchema = new mongoose.Schema({
  // ===== HOSPITAL - Alert Kis Hospital Se Aaya =====
  hospitalId: { type: String, required: true, index: true },
  hospitalName: { type: String, default: '' },

  // ===== DOCTOR - Alert Kis Doctor Ko Gaya =====
  doctorId: { type: String, required: true, index: true },
  doctorName: { type: String, default: '' },
  doctorPhone: { type: String, default: '' },

  // ===== EMERGENCY TYPE - Kaisa Emergency Case Hai =====
  type: {
    type: String,
    default: 'Other',
    enum: ['Accident', 'Heart Attack', 'Stroke', 'Severe Injury', 'Critical Patient', 'Other']
  },

  // ===== CASE DETAILS - Emergency Case Ki Poori Jankari =====
  message: { type: String, required: true },

  // ===== STATUS - Doctor Ne Alert Dekha Ya Nahi =====
  status: {
    type: String,
    default: 'sent',
    enum: ['sent', 'acknowledged'],
    index: true
    // sent = Alert Sent To Doctor - Doctor Has Not Responded Yet
    // acknowledged = Doctor Has Read The Alert - Doctor Is Responding
  },

  // ===== DATE + TIME - Alert Kab Bheja Gaya =====
  date: { type: String, default: '' },
  time: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('EmergencyAlert', EmergencyAlertSchema);