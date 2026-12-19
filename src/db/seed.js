import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { execute, queryOne, withTransaction } from '../config/db.js';
import { slugify } from '../utils/slugify.js';

const CATEGORY_SEED = [
  {
    name: 'Mobiles & Tablets',
    description: 'Smartphones, feature phones, tablets, and mobile accessories.',
    icon: 'smartphone',
    subcategories: ['Smartphones', 'Tablets', 'Accessories', 'Smart Watches'],
  },
  {
    name: 'Electronics & Computers',
    description: 'Laptops, desktops, cameras, gaming consoles, and audio gear.',
    icon: 'laptop',
    subcategories: ['Laptops', 'Desktop PCs', 'Cameras', 'Gaming Consoles', 'Audio & Headphones'],
  },
  {
    name: 'Vehicles',
    description: 'Cars, motorcycles, bicycles, and auto parts.',
    icon: 'car',
    subcategories: ['Cars', 'Motorcycles', 'Bicycles', 'Spare Parts'],
  },
  {
    name: 'Property',
    description: 'Houses, apartments, plots, and commercial spaces for sale or rent.',
    icon: 'home',
    subcategories: ['Houses', 'Apartments & Flats', 'Plots & Land', 'Offices & Shops'],
  },
  {
    name: 'Furniture & Home Decor',
    description: 'Sofas, beds, office furniture, kitchen appliances, and decor.',
    icon: 'sofa',
    subcategories: ['Sofas & Chairs', 'Beds & Wardrobes', 'Office Furniture', 'Home Appliances'],
  },
  {
    name: 'Fashion & Beauty',
    description: 'Clothing, footwear, watches, bags, and accessories.',
    icon: 'shirt',
    subcategories: ['Mens Clothing', 'Womens Clothing', 'Footwear', 'Watches & Jewelry'],
  },
];

const SAMPLE_ADS = [
  {
    category: 'Mobiles & Tablets',
    subcategory: 'Smartphones',
    title: 'iPhone 14 Pro Max 256GB PTA Approved',
    description:
      'Space Black, 256GB, PTA approved. Battery health is 92%, never opened or repaired. Box and original cable included. Serious buyers only.',
    price: 285000,
    currency: 'PKR',
    condition: 'like_new',
    location: 'Karachi',
    contactPhone: '+92-300-1234567',
    images: ['https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=800'],
  },
  {
    category: 'Electronics & Computers',
    subcategory: 'Laptops',
    title: 'MacBook Air M2 13-inch 8GB/256GB',
    description:
      'Midnight color, 45 cycle count. Used lightly for university classes and coding. Comes with charger and sleeve.',
    price: 245000,
    currency: 'PKR',
    condition: 'like_new',
    location: 'Lahore',
    contactPhone: '+92-321-7654321',
    images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800'],
  },
  {
    category: 'Vehicles',
    subcategory: 'Motorcycles',
    title: 'Honda CG 125 2024 Model',
    description:
      'Red CG 125, first owner, 6,500 km driven. Karachi number with smart card and complete file available.',
    price: 210000,
    currency: 'PKR',
    condition: 'used',
    location: 'Karachi',
    contactPhone: '+92-333-5551234',
    images: ['https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800'],
  },
  {
    category: 'Vehicles',
    subcategory: 'Cars',
    title: 'Toyota Corolla Altis 1.6 CVT 2021',
    description:
      'White Altis 1.6 auto, home used and maintained at Toyota dealership. Complete documents, tax paid up to date.',
    price: 5450000,
    currency: 'PKR',
    condition: 'used',
    location: 'Islamabad',
    contactPhone: '+92-301-9988776',
    images: ['https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800'],
  },
  {
    category: 'Furniture & Home Decor',
    subcategory: 'Office Furniture',
    title: 'Mesh Office Chair with Lumbar Support',
    description:
      'New ergonomic mesh chair with adjustable armrests, headrest, and tilt lock. Available for pickup in Gulberg.',
    price: 28000,
    currency: 'PKR',
    condition: 'new',
    location: 'Lahore',
    contactPhone: '+92-345-2233445',
    images: ['https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800'],
  },
  {
    category: 'Electronics & Computers',
    subcategory: 'Gaming Consoles',
    title: 'PS5 Disc Edition + 2 Controllers',
    description:
      '825GB Disc Edition working fine, no stick drift. Includes 2 DualSense controllers, power/HDMI cables, and FC 24 disc.',
    price: 155000,
    currency: 'PKR',
    condition: 'used',
    location: 'Rawalpindi',
    contactPhone: '+92-312-4455667',
    images: ['https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800'],
  },
  {
    category: 'Property',
    subcategory: 'Apartments & Flats',
    title: '2 Bed Apartment for Rent - Clifton Block 4',
    description:
      '2 bed DD portion in a gated building. Backup generator, lift, reserved parking, and balcony. Family preferred.',
    price: 95000,
    currency: 'PKR',
    condition: 'like_new',
    location: 'Karachi',
    contactPhone: '+92-300-8877665',
    images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800'],
  },
  {
    category: 'Mobiles & Tablets',
    subcategory: 'Smart Watches',
    title: 'Apple Watch Series 9 GPS 45mm',
    description:
      'Box pack Midnight Aluminum with Sport Band. Selling because it was a gift and I use Android.',
    price: 112000,
    currency: 'PKR',
    condition: 'new',
    location: 'Islamabad',
    contactPhone: '+92-322-3344556',
    images: ['https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800'],
  },
  {
    category: 'Electronics & Computers',
    subcategory: 'Audio & Headphones',
    title: 'Sony WH-1000XM5 Headphones (Silver)',
    description:
      'Used for about 3 months at home. Great sound and noise cancellation. Carrying case and aux cable included.',
    price: 78000,
    currency: 'PKR',
    condition: 'like_new',
    location: 'Faisalabad',
    contactPhone: '+92-304-6677889',
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'],
  },
  {
    category: 'Fashion & Beauty',
    subcategory: 'Watches & Jewelry',
    title: 'Casio G-Shock GA-2100 Black',
    description:
      'Original Casio G-Shock GA-2100-1A1 matte black. Comes with tin box, manual, and warranty card.',
    price: 32500,
    currency: 'PKR',
    condition: 'new',
    location: 'Multan',
    contactPhone: '+92-331-1122334',
    images: ['https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800'],
  },
];

