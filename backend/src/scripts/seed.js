require('dotenv').config();
const { connectDB } = require('../config/db');
const Product = require('../models/Product');
const Banner = require('../models/Banner');
const { ensureAdminUser } = require('../utils/seedAdmin');

const SAMPLE_BANNERS = [
  {
    title: 'Fresh Rose Bouquets',
    subtitle: 'Red, White & Yellow roses • Starting at ₹49',
    imageUrl:
      'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=1000&q=80',
    sortOrder: 1,
    isActive: true,
  },
  {
    title: 'Custom Photo Frames',
    subtitle: '7 frame sizes from 6x8 to 24x36 • Instant rates',
    imageUrl:
      'https://images.unsplash.com/photo-1582582494705-f8ce0b0c24f0?auto=format&fit=crop&w=1000&q=80',
    sortOrder: 2,
    isActive: true,
  },
  {
    title: 'Handmade Gift Cards',
    subtitle: 'Mini cards, custom text, photo & sticker editions',
    imageUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
    sortOrder: 3,
    isActive: true,
  },
];

const SAMPLE_PRODUCTS = [
  {
    name: 'Fresh Rose Flower Bouquet',
    description:
      'Hand-tied fresh rose bouquet wrapped in luxury craft paper with satin ribbon. Choose your preferred rose color (Red, White, or Yellow) and bouquet size (1, 3, 5, or 10 Roses).',
    price: 49,
    category: 'Flower Bouquets',
    brand: 'Twinn Treasures',
    packInfo: 'Red • White • Yellow Roses',
    isCustomizable: true,
    hasVariants: true,
    variants: [
      { option: 'Red Rose', size: '1 Rose', price: 49, stock: 40, isAvailable: true },
      { option: 'Red Rose', size: '3 Roses', price: 100, stock: 30, isAvailable: true },
      { option: 'Red Rose', size: '5 Roses', price: 150, stock: 25, isAvailable: true },
      { option: 'Red Rose', size: '10 Roses', price: 350, stock: 20, isAvailable: true },
      { option: 'White Rose', size: '1 Rose', price: 49, stock: 35, isAvailable: true },
      { option: 'White Rose', size: '3 Roses', price: 100, stock: 25, isAvailable: true },
      { option: 'White Rose', size: '5 Roses', price: 150, stock: 20, isAvailable: true },
      { option: 'White Rose', size: '10 Roses', price: 350, stock: 15, isAvailable: true },
      { option: 'Yellow Rose', size: '1 Rose', price: 49, stock: 35, isAvailable: true },
      { option: 'Yellow Rose', size: '3 Roses', price: 100, stock: 25, isAvailable: true },
      { option: 'Yellow Rose', size: '5 Roses', price: 150, stock: 20, isAvailable: true },
      { option: 'Yellow Rose', size: '10 Roses', price: 350, stock: 15, isAvailable: true },
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=800&q=80',
    stock: 305,
    isAvailable: true,
  },
  {
    name: 'Handcrafted Greeting & Gift Cards',
    description:
      'Artisan handmade cards crafted with love for birthdays, anniversaries, and surprises. Pick from Mini Cards, Only Text Cards, Customized Photo/Sticker + Text, or Photo + Sticker + Text.',
    price: 49,
    category: 'Cards',
    brand: 'Twinn Treasures',
    packInfo: 'Custom Handmade Cards',
    isCustomizable: true,
    hasVariants: true,
    variants: [
      { option: 'Mini Card', size: 'Standard', price: 49, stock: 50, isAvailable: true },
      { option: 'Only Text', size: 'Standard', price: 89, stock: 40, isAvailable: true },
      {
        option: 'Custom Photo or Sticker + Text',
        size: 'Standard',
        price: 120,
        stock: 35,
        isAvailable: true,
      },
      {
        option: 'Photo + Sticker + Text',
        size: 'Standard',
        price: 170,
        stock: 30,
        isAvailable: true,
      },
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
    stock: 155,
    isAvailable: true,
  },
  {
    name: 'Custom Photo Frame',
    description:
      'High-clarity custom photo frame with protective glass and elegant finish. Choose your frame size (6x8 up to 24x36 inches) — price updates automatically based on size.',
    price: 200,
    category: 'Photo Frames',
    brand: 'Twinn Treasures',
    packInfo: '7 Frame Sizes Available',
    isCustomizable: true,
    hasVariants: true,
    variants: [
      { option: 'Standard Frame', size: '6x8', price: 200, stock: 30, isAvailable: true },
      { option: 'Standard Frame', size: '12x8', price: 2500, stock: 12, isAvailable: true },
      { option: 'Standard Frame', size: '12x18', price: 600, stock: 20, isAvailable: true },
      { option: 'Standard Frame', size: '14x20', price: 950, stock: 15, isAvailable: true },
      { option: 'Standard Frame', size: '16x24', price: 1500, stock: 10, isAvailable: true },
      { option: 'Standard Frame', size: '20x30', price: 1900, stock: 8, isAvailable: true },
      { option: 'Standard Frame', size: '24x36', price: 2500, stock: 6, isAvailable: true },
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1582582494705-f8ce0b0c24f0?auto=format&fit=crop&w=800&q=80',
    stock: 101,
    isAvailable: true,
  },
  {
    name: 'Signature Celebration Gift Hamper',
    description:
      'Curated keepsake gift hamper with handmade ribbon wrapping, scented candle, greeting mini card, and assorted chocolates.',
    price: 799,
    category: 'Gift Hampers',
    brand: 'Twinn Treasures',
    packInfo: 'Ribbon Wrapped Box',
    isCustomizable: true,
    hasVariants: false,
    variants: [],
    imageUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
    stock: 20,
    isAvailable: true,
  },
];

async function runSeed() {
  await connectDB();
  const admin = await ensureAdminUser();
  console.log(`Admin verified: ${admin.email}`);

  const count = await Product.countDocuments();
  if (count === 0) {
    for (const item of SAMPLE_PRODUCTS) {
      await Product.create(item);
    }
    console.log(`Seeded ${SAMPLE_PRODUCTS.length} Twinn Treasures products.`);
  } else {
    console.log(`Database already has ${count} products; skipping sample seed.`);
  }

  const bannerCount = await Banner.countDocuments();
  if (bannerCount === 0) {
    await Banner.insertMany(SAMPLE_BANNERS);
    console.log(`Seeded ${SAMPLE_BANNERS.length} Twinn Treasures home slides.`);
  } else {
    console.log(`Database already has ${bannerCount} home slides; skipping banner seed.`);
  }

  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
