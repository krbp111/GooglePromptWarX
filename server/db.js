import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.VEYORAK_DB_PATH || path.join(__dirname, 'veyorak.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('business_owner','customer','mall_admin','staff','platform_admin')),
      language TEXT NOT NULL DEFAULT 'en',
      phone TEXT DEFAULT '',
      city TEXT DEFAULT 'Bengaluru',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS malls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_user_id INTEGER,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      building_info TEXT NOT NULL,
      floors_json TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      total_discovery_views INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(admin_user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS mall_promotions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mall_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_text TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(mall_id) REFERENCES malls(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS businesses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER,
      mall_id INTEGER,
      floor_number INTEGER DEFAULT 0,
      shop_number TEXT DEFAULT '',
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('barber_shop','restaurant','clothing_store','automobile','grocery','electronics')),
      description TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      phone TEXT NOT NULL,
      opening_hours TEXT NOT NULL DEFAULT '09:30 AM - 09:30 PM',
      logo_url TEXT DEFAULT '',
      verified INTEGER NOT NULL DEFAULT 0,
      subscription_plan TEXT NOT NULL DEFAULT 'free' CHECK(subscription_plan IN ('free','growth','enterprise')),
      views_count INTEGER NOT NULL DEFAULT 0,
      enquiry_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY(mall_id) REFERENCES malls(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'product' CHECK(type IN ('product','service')),
      description TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      discount_percent REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 25,
      unit_or_duration TEXT NOT NULL DEFAULT '1 unit',
      specs_json TEXT NOT NULL DEFAULT '{}',
      image_url TEXT NOT NULL DEFAULT '',
      views_count INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_percent REAL NOT NULL,
      min_order REAL NOT NULL DEFAULT 0,
      valid_until TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      product_name TEXT NOT NULL,
      target_audience TEXT NOT NULL,
      objective TEXT NOT NULL,
      discount_percent REAL NOT NULL DEFAULT 0,
      duration TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      strategy TEXT NOT NULL,
      headline TEXT NOT NULL,
      caption TEXT NOT NULL,
      whatsapp_text TEXT NOT NULL,
      hashtags TEXT NOT NULL,
      poster_config_json TEXT NOT NULL,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT DEFAULT '',
      service_name TEXT NOT NULL,
      appointment_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','completed','cancelled')),
      assigned_staff_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
      FOREIGN KEY(customer_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      business_id INTEGER NOT NULL,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      promo_code TEXT DEFAULT '',
      delivery_info TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'PHONEPE_DEMO',
      payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING','PAID','FAILED','REFUND_REQUESTED','REFUNDED')),
      order_status TEXT NOT NULL DEFAULT 'PLACED' CHECK(order_status IN ('PLACED','CONFIRMED','PREPARING','COMPLETED','CANCELLED')),
      transaction_ref TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(customer_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      customer_id INTEGER,
      business_id INTEGER NOT NULL,
      gateway TEXT NOT NULL DEFAULT 'PHONEPE_DEMO',
      merchant_transaction_id TEXT NOT NULL UNIQUE,
      provider_reference TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('INITIATED','SUCCESS','FAILED','REFUNDED')),
      mode_label TEXT NOT NULL DEFAULT 'DEMO MODE',
      checksum_preview TEXT NOT NULL DEFAULT '',
      verified_on_server INTEGER NOT NULL DEFAULT 0,
      raw_callback_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      owner_reply TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','flagged','hidden')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favourites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      business_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(customer_id, business_id),
      FOREIGN KEY(customer_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      business_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      permissions_json TEXT NOT NULL,
      shift_schedule TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      assigned_staff_id INTEGER,
      title TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
      status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','in_progress','done')),
      due_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      message TEXT NOT NULL,
      reply TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER,
      actor_name TEXT NOT NULL,
      role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT DEFAULT '',
      details TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount === 0) {
    seedDemoData();
  }
}

export function logActivity({ actorUserId = null, actorName = 'System', role = 'system', action, targetType, targetId = '', details = '' }) {
  db.prepare(
    `INSERT INTO activity_logs (actor_user_id, actor_name, role, action, target_type, target_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(actorUserId, actorName, role, action, targetType, String(targetId), details);
}

function seedDemoData() {
  const demoPass = hashPassword('Demo@123');
  const insertUser = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, language, phone, city) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const ownerRes = insertUser.run('Aarav Mehta', 'owner@veyorak.demo', demoPass, 'business_owner', 'en', '+91 98450 11223', 'Bengaluru');
  const customerRes = insertUser.run('Priya Nair', 'customer@veyorak.demo', demoPass, 'customer', 'en', '+91 98450 33445', 'Bengaluru');
  const mallAdminRes = insertUser.run('Rohan Kulkarni', 'mall@veyorak.demo', demoPass, 'mall_admin', 'en', '+91 98450 55667', 'Bengaluru');
  const staffRes = insertUser.run('Vikram Gowda', 'staff@veyorak.demo', demoPass, 'staff', 'kn', '+91 98450 77889', 'Bengaluru');
  const adminRes = insertUser.run('Krishna (Founder & Admin)', 'admin@veyorak.demo', demoPass, 'platform_admin', 'en', '+91 98450 99000', 'Bengaluru');

  const ownerId = Number(ownerRes.lastInsertRowid);
  const customerId = Number(customerRes.lastInsertRowid);
  const mallAdminId = Number(mallAdminRes.lastInsertRowid);
  const staffUserId = Number(staffRes.lastInsertRowid);
  const adminId = Number(adminRes.lastInsertRowid);

  // Malls
  const insertMall = db.prepare(
    `INSERT INTO malls (admin_user_id, name, location, city, address, building_info, floors_json, lat, lng, total_discovery_views)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const abcFloors = [
    { floor: 0, label: 'Ground Floor', categories: ['Grocery', 'Supermarket', 'Electronics'] },
    { floor: 1, label: 'First Floor', categories: ['Clothing', 'Fashion', 'Footwear'] },
    { floor: 2, label: 'Second Floor', categories: ['Restaurants', 'Food Court', 'Cafés'] },
    { floor: 3, label: 'Third Floor', categories: ['Entertainment', 'Barber & Grooming', 'Services'] },
  ];

  const mall1Res = insertMall.run(
    mallAdminId,
    'ABC Shopping Mall (Demo)',
    'MG Road Central Hub',
    'Bengaluru',
    '100 MG Road, Central Business District, Bengaluru 560001',
    '4-Level Smart Commercial Complex • 2 QR Entrances • Central Elevators & Escalators • 450 Parking Bays',
    JSON.stringify(abcFloors),
    12.9756,
    77.6066,
    4820
  );
  const mall1Id = Number(mall1Res.lastInsertRowid);

  const mall2Floors = [
    { floor: 0, label: 'Ground Floor', categories: ['Supermarket', 'Pharmacy', 'Quick Bites'] },
    { floor: 1, label: 'First Floor', categories: ['Apparel', 'Lifestyle'] },
    { floor: 2, label: 'Second Floor', categories: ['Dining', 'Electronics'] },
  ];
  const mall2Res = insertMall.run(
    mallAdminId,
    'Orion Global Galleria (Demo)',
    'Indiranagar 100ft Road',
    'Bengaluru',
    '42 100 Feet Road, Indiranagar, Bengaluru 560038',
    '3-Level Lifestyle Hub • Accessible Lifts • EV Charging Zone',
    JSON.stringify(mall2Floors),
    12.9784,
    77.6408,
    2910
  );
  const mall2Id = Number(mall2Res.lastInsertRowid);

  db.prepare(
    `INSERT INTO mall_promotions (mall_id, title, description, discount_text, valid_until) VALUES (?, ?, ?, ?, ?)`
  ).run(mall1Id, 'Weekend Mega Atrium Festival', 'Flat savings across Fashion, Dining & Electronics inside ABC Shopping Mall.', 'Up to 30% OFF', '2026-12-31');
  db.prepare(
    `INSERT INTO mall_promotions (mall_id, title, description, discount_text, valid_until) VALUES (?, ?, ?, ?, ?)`
  ).run(mall2Id, 'Smart Evening Dining Pass', 'Complimentary dessert or beverage on Food Court orders above ₹699.', 'Free Add-On', '2026-12-25');

  // 6 Businesses covering all 6 dynamic industry categories
  const insertBiz = db.prepare(
    `INSERT INTO businesses (owner_id, mall_id, floor_number, shop_number, name, category, description, address, city, lat, lng, phone, opening_hours, verified, subscription_plan, views_count, enquiry_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const b1 = Number(
    insertBiz.run(
      ownerId,
      mall1Id,
      3,
      '3F-04',
      'Crown & Blade Studio (Demo)',
      'barber_shop',
      'Signature black-and-gold grooming lounge offering precision fades, beard sculpting, and spa rituals.',
      'Shop 3F-04, Third Floor, ABC Shopping Mall, MG Road, Bengaluru',
      'Bengaluru',
      12.9759,
      77.6071,
      '+91 80 4111 2201',
      '10:00 AM - 09:30 PM',
      1,
      'growth',
      1420,
      38
    ).lastInsertRowid
  );

  const b2 = Number(
    insertBiz.run(
      ownerId,
      mall1Id,
      2,
      '2F-12',
      'SpiceCraft Kitchen & Café (Demo)',
      'restaurant',
      'Artisanal Indian & global fusion dining with curated office lunch combos, fresh brews, and table reservations.',
      'Shop 2F-12, Second Floor, ABC Shopping Mall, MG Road, Bengaluru',
      'Bengaluru',
      12.9754,
      77.6062,
      '+91 80 4111 2202',
      '11:00 AM - 11:00 PM',
      1,
      'enterprise',
      2680,
      64
    ).lastInsertRowid
  );

  const b3 = Number(
    insertBiz.run(
      ownerId,
      mall1Id,
      1,
      '1F-08',
      'Vastra Atelier & Co. (Demo)',
      'clothing_store',
      'Minimalist contemporary fashion, ethnic festive edits, breathable linens, and curated accessories.',
      'Shop 1F-08, First Floor, ABC Shopping Mall, MG Road, Bengaluru',
      'Bengaluru',
      12.9758,
      77.6068,
      '+91 80 4111 2203',
      '10:30 AM - 09:30 PM',
      1,
      'growth',
      1890,
      45
    ).lastInsertRowid
  );

  const b4 = Number(
    insertBiz.run(
      ownerId,
      null,
      0,
      'LOCAL-01',
      'VoltDrive Auto Care & Spares (Demo)',
      'automobile',
      'Multi-brand EV & ICE diagnostics, genuine spare parts, detailing, and express periodic servicing.',
      '18 Residency Road Cross, Ashok Nagar, Bengaluru 560025',
      'Bengaluru',
      12.9718,
      77.6012,
      '+91 80 4111 2204',
      '08:30 AM - 08:00 PM',
      1,
      'growth',
      1150,
      52
    ).lastInsertRowid
  );

  const b5 = Number(
    insertBiz.run(
      ownerId,
      mall1Id,
      0,
      'GF-02',
      'HarvestBasket Fresh Mart (Demo)',
      'grocery',
      'Farm-fresh organic produce, pantry staples, cold-pressed oils, and daily neighborhood bundles.',
      'Shop GF-02, Ground Floor, ABC Shopping Mall, MG Road, Bengaluru',
      'Bengaluru',
      12.9752,
      77.6065,
      '+91 80 4111 2205',
      '07:30 AM - 10:00 PM',
      1,
      'free',
      3120,
      71
    ).lastInsertRowid
  );

  const b6 = Number(
    insertBiz.run(
      ownerId,
      mall1Id,
      0,
      'GF-09',
      'NexPulse Electronics Hub (Demo)',
      'electronics',
      'Smartphones, ultrabooks, audio gear, certified warranties, and student/creator tech setups.',
      'Shop GF-09, Ground Floor, ABC Shopping Mall, MG Road, Bengaluru',
      'Bengaluru',
      12.9761,
      77.6074,
      '+91 80 4111 2206',
      '10:00 AM - 09:30 PM',
      1,
      'enterprise',
      2950,
      59
    ).lastInsertRowid
  );

  // Products & Services
  const insertProduct = db.prepare(
    `INSERT INTO products (business_id, name, type, description, price, discount_percent, stock, unit_or_duration, specs_json, views_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  // Barber Shop
  insertProduct.run(b1, 'Executive Fade & Beard Sculpt', 'service', 'Tailored haircut, hot-towel beard line-up, and matte styling finish.', 599, 15, 99, '45 mins', JSON.stringify({ specialist: 'Master Barber Vikram', includes: 'Hot Towel + Hair Wash' }), 420);
  insertProduct.run(b1, 'Charcoal Detox Facial & Grooming', 'service', 'Deep pore cleanse with hydrating serum for office professionals.', 899, 10, 99, '50 mins', JSON.stringify({ specialist: 'Senior Stylist Arjun', skinType: 'All skin types' }), 290);
  insertProduct.run(b1, 'Argan Matte Clay Pomade (100g)', 'product', 'Zero-shine natural hold styling clay.', 450, 0, 18, '100g jar', JSON.stringify({ hold: 'Strong', finish: 'Natural Matte' }), 175);

  // Restaurant
  insertProduct.run(b2, 'Signature Tandoori Platter Combo', 'product', 'Smoky paneer & herb skewers, garlic naan, dal makhani, and mint cooler.', 499, 20, 40, 'Serves 2', JSON.stringify({ dietary: 'Veg / High Protein', spice: 'Medium' }), 680);
  insertProduct.run(b2, 'Corporate Express Lunch Bowl', 'product', 'Balanced rice bowl, seasonal curry, salad, and iced lemon tea.', 279, 10, 65, '1 bowl', JSON.stringify({ dietary: 'Veg & Non-Veg options', prepTime: '12 mins' }), 540);
  insertProduct.run(b2, 'Weekend Chef Table Reservation (4 Guests)', 'service', 'Priority window seating with complimentary welcome mocktails.', 200, 0, 12, '90 mins table', JSON.stringify({ seating: 'Atrium View', refundableDeposit: 'Yes' }), 230);

  // Clothing
  insertProduct.run(b3, 'Linen Tailored Overshirt — Sand', 'product', 'Breathable pure linen overshirt crafted for warm-weather smart casuals.', 1899, 15, 22, '1 piece', JSON.stringify({ sizes: 'S, M, L, XL', color: 'Beige Sand', fabric: '100% Linen' }), 510);
  insertProduct.run(b3, 'Monochrome Silk-Blend Kurta Set', 'product', 'Festive minimal silhouette with subtle tonal embroidery.', 2999, 20, 14, '2-piece set', JSON.stringify({ sizes: 'M, L, XL', color: 'Obsidian Black', season: 'Festive Edit' }), 460);
  insertProduct.run(b3, 'Personal Wardrobe Styling Session', 'service', '1-on-1 curated outfit pairing inside Vastra Atelier.', 0, 0, 20, '30 mins', JSON.stringify({ stylist: 'Meera R.', complimentary: 'With purchase' }), 180);

  // Automobile
  insertProduct.run(b4, 'Express 40-Point Periodic Car Service', 'service', 'Synthetic oil change, brake inspection, coolant top-up, and OBD scan.', 3499, 15, 15, '2 hours', JSON.stringify({ bay: 'Bay 1 & 2', warranty: '30-day service warranty' }), 390);
  insertProduct.run(b4, 'Ceramic Paint Shield Detailing', 'service', 'Foam wash, clay bar decontamination, and 1-year hydrophobic coat.', 4999, 10, 6, '4 hours', JSON.stringify({ bay: 'Detailing Studio', protection: '12 Months' }), 260);
  insertProduct.run(b4, 'Bosch Twin-Blade Wiper Kit + Air Filter', 'product', 'OEM-grade all-weather wiper blades and HEPA cabin filter.', 1299, 5, 7, '1 kit', JSON.stringify({ brand: 'Bosch', compatibility: 'Hatchback / Sedan' }), 195);

  // Grocery
  insertProduct.run(b5, 'Organic Family Fresh Produce Box (5kg)', 'product', 'Farm-harvested tomatoes, spinach, apples, bananas, and herbs.', 449, 12, 34, '5 kg box', JSON.stringify({ origin: 'Local Certified Farms', freshness: 'Harvested < 24h' }), 790);
  insertProduct.run(b5, 'Cold-Pressed Groundnut Oil (2L)', 'product', 'Unrefined wood-pressed cooking oil rich in natural antioxidants.', 620, 8, 28, '2 Litres', JSON.stringify({ purity: '100% Wood-Pressed', shelfLife: '9 Months' }), 410);
  insertProduct.run(b5, 'Artisan Sourdough & Millet Breakfast Pack', 'product', 'Wholegrain sourdough loaf + sprouted ragi pancake mix.', 299, 10, 5, '2 items', JSON.stringify({ preservatives: 'None', dailyBatch: 'Morning 7 AM' }), 340);

  // Electronics
  insertProduct.run(b6, 'AeroBook 14 Creator Ultrabook (16GB/512GB)', 'product', 'Lightweight aluminum laptop with 2.8K OLED display and 14h battery.', 68990, 10, 6, '1 unit', JSON.stringify({ brand: 'NexTech', warranty: '2 Years Official', specs: '16GB RAM, 512GB NVMe' }), 860);
  insertProduct.run(b6, 'SonicPulse ANC Wireless Headphones', 'product', '45dB Hybrid Active Noise Cancellation with 50-hour playback.', 4999, 20, 24, '1 unit', JSON.stringify({ brand: 'SonicPulse', warranty: '1 Year Replacement', bluetooth: 'v5.4' }), 620);
  insertProduct.run(b6, 'Same-Day Laptop SSD & RAM Upgrade', 'service', 'Certified data-safe hardware upgrade with thermal paste refresh.', 799, 0, 20, '60 mins', JSON.stringify({ technician: 'Certified Hardware Lab', warranty: '90 Days Labor' }), 280);

  // Offers / Promo codes
  const insertOffer = db.prepare(
    `INSERT INTO offers (business_id, code, title, description, discount_percent, min_order, valid_until) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertOffer.run(b1, 'GROOM15', 'Weekend Sharp Look', '15% off haircuts & beard styling bookings.', 15, 300, '2026-12-31');
  insertOffer.run(b2, 'WELCOME10', 'VEYORAK Welcome Feast', '10% off on your first food order above ₹250.', 10, 250, '2026-12-31');
  insertOffer.run(b3, 'STYLE15', 'Festive Wardrobe Edit', '15% off curated linen & festive apparel.', 15, 999, '2026-12-31');
  insertOffer.run(b4, 'AUTO15', 'Safe Drive Checkup', '15% off periodic servicing & spare kits.', 15, 1000, '2026-12-31');
  insertOffer.run(b5, 'GROCERY5', 'Daily Fresh Savings', '5% instant off on daily grocery baskets.', 5, 200, '2026-12-31');
  insertOffer.run(b6, 'TECH10', 'Creator Tech Upgrade', '10% off accessories & ANC audio.', 10, 1500, '2026-12-31');

  // Campaigns
  db.prepare(
    `INSERT INTO campaigns (business_id, title, product_name, target_audience, objective, discount_percent, duration, language, strategy, headline, caption, whatsapp_text, hashtags, poster_config_json, impressions, clicks, conversions)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    b2,
    'Lunch Rush Combo Push',
    'Signature Tandoori Platter Combo',
    'Working Professionals & Students',
    'Increase Weekday Lunch Orders',
    20,
    '14 Days',
    'en',
    'Target nearby office complexes on MG Road between 11:30 AM and 1:30 PM with fast-prep lunch combos.',
    'Flat 20% OFF on Signature Tandoori Platter Combo!',
    'Beat the workday slump with SpiceCraft Kitchen & Café — freshly grilled platters at 20% OFF via VEYORAK AI.',
    'Hello! SpiceCraft Kitchen & Café brings you 20% OFF on our Signature Tandoori Platter Combo. Order now on VEYORAK AI!',
    JSON.stringify(['#VeyorakAI', '#SpiceCraft', '#BengaluruFoodies', '#OfficeLunch']),
    JSON.stringify({ businessName: 'SpiceCraft Kitchen & Café', category: 'restaurant', productName: 'Signature Tandoori Platter Combo', originalPrice: 499, discountedPrice: 399, discountPercent: 20, headline: 'Flat 20% OFF on Signature Tandoori Platter!', cta: 'Book or Order on VEYORAK AI', duration: '14 Days', palette: { bg: '#431407', accent: '#EA580C', text: '#FFFBEB' }, badge: '20% OFF' }),
    4250,
    612,
    94
  );

  db.prepare(
    `INSERT INTO campaigns (business_id, title, product_name, target_audience, objective, discount_percent, duration, language, strategy, headline, caption, whatsapp_text, hashtags, poster_config_json, impressions, clicks, conversions)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    b6,
    'Creator Audio & Ultrabook Fest',
    'SonicPulse ANC Wireless Headphones',
    'Students & Working Professionals',
    'Drive Mall Footfall & Checkout',
    20,
    '10 Days',
    'hi',
    'Showcase live ANC demo counter at ABC Shopping Mall Ground Floor GF-09 with instant PhonePe checkout.',
    'SonicPulse ANC पर 20% की शानदार छूट!',
    'NexPulse Electronics Hub लाए हैं स्टूडियो क्वालिटी साउंड अब 20% कम कीमत पर।',
    'नमस्ते! NexPulse Electronics Hub पर SonicPulse ANC Headphones पर 20% की छूट पाएं!',
    JSON.stringify(['#VeyorakAI', '#NexPulse', '#TechDeals', '#StudentOffer']),
    JSON.stringify({ businessName: 'NexPulse Electronics Hub', category: 'electronics', productName: 'SonicPulse ANC Wireless Headphones', originalPrice: 4999, discountedPrice: 3999, discountPercent: 20, headline: 'SonicPulse ANC पर 20% की शानदार छूट!', cta: 'आज ही पधारें या VEYORAK AI से बुक करें', duration: '10 Days', palette: { bg: '#090D16', accent: '#38BDF8', text: '#E2E8F0' }, badge: '20% OFF' }),
    3810,
    530,
    67
  );

  // Appointments
  const insertAppt = db.prepare(
    `INSERT INTO appointments (business_id, customer_id, customer_name, customer_phone, service_name, appointment_date, time_slot, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertAppt.run(b1, customerId, 'Priya Nair', '+91 98450 33445', 'Executive Fade & Beard Sculpt (Gift Booking)', '2026-12-08', '05:30 PM', 'Confirmed via VEYORAK Customer Portal', 'confirmed');
  insertAppt.run(b4, customerId, 'Rahul Sharma', '+91 99001 44556', 'Express 40-Point Periodic Car Service', '2026-12-09', '10:00 AM', 'Hyundai Creta 2023 • 20,000km check', 'pending');

  // Seed a sample verified order + PhonePe Demo payment
  const ordRes = db.prepare(
    `INSERT INTO orders (order_number, customer_id, customer_name, business_id, items_json, subtotal, discount_amount, tax_amount, total_amount, promo_code, delivery_info, payment_method, payment_status, order_status, transaction_ref)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'VYK-2026-1001',
    customerId,
    'Priya Nair',
    b2,
    JSON.stringify([{ productId: 4, name: 'Signature Tandoori Platter Combo', price: 499, qty: 2 }]),
    998,
    99.8,
    44.91,
    943.11,
    'WELCOME10',
    'Pickup at ABC Shopping Mall, Shop 2F-12',
    'PHONEPE_DEMO',
    'PAID',
    'CONFIRMED',
    'DEMO-PPE-982341'
  );

  db.prepare(
    `INSERT INTO payments (order_id, customer_id, business_id, gateway, merchant_transaction_id, provider_reference, amount, status, mode_label, checksum_preview, verified_on_server, raw_callback_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    Number(ordRes.lastInsertRowid),
    customerId,
    b2,
    'PHONEPE_DEMO',
    'MT-VYK-2026-1001',
    'DEMO-PPE-982341',
    943.11,
    'SUCCESS',
    'DEMO MODE (Simulated PhonePe Gateway)',
    'sha256(base64 + "/pg/v1/pay" + saltKey)###1',
    1,
    JSON.stringify({ code: 'PAYMENT_SUCCESS', demo: true, note: 'Simulated server verification for zero-budget prototype' })
  );

  // Reviews
  const insertReview = db.prepare(
    `INSERT INTO reviews (business_id, customer_id, customer_name, rating, comment, owner_reply, status) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertReview.run(b1, customerId, 'Karan Verma', 5, 'Super clean fade and easy slot booking right inside ABC Shopping Mall!', 'Thank you Karan! Looking forward to your next visit.', 'published');
  insertReview.run(b2, customerId, 'Priya Nair', 5, 'The Tandoori Platter Combo was fresh and RouteX guided us straight to 2F-12.', 'Glad you loved the food and easy mall navigation!', 'published');
  insertReview.run(b6, customerId, 'Siddharth R.', 4, 'Great laptop selection and transparent warranty details.', '', 'published');
  insertReview.run(b5, customerId, 'Ananya Iyer', 5, 'Organic produce box is super fresh every morning.', '', 'published');

  // Favourites
  db.prepare(`INSERT INTO favourites (customer_id, business_id) VALUES (?, ?)`).run(customerId, b2);
  db.prepare(`INSERT INTO favourites (customer_id, business_id) VALUES (?, ?)`).run(customerId, b6);

  // Staff & Tasks & Enquiries
  const staffMemberRes = db.prepare(
    `INSERT INTO staff_members (user_id, business_id, name, role_title, permissions_json, shift_schedule) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    staffUserId,
    b1,
    'Vikram Gowda',
    'Lead Grooming Specialist & Store Coordinator',
    JSON.stringify(['manage_appointments', 'view_orders', 'reply_enquiries', 'update_tasks']),
    'Tue–Sun • 10:00 AM – 07:00 PM'
  );
  const staffMemberId = Number(staffMemberRes.lastInsertRowid);

  db.prepare(
    `INSERT INTO staff_members (user_id, business_id, name, role_title, permissions_json, shift_schedule) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(null, b2, 'Sneha Menon', 'Floor Hospitality Manager', JSON.stringify(['manage_orders', 'manage_tables', 'reply_enquiries']), 'Mon–Sat • 11:00 AM – 08:00 PM');

  const insertTask = db.prepare(
    `INSERT INTO staff_tasks (business_id, assigned_staff_id, title, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?)`
  );
  insertTask.run(b1, staffMemberId, 'Prepare Weekend Grooming Station & Sanitize Kits', 'high', 'in_progress', '2026-12-07');
  insertTask.run(b1, staffMemberId, 'Confirm 5:30 PM Executive Fade Appointment', 'medium', 'todo', '2026-12-08');
  insertTask.run(b2, null, 'Update Evening Combo Availability in POS', 'medium', 'done', '2026-12-07');

  db.prepare(
    `INSERT INTO enquiries (business_id, customer_id, customer_name, message, reply, status) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(b1, customerId, 'Deepak S.', 'Do you offer bridal/groom party group packages for 5 people this Saturday?', '', 'open');
  db.prepare(
    `INSERT INTO enquiries (business_id, customer_id, customer_name, message, reply, status) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(b6, customerId, 'Megha K.', 'Is student ID discount valid alongside TECH10 promo code?', 'Yes! Show your college ID at GF-09 for bonus sleeve.', 'resolved');

  logActivity({
    actorUserId: adminId,
    actorName: 'Krishna (Founder & Admin)',
    role: 'platform_admin',
    action: 'ECOSYSTEM_SEEDED',
    targetType: 'platform',
    targetId: 'veyorak-v1',
    details: 'Initialized VEYORAK AI demo ecosystem with 2 malls, 6 industry businesses, RouteX graph, and PhonePe Demo Mode.',
  });
}
