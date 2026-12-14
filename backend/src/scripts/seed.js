require('dotenv').config();
const { connectDB } = require('../config/db');
const Product = require('../models/Product');
const Banner = require('../models/Banner');
const { ensureAdminUser } = require('../utils/seedAdmin');
const { ensureDefaultCategories } = require('../routes/categoryRoutes');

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
      'Choose Natural or Artificial bouquets! Pick Add Rose (₹30/rose, increase rose count as you like), Rose with Photo, Rose with Chocolate, or Customized bouquet with add-on items & notes.',
    price: 30,
    category: 'Flower Bouquets',
    brand: 'Twinn Treasures',
    packInfo: 'Natural & Artificial • Custom Rose Count',
    isCustomizable: true,
    hasVariants: false,
    variants: [],
    bouquetConfig: {
      enabled: true,
      types: [
        {
          name: 'Natural',
          perRosePrice: 30,
          photoExtraPrice: 100,
          chocolateExtraPrice: 120,
          customBasePrice: 50,
          minRoses: 1,
          maxRoses: 50,
          isAvailable: true,
        },
        {
          name: 'Artificial',
          perRosePrice: 25,
          photoExtraPrice: 90,
          chocolateExtraPrice: 110,
          customBasePrice: 50,
          minRoses: 1,
          maxRoses: 50,
          isAvailable: true,
        },
      ],
      colors: [
        { name: 'Red Rose', isAvailable: true },
        { name: 'White Rose', isAvailable: true },
        { name: 'Yellow Rose', isAvailable: true },
        { name: 'Pink Rose', isAvailable: true },
      ],
      customItems: [
        { name: 'Polaroid Photo Print', price: 60, isAvailable: true },
        { name: 'Greeting Mini Card', price: 49, isAvailable: true },
        { name: 'Dairy Milk / Chocolates', price: 120, isAvailable: true },
        { name: 'Fairy Lights', price: 80, isAvailable: true },
        { name: 'Teddy Keychain', price: 110, isAvailable: true },
        { name: 'Luxury Ribbon Wrap', price: 40, isAvailable: true },
      ],
    },
    imageUrl:
      'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=800&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Red Rose',
      },
      {
        url: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80',
        optionTag: 'White Rose',
      },
      {
        url: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Yellow Rose',
      },
      {
        url: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Pink Rose',
      },
    ],
    stock: 100,
    isAvailable: true,
  },
  {
    name: 'Handmade Gift Cards',
    description:
      'Artisan handmade gift cards crafted with love. Pick Mini Gift Card, Only Text Gift Card, Custom Photo or Sticker + Text, or Photo + Sticker + Text — rate updates instantly.',
    price: 49,
    category: 'Cards',
    brand: 'Twinn Treasures',
    packInfo: 'Gift Cards Only',
    isCustomizable: true,
    hasVariants: true,
    variants: [
      { option: 'Mini Gift Card', size: 'Standard', price: 49, stock: 50, isAvailable: true },
      { option: 'Only Text Gift Card', size: 'Standard', price: 89, stock: 40, isAvailable: true },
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
    images: [
      {
        url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Mini Gift Card',
      },
      {
        url: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Custom Photo or Sticker + Text',
      },
      {
        url: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Photo + Sticker + Text',
      },
    ],
    stock: 155,
    isAvailable: true,
  },
  {
    name: 'Custom Chocolate Box',
    description:
      'Build your own chocolate gift box! Choose Classic Box or Heart Box, tick all the chocolates you want (KitKat, Munch, Dairy Milk Silk, Ferrero Rocher & more), or add custom requests.',
    price: 60,
    category: 'Chocolate Boxes',
    brand: 'Twinn Treasures',
    packInfo: 'Tick Your Favorite Chocolates',
    isCustomizable: true,
    hasVariants: false,
    variants: [],
    hamperConfig: {
      enabled: true,
      allowCustomOption: true,
      groups: [
        {
          name: 'Classic Gift Box',
          basePrice: 60,
          customExtraPrice: 0,
          isAvailable: true,
          items: [
            { name: 'KitKat', price: 30, isAvailable: true },
            { name: 'Munch', price: 20, isAvailable: true },
            { name: 'Dairy Milk Silk', price: 120, isAvailable: true },
            { name: '5 Star', price: 25, isAvailable: true },
            { name: 'Perk', price: 20, isAvailable: true },
            { name: 'Snickers', price: 50, isAvailable: true },
            { name: 'Milky Bar', price: 25, isAvailable: true },
            { name: 'Kinder Joy', price: 60, isAvailable: true },
            { name: 'Ferrero Rocher (3 pcs)', price: 180, isAvailable: true },
          ],
        },
        {
          name: 'Heart Luxury Box',
          basePrice: 120,
          customExtraPrice: 0,
          isAvailable: true,
          items: [
            { name: 'KitKat', price: 30, isAvailable: true },
            { name: 'Munch', price: 20, isAvailable: true },
            { name: 'Dairy Milk Silk', price: 120, isAvailable: true },
            { name: '5 Star', price: 25, isAvailable: true },
            { name: 'Perk', price: 20, isAvailable: true },
            { name: 'Snickers', price: 50, isAvailable: true },
            { name: 'Milky Bar', price: 25, isAvailable: true },
            { name: 'Kinder Joy', price: 60, isAvailable: true },
            { name: 'Ferrero Rocher (3 pcs)', price: 180, isAvailable: true },
          ],
        },
      ],
    },
    imageUrl:
      'https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Classic Gift Box',
      },
      {
        url: 'https://images.unsplash.com/photo-1481391319762-47dff72954d9?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Heart Luxury Box',
      },
    ],
    stock: 60,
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
    images: [
      {
        url: 'https://images.unsplash.com/photo-1582582494705-f8ce0b0c24f0?auto=format&fit=crop&w=800&q=80',
        optionTag: '6x8',
      },
      {
        url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
        optionTag: '12x18',
      },
      {
        url: 'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?auto=format&fit=crop&w=800&q=80',
        optionTag: '16x24',
      },
    ],
    stock: 101,
    isAvailable: true,
  },
  {
    name: 'Signature Celebration Gift Hamper',
    description:
      'Build your custom hamper! Choose Girls or Boys, tick all the gift items you want to include, or enable Customized option for personal requests.',
    price: 99,
    category: 'Gift Hampers',
    brand: 'Twinn Treasures',
    packInfo: 'Girls & Boys Checklist Hampers',
    isCustomizable: true,
    hasVariants: false,
    variants: [],
    hamperConfig: {
      enabled: true,
      allowCustomOption: true,
      groups: [
        {
          name: 'Girls',
          basePrice: 99,
          customExtraPrice: 0,
          isAvailable: true,
          items: [
            { name: 'Scrunchies & Hair Clip', price: 60, isAvailable: true },
            { name: 'Scented Jar Candle', price: 150, isAvailable: true },
            { name: 'Earrings / Jewellery', price: 180, isAvailable: true },
            { name: 'Chocolates Pack', price: 120, isAvailable: true },
            { name: 'Cute Keychain', price: 80, isAvailable: true },
            { name: 'Mini Greeting Card', price: 49, isAvailable: true },
            { name: 'Soft Teddy Plush', price: 220, isAvailable: true },
          ],
        },
        {
          name: 'Boys',
          basePrice: 99,
          customExtraPrice: 0,
          isAvailable: true,
          items: [
            { name: 'Leather Wallet', price: 350, isAvailable: true },
            { name: 'Signature Perfume / Deo', price: 299, isAvailable: true },
            { name: 'Wristwatch / Bracelet', price: 399, isAvailable: true },
            { name: 'Chocolates Pack', price: 120, isAvailable: true },
            { name: 'Metal Keychain', price: 80, isAvailable: true },
            { name: 'Sunglasses', price: 250, isAvailable: true },
            { name: 'Mini Greeting Card', price: 49, isAvailable: true },
          ],
        },
      ],
    },
    imageUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Girls',
      },
      {
        url: 'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Boys',
      },
      {
        url: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=800&q=80',
        optionTag: 'Customized',
      },
    ],
    stock: 50,
    isAvailable: true,
  },
];

