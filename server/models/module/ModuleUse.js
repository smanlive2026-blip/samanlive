//server/models/module/ModuleUse.js
// LOCATION:  - V1 - MODULE PASAND GINNA - FULL CODE
// Banda jo module kholega, yahan gin liya jayega.
// Isi se main app par uske sabse zyada khulne wale 4 upar aayenge.

const mongoose = require('mongoose');

const moduleUseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  moduleId: {
    type: String,
    required: true,
    trim: true
  },
  kitniBaar: {
    type: Number,
    default: 0
  },
  aakhriBaar: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Ek bande ka ek module, sirf ek hi line rahegi. Baar-baar khole to ginati badhegi.
moduleUseSchema.index({ userId: 1, moduleId: 1 }, { unique: true });

// Bande ki pasand: sabse zyada khulne wale pehle
// Barabar ginati ho to jo haal me khola, wo upar
moduleUseSchema.statics.meriPasand = async function (userId, kitne) {
  const list = await this.find({ userId })
    .sort({ kitniBaar: -1, aakhriBaar: -1 })
    .limit(kitne || 8)
    .select('moduleId kitniBaar aakhriBaar')
    .lean();
  return list.map(x => x.moduleId);
};

// Module khula, gin lo. Line na ho to ban jayegi, ho to ginati badh jayegi.
moduleUseSchema.statics.ginLo = async function (userId, moduleId) {
  return this.findOneAndUpdate(
    { userId, moduleId },
    { $inc: { kitniBaar: 1 }, $set: { aakhriBaar: new Date() } },
    { new: true, upsert: true }
  );
};

module.exports = mongoose.models.ModuleUse ||
  mongoose.model('ModuleUse', moduleUseSchema);