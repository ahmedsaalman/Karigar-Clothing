const mongoose = require('mongoose');

const text = (maxlength) => ({ type: String, default: '', trim: true, maxlength });

// One document holds the settings for the whole store
const SettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'store', unique: true },
    shippingFee: { type: Number, default: 250, min: 0 },
    freeShippingThreshold: { type: Number, default: 5000, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    supportPhone: text(40),
    bankName: text(80),
    bankAccountTitle: text(80),
    bankAccountNumber: text(60),
    easypaisaNumber: text(40),
  },
  { timestamps: true }
);

SettingsSchema.statics.get = function () {
  return this.findOneAndUpdate(
    { key: 'store' },
    { $setOnInsert: { key: 'store' } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Settings', SettingsSchema);
