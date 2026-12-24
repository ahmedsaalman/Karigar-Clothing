const mongoose = require('mongoose');

// Anonymous shop activity. No IP address, name or email is stored.
const EventSchema = new mongoose.Schema({
  visitor: { type: String, required: true },
  type: { type: String, enum: ['page', 'product', 'cart', 'checkout'], required: true },
  path: { type: String, default: '' },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  device: { type: String, enum: ['mobile', 'tablet', 'desktop'], default: 'desktop' },
  source: { type: String, default: 'Direct' },
  // Deleted automatically after 400 days
  createdAt: { type: Date, default: Date.now, expires: 400 * 24 * 60 * 60 },
});

module.exports = mongoose.model('Event', EventSchema);