async function runSeed() {
  const upgrade = process.argv.includes('--upgrade');
  await connectDB();
  const admin = await ensureAdminUser();
  console.log(`Admin verified: ${admin.email}`);
  await ensureDefaultCategories();

  const count = await Product.countDocuments();
  if (count === 0) {
    for (const item of SAMPLE_PRODUCTS) {
      await Product.create(item);
    }
    console.log(`Seeded ${SAMPLE_PRODUCTS.length} Twinn Treasures products.`);
  } else if (upgrade) {
    for (const sample of SAMPLE_PRODUCTS) {
      const existing = await Product.findOne({ category: sample.category });
      if (!existing) {
        await Product.create(sample);
        console.log(`Added missing sample product: ${sample.name}`);
        continue;
      }
      if (sample.bouquetConfig?.enabled && !existing.bouquetConfig?.enabled) {
        existing.bouquetConfig = sample.bouquetConfig;
        existing.hasVariants = false;
        existing.variants = [];
        existing.packInfo = sample.packInfo;
        existing.description = sample.description;
        existing.isCustomizable = true;
        existing.stock = Math.max(existing.stock || 0, sample.stock);
        await existing.save();
        console.log(`Upgraded bouquet config on: ${existing.name}`);
      } else if (sample.hamperConfig?.enabled && !existing.hamperConfig?.enabled) {
        existing.hamperConfig = sample.hamperConfig;
        existing.hasVariants = false;
        existing.variants = [];
        existing.packInfo = sample.packInfo;
        existing.description = sample.description;
        existing.isCustomizable = true;
        existing.stock = Math.max(existing.stock || 0, sample.stock);
        await existing.save();
        console.log(`Upgraded hamper config on: ${existing.name}`);
      } else if (sample.category === 'Cards') {
        const legacyNames = new Set([
          'birthday special card',
          'anniversary love card',
          'explosion / pop-up card',
        ]);
        const hasLegacyExtras = existing.variants.some((v) =>
          legacyNames.has(String(v.option || '').trim().toLowerCase())
        );
        if (hasLegacyExtras || existing.name !== sample.name) {
          existing.name = sample.name;
          existing.packInfo = sample.packInfo;
          existing.description = sample.description;
          existing.variants = sample.variants;
          await existing.save();
          console.log(`Updated Cards to Gift Cards only on: ${existing.name}`);
        }
      }

      // Ensure every product has multi-photo gallery slides if none were uploaded yet
      if (sample.images?.length > 0 && (!existing.images || existing.images.length === 0)) {
        existing.images = sample.images;
        await existing.save();
        console.log(`Added multi-slide gallery images on: ${existing.name}`);
      }
    }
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
