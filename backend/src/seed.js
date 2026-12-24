/**
 * Seed Script — populates the database with:
 *  - 15 products using high-quality Unsplash CDN links
 *  - 3 discount codes (AAMADMII10, NEWUSER20, PREMIUM15)
 *
 * Usage:
 *   node src/seed.js          → seed the DB
 *   node src/seed.js --clear  → wipe products & discount codes only
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const DiscountCode = require('./models/DiscountCode');
const User = require('./models/User');

const products = [
  {
    name: 'Oxford Button-Down',
    slug: 'oxford-button-down',
    price: 2999,
    originalPrice: 3999,
    category: 'formal',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['#ffffff', '#1a3a5c', '#c0c0c0'],
    colorNames: ['White', 'Navy Blue', 'Silver Grey'],
    inStock: true,
    stockCount: 45,
    thumbnail: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&q=80&w=800'],
    rating: 4.8,
    reviewCount: 128,
    description: 'The cornerstone of a professional wardrobe. Crafted from premium 100% Egyptian cotton with a classic oxford weave.',
    badge: 'bestseller',
    featured: true,
  },
  {
    name: 'Linen Slim Fit',
    slug: 'linen-slim-fit',
    price: 3499,
    originalPrice: 3499,
    category: 'casual',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#f5f0e8', '#8fbc8f', '#cd853f'],
    colorNames: ['Cream', 'Sage Green', 'Tan'],
    inStock: true,
    stockCount: 28,
    thumbnail: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&q=80&w=800'],
    rating: 4.6,
    reviewCount: 89,
    description: 'Breathable linen construction for the modern professional who values comfort without compromising style.',
    badge: 'new',
    featured: true,
  },
  {
    name: 'Poplin Dress Shirt',
    slug: 'poplin-dress-shirt',
    price: 2499,
    originalPrice: 2999,
    category: 'formal',
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: ['#ffffff', '#f5f5dc', '#add8e6'],
    colorNames: ['White', 'Cream', 'Light Blue'],
    inStock: true,
    stockCount: 62,
    thumbnail: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80&w=800'],
    rating: 4.5,
    reviewCount: 203,
    description: 'Ultra-smooth poplin weave with a crisp finish that holds its shape all day.',
    badge: 'sale',
    featured: false,
  },
  {
    name: 'Chambray Work Shirt',
    slug: 'chambray-work-shirt',
    price: 1999,
    originalPrice: 1999,
    category: 'casual',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['#6b8cba', '#708090', '#8b7355'],
    colorNames: ['Chambray Blue', 'Slate', 'Khaki'],
    inStock: false,
    stockCount: 0,
    thumbnail: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800'],
    rating: 4.3,
    reviewCount: 67,
    description: 'Relaxed chambray weave that transitions effortlessly from office to weekend.',
    badge: null,
    featured: false,
  },
  {
    name: 'Merino Wool Shirt',
    slug: 'merino-wool-shirt',
    price: 5999,
    originalPrice: 7499,
    category: 'premium',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#2f4f4f', '#800020', '#36454f'],
    colorNames: ['Dark Slate', 'Burgundy', 'Charcoal'],
    inStock: true,
    stockCount: 15,
    thumbnail: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=800'],
    rating: 4.9,
    reviewCount: 45,
    description: 'Superfine merino wool with natural temperature regulation.',
    badge: 'premium',
    featured: true,
  },
  {
    name: 'Flannel Check Shirt',
    slug: 'flannel-check-shirt',
    price: 2799,
    originalPrice: 2799,
    category: 'casual',
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: ['#8b0000', '#2f4f4f', '#4a3728'],
    colorNames: ['Red Check', 'Green Check', 'Brown Check'],
    inStock: true,
    stockCount: 33,
    thumbnail: 'https://images.unsplash.com/photo-1578932750294-f5075e85f44a?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1578932750294-f5075e85f44a?auto=format&fit=crop&q=80&w=800'],
    rating: 4.4,
    reviewCount: 91,
    description: 'Soft brushed flannel in classic check patterns. Perfect for cooler months.',
    badge: null,
    featured: false,
  },
  {
    name: 'Classic White Dress Shirt',
    slug: 'classic-white-dress-shirt',
    price: 2899,
    originalPrice: 3500,
    category: 'formal',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#ffffff'],
    colorNames: ['White'],
    inStock: true,
    stockCount: 50,
    thumbnail: 'https://images.unsplash.com/photo-1620012253295-c05518e99d67?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1620012253295-c05518e99d67?auto=format&fit=crop&q=80&w=800'],
    rating: 4.7,
    reviewCount: 112,
    description: 'A pristine white dress shirt featuring a semi-spread collar and single cuffs. Tailored for absolute distinction.',
    badge: 'bestseller',
    featured: true,
  },
  {
    name: 'Royal Twill Shirt',
    slug: 'royal-twill-shirt',
    price: 3299,
    originalPrice: 3299,
    category: 'formal',
    sizes: ['M', 'L', 'XL'],
    colors: ['#add8e6', '#ffffff'],
    colorNames: ['Light Blue', 'White'],
    inStock: true,
    stockCount: 30,
    thumbnail: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&q=80&w=800'],
    rating: 4.6,
    reviewCount: 74,
    description: 'Heavy twill fabric with a beautiful drape, designed to stay wrinkle-free throughout the workday.',
    badge: null,
    featured: false,
  },
  {
    name: 'Charcoal Herringbone',
    slug: 'charcoal-herringbone',
    price: 3599,
    originalPrice: 4200,
    category: 'formal',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['#36454f'],
    colorNames: ['Charcoal'],
    inStock: true,
    stockCount: 20,
    thumbnail: 'https://images.unsplash.com/photo-1588359348347-9bc6cbaa689e?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1588359348347-9bc6cbaa689e?auto=format&fit=crop&q=80&w=800'],
    rating: 4.8,
    reviewCount: 58,
    description: 'Intricate herringbone weave in deep charcoal slate. Perfect for evening business affairs.',
    badge: 'new',
    featured: false,
  },
  {
    name: 'Corduroy Overshirt',
    slug: 'corduroy-overshirt',
    price: 3899,
    originalPrice: 3899,
    category: 'casual',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#8b7355', '#2f4f4f'],
    colorNames: ['Olive Tan', 'Forest Green'],
    inStock: true,
    stockCount: 25,
    thumbnail: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&q=80&w=800'],
    rating: 4.5,
    reviewCount: 41,
    description: 'Heavyweight corduroy fabric. Wear it buttoned up or open over a plain tee.',
    badge: 'new',
    featured: true,
  },
  {
    name: 'Denim Utility Shirt',
    slug: 'denim-utility-shirt',
    price: 2999,
    originalPrice: 3499,
    category: 'casual',
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: ['#4a6b82'],
    colorNames: ['Indigo Wash'],
    inStock: true,
    stockCount: 35,
    thumbnail: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=800'],
    rating: 4.3,
    reviewCount: 30,
    description: 'Sturdy indigo-dyed denim shirt with dual utility chest pockets. Durable and classic.',
    badge: 'sale',
    featured: false,
  },
  {
    name: 'Article 001 - Knitted Polo',
    slug: 'article-001-knitted-polo',
    price: 4000,
    originalPrice: 4000,
    category: 'premium',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#1f1f1f', '#f5f5f0'],
    colorNames: ['Charcoal', 'Ivory'],
    inStock: true,
    stockCount: 40,
    thumbnail: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&q=80&w=800'],
    rating: 4.7,
    reviewCount: 52,
    description: 'Article 001 is a textured knitted polo shirt with a clean collar and tailored silhouette. Designed for smart-casual wear with a premium hand-feel.',
    badge: 'new',
    featured: true,
  },
  {
    name: 'Article 002 - Knitted Polo',
    slug: 'article-002-knitted-polo',
    price: 4000,
    originalPrice: 4000,
    category: 'premium',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#2e4057', '#b08d57'],
    colorNames: ['Navy', 'Camel'],
    inStock: true,
    stockCount: 35,
    thumbnail: 'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&q=80&w=800'],
    rating: 4.6,
    reviewCount: 44,
    description: 'Article 002 is a modern knitted polo shirt with soft stretch comfort and a structured drape. Built for all-day wear while keeping a polished look.',
    badge: 'premium',
    featured: true,
  },
  {
    name: 'Silk Blend Resort Shirt',
    slug: 'silk-blend-resort-shirt',
    price: 4999,
    originalPrice: 5999,
    category: 'premium',
    sizes: ['M', 'L', 'XL'],
    colors: ['#f5f5dc', '#8fbc8f'],
    colorNames: ['Champagne', 'Sage'],
    inStock: true,
    stockCount: 18,
    thumbnail: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=800'],
    rating: 4.9,
    reviewCount: 22,
    description: 'Luxuriously soft silk-cotton blend with a relaxed camp collar. Essential resort elegance.',
    badge: 'premium',
    featured: true,
  },
  {
    name: 'Suede Overshirt',
    slug: 'suede-overshirt',
    price: 6999,
    originalPrice: 8500,
    category: 'premium',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#8b7355'],
    colorNames: ['Tobacco Brown'],
    inStock: true,
    stockCount: 12,
    thumbnail: 'https://images.unsplash.com/photo-1621072156002-e2fcc103e86e?auto=format&fit=crop&q=80&w=800',
    images: ['https://images.unsplash.com/photo-1621072156002-e2fcc103e86e?auto=format&fit=crop&q=80&w=800'],
    rating: 4.9,
    reviewCount: 15,
    description: 'Ultra-premium vegan suede overshirt. Unbelievably soft feel, styled with branded buttons.',
    badge: 'premium',
    featured: true,
  }
];

const discountCodes = [
  { code: 'AAMADMII10', discountPercent: 10, isActive: true },
  { code: 'NEWUSER20', discountPercent: 20, isActive: true },
  { code: 'PREMIUM15', discountPercent: 15, isActive: true },
];

const seed = async () => {
  await connectDB();

  const clearOnly = process.argv.includes('--clear');

  console.log('\n🌱 Libas Studio seed script');
  console.log('─────────────────────');

  // Clear existing data
  await Product.deleteMany();
  await DiscountCode.deleteMany();
  await User.deleteMany();
  console.log('🗑️  Cleared existing products, discount codes, and users');

  if (clearOnly) {
    console.log('✅ Clear complete. Exiting.\n');
    await mongoose.connection.close();
    process.exit(0);
  }

  // Insert products
  const inserted = await Product.insertMany(products);
  console.log(`✅ Seeded ${inserted.length} products`);

  // Insert discount codes
  const codes = await DiscountCode.insertMany(discountCodes);
  console.log(`✅ Seeded ${codes.length} discount codes`);

  // Seed Admin User (requested default credentials)
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@aamadmii';
  await User.create({
    name: 'Admin User',
    email: adminEmail,
    password: process.env.ADMIN_PASSWORD || 'ahmed96955',
    role: 'admin',
  });
  console.log(`✅ Seeded admin user (${adminEmail})`);

  console.log('\nReady! Start the server with: npm run dev\n');
  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