export function seedDatabase({ quiet = false } = {}) {
  const existingUsers = queryOne('SELECT COUNT(*) AS count FROM users');
  const existingCategories = queryOne('SELECT COUNT(*) AS count FROM categories');

  const log = (...args) => {
    if (!quiet) console.log(...args);
  };

  if (existingUsers.count > 0 && existingCategories.count > 0) {
    log('[SEED] Database already seeded. Skipping.');
    return { seeded: false };
  }

  const adminHash = bcrypt.hashSync(env.seed.adminPassword, 10);
  const demoHash = bcrypt.hashSync(env.seed.demoUserPassword, 10);

  withTransaction(() => {
    let admin = queryOne('SELECT id FROM users WHERE email = ?', [env.seed.adminEmail]);
    if (!admin) {
      const res = execute(
        `INSERT INTO users (name, email, password, role, phone, location, bio)
         VALUES (?, ?, ?, 'admin', '+92-300-0000001', 'Karachi', 'Site admin.')`,
        [env.seed.adminName, env.seed.adminEmail, adminHash]
      );
      admin = { id: res.lastInsertRowid };
    }

    let demo = queryOne('SELECT id FROM users WHERE email = ?', [env.seed.demoUserEmail]);
    if (!demo) {
      const res = execute(
        `INSERT INTO users (name, email, password, role, phone, location, bio)
         VALUES (?, ?, ?, 'user', '+92-300-1234567', 'Karachi', 'Buying and selling electronics and used stuff around Karachi.')`,
        [env.seed.demoUserName, env.seed.demoUserEmail, demoHash]
      );
      demo = { id: res.lastInsertRowid };
    }

    const categoryMap = new Map();
    const subcategoryMap = new Map();

    for (const cat of CATEGORY_SEED) {
      const catSlug = slugify(cat.name);
      let catRow = queryOne('SELECT id FROM categories WHERE slug = ?', [catSlug]);
      if (!catRow) {
        const res = execute(
          `INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)`,
          [cat.name, catSlug, cat.description, cat.icon]
        );
        catRow = { id: res.lastInsertRowid };
      }
      categoryMap.set(cat.name, catRow.id);

      for (const subName of cat.subcategories) {
        const subSlug = slugify(`${cat.name}-${subName}`);
        let subRow = queryOne('SELECT id FROM subcategories WHERE slug = ?', [subSlug]);
        if (!subRow) {
          const res = execute(
            `INSERT INTO subcategories (category_id, name, slug, description) VALUES (?, ?, ?, ?)`,
            [catRow.id, subName, subSlug, `${subName} under ${cat.name}`]
          );
          subRow = { id: res.lastInsertRowid };
        }
        subcategoryMap.set(`${cat.name}::${subName}`, subRow.id);
      }
    }

    const existingAds = queryOne('SELECT COUNT(*) AS count FROM ads');
    if (existingAds.count === 0) {
      SAMPLE_ADS.forEach((ad, idx) => {
        const ownerId = idx % 3 === 0 ? admin.id : demo.id;
        const categoryId = categoryMap.get(ad.category);
        const subcategoryId = subcategoryMap.get(`${ad.category}::${ad.subcategory}`) || null;
        execute(
          `INSERT INTO ads (
             user_id, category_id, subcategory_id, title, description, price, currency,
             condition, location, contact_phone, images, status, views
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
          [
            ownerId,
            categoryId,
            subcategoryId,
            ad.title,
            ad.description,
            ad.price,
            ad.currency,
            ad.condition,
            ad.location,
            ad.contactPhone,
            JSON.stringify(ad.images),
            12 + idx * 7,
          ]
        );
      });
    }

    const existingFavs = queryOne('SELECT COUNT(*) AS count FROM favorites');
    if (existingFavs.count === 0) {
      const firstAd = queryOne('SELECT id FROM ads ORDER BY id ASC LIMIT 1');
      if (firstAd) {
        execute('INSERT OR IGNORE INTO favorites (user_id, ad_id) VALUES (?, ?)', [
          demo.id,
          firstAd.id,
        ]);
      }
    }
  });

  log('[SEED] Seeded admin, demo user, categories, subcategories, and sample ads.');
  return { seeded: true };
}
