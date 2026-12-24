const mongoose = require('mongoose');

const DEFAULT_CATEGORIES = ['Formal', 'Casual', 'Premium'];

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Category name is required'], trim: true, maxlength: 40 },
    // Products store this slug, so it never changes after creation
    slug: { type: String, required: true, unique: true, lowercase: true },
  },
  { timestamps: true }
);

// A new store starts with the three categories shown on the home page
CategorySchema.statics.ensureDefaults = async function () {
  if (await this.exists({})) return;
  await this.bulkWrite(
    DEFAULT_CATEGORIES.map((name) => ({
      updateOne: {
        filter: { slug: name.toLowerCase() },
        update: { $setOnInsert: { name, slug: name.toLowerCase() } },
        upsert: true,
      },
    }))
  );
};

module.exports = mongoose.model('Category', CategorySchema);
