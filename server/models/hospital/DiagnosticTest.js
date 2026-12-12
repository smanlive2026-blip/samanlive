// LOCATION: server/models/hospital/DiagnosticTest.js - SEHATLIVE - V1
// RULE: Test Dawai nahi hai, Appointment nahi hai. Test me Price + Report Time hota hai.
// RULE: Ek Test Ek Lab ka hota hai - test.labId se judega.

const mongoose = require('mongoose');

const testSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, // Blood Test, CBC, Sugar, X-Ray, MRI, CT Scan
  category: { type: String, enum: ['Blood','Urine','X-Ray','MRI','CT Scan','Ultrasound','ECG','Sugar','BP','Other'], default: 'Blood' },
  description: { type: String, trim: true, default: '' },
  price: { type: Number, required: true, default: 0 },
  mrp: { type: Number, default: 0 },
  reportTime: { type: String, default: '24 Hours' }, // Report kitne time me
  fasting: { type: Boolean, default: false }, // Khaali pet aana hai ya nahi
  homeCollection: { type: Boolean, default: false }, // Ghar se Sample lega ya nahi
  photo: { type: String, default: '' },
  // Kis Lab ka Test hai
  labId: { type: String, default: '' },
  labName: { type: String, trim: true, default: '' },
  labPhone: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  area: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['pending','approved','rejected','blocked'], default: 'approved' },
}, { timestamps: true });

testSchema.index({ labId: 1 });
testSchema.index({ category: 1 });
testSchema.index({ city: 1 });
testSchema.index({ status: 1 });
testSchema.index({ name: 'text' });

module.exports = mongoose.models.DiagnosticTest || mongoose.model('DiagnosticTest', testSchema);