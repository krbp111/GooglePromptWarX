import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

import { db, initDatabase, logActivity } from './db.js';
import { hashPassword, verifyPassword, signToken, requireAuth, optionalAuth, requireRole } from './auth.js';
import { generateMarketingCampaign, generateGrowthRecommendations } from './aiEngine.js';
import { findRouteXPath, buildMallFloorGraph } from './routex.js';

dotenv.config();
initDatabase();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Helper: calculate Haversine distance in km
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function enrichBusiness(b) {
  const stats = db
    .prepare(
      `SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS review_count
       FROM reviews WHERE business_id = ? AND status = 'published'`
    )
    .get(b.id);
  const mall = b.mall_id
    ? db.prepare('SELECT id, name, location FROM malls WHERE id = ?').get(b.mall_id)
    : null;
  return {
    ...b,
    avg_rating: Number(Number(stats.avg_rating || 0).toFixed(1)),
    review_count: Number(stats.review_count || 0),
    mall_name: mall ? mall.name : null,
  };
}

// ==================== HEALTH ====================
app.get('/api/health', (_req, res) => {
  const counts = {
    businesses: db.prepare('SELECT COUNT(*) AS c FROM businesses').get().c,
    malls: db.prepare('SELECT COUNT(*) AS c FROM malls').get().c,
    products: db.prepare('SELECT COUNT(*) AS c FROM products').get().c,
    orders: db.prepare('SELECT COUNT(*) AS c FROM orders').get().c,
  };
  res.json({
    ok: true,
    brand: 'VEYORAK AI',
    tagline: 'One Ecosystem. Every Business. Global Growth.',
    founder: 'Krishna',
    paymentMode: process.env.PHONEPE_ENV === 'PRODUCTION' ? 'LIVE' : 'DEMO MODE',
    counts,
  });
});

// ==================== AUTH & USERS ====================
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role = 'customer', language = 'en', phone = '', city = 'Bengaluru' } = req.body || {};
  const allowedRoles = ['business_owner', 'customer', 'mall_admin', 'staff'];
  if (!name || !email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
  }
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role selected for registration.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const passwordHash = hashPassword(password);
  const info = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, language, phone, city) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(String(name).trim(), normalizedEmail, passwordHash, role, language, phone, city);

  const user = db
    .prepare('SELECT id, name, email, role, language, phone, city, status, created_at FROM users WHERE id = ?')
    .get(Number(info.lastInsertRowid));

  logActivity({
    actorUserId: user.id,
    actorName: user.name,
    role: user.role,
    action: 'USER_REGISTERED',
    targetType: 'user',
    targetId: user.id,
    details: `Registered new ${role} account (${normalizedEmail}).`,
  });

  const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role });
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (userRow.status !== 'active') {
    return res.status(403).json({ error: 'Account is suspended. Contact platform administrator.' });
  }

  const user = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    language: userRow.language,
    phone: userRow.phone,
    city: userRow.city,
    status: userRow.status,
  };
  const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role });
  logActivity({
    actorUserId: user.id,
    actorName: user.name,
    role: user.role,
    action: 'USER_LOGIN',
    targetType: 'user',
    targetId: user.id,
    details: `Signed in as ${user.role}.`,
  });
  res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db
    .prepare('SELECT id, name, email, role, language, phone, city, status, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user });
});

app.patch('/api/auth/preferences', requireAuth, (req, res) => {
  const { language, city, phone, name } = req.body || {};
  const curr = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!curr) return res.status(404).json({ error: 'User not found.' });
  db.prepare(`UPDATE users SET language = ?, city = ?, phone = ?, name = ? WHERE id = ?`).run(
    language || curr.language,
    city || curr.city,
    phone !== undefined ? phone : curr.phone,
    name || curr.name,
    req.user.id
  );
  const updated = db
    .prepare('SELECT id, name, email, role, language, phone, city, status FROM users WHERE id = ?')
    .get(req.user.id);
  res.json({ user: updated });
});

// ==================== BUSINESSES & DISCOVERY ====================
app.get('/api/businesses', (req, res) => {
  const { category, search, mallId, lat, lng, ownerId } = req.query;
  let sql = 'SELECT * FROM businesses WHERE 1=1';
  const params = [];
  if (category && category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (mallId) {
    sql += ' AND mall_id = ?';
    params.push(Number(mallId));
  }
  if (ownerId) {
    sql += ' AND owner_id = ?';
    params.push(Number(ownerId));
  }
  if (search) {
    sql += ' AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(address) LIKE ?)';
    const q = `%${String(search).toLowerCase()}%`;
    params.push(q, q, q);
  }
  sql += ' ORDER BY verified DESC, views_count DESC, id DESC';
  const rows = db.prepare(sql).all(...params).map(enrichBusiness);

  const userLat = lat ? Number(lat) : null;
  const userLng = lng ? Number(lng) : null;
  const withDist = rows.map((b) => ({
    ...b,
    distance_km: userLat !== null && userLng !== null ? haversineKm(userLat, userLng, b.lat, b.lng) : null,
  }));
  res.json({ businesses: withDist });
});

app.get('/api/businesses/:id', (req, res) => {
  const id = Number(req.params.id);
  const b = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!b) return res.status(404).json({ error: 'Business not found.' });

  db.prepare('UPDATE businesses SET views_count = views_count + 1 WHERE id = ?').run(id);
  const enriched = enrichBusiness({ ...b, views_count: b.views_count + 1 });
  const products = db.prepare('SELECT * FROM products WHERE business_id = ? AND active = 1 ORDER BY id DESC').all(id);
  const offers = db.prepare('SELECT * FROM offers WHERE business_id = ? AND active = 1 ORDER BY id DESC').all(id);
  const reviews = db
    .prepare(`SELECT * FROM reviews WHERE business_id = ? AND status = 'published' ORDER BY id DESC`)
    .all(id);
  res.json({ business: enriched, products, offers, reviews });
});

app.post('/api/businesses', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin'), (req, res) => {
  const {
    name,
    category,
    description = '',
    address,
    city = 'Bengaluru',
    lat = 12.9756,
    lng = 77.6066,
    phone = '+91 80 4000 0000',
    opening_hours = '09:30 AM - 09:30 PM',
    mall_id = null,
    floor_number = 0,
    shop_number = '',
    subscription_plan = 'free',
  } = req.body || {};

  const validCats = ['barber_shop', 'restaurant', 'clothing_store', 'automobile', 'grocery', 'electronics'];
  if (!name || !validCats.includes(category) || !address) {
    return res.status(400).json({ error: 'Business name, valid category, and address are required.' });
  }

  const verified = req.user.role === 'platform_admin' || req.user.role === 'mall_admin' ? 1 : 0;
  const info = db
    .prepare(
      `INSERT INTO businesses (owner_id, mall_id, floor_number, shop_number, name, category, description, address, city, lat, lng, phone, opening_hours, verified, subscription_plan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      mall_id ? Number(mall_id) : null,
      Number(floor_number || 0),
      shop_number,
      String(name).trim(),
      category,
      description,
      address,
      city,
      Number(lat),
      Number(lng),
      phone,
      opening_hours,
      verified,
      subscription_plan
    );

  const created = enrichBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(info.lastInsertRowid)));
  logActivity({
    actorUserId: req.user.id,
    actorName: req.user.name,
    role: req.user.role,
    action: 'BUSINESS_CREATED',
    targetType: 'business',
    targetId: created.id,
    details: `Registered "${created.name}" (${created.category}).`,
  });
  res.status(201).json({ business: created });
});

app.patch('/api/businesses/:id', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const b = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!b) return res.status(404).json({ error: 'Business not found.' });
  if (req.user.role === 'business_owner' && b.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only update your own business.' });
  }

  const fields = req.body || {};
  db.prepare(
    `UPDATE businesses SET name=?, category=?, description=?, address=?, city=?, lat=?, lng=?, phone=?, opening_hours=?, mall_id=?, floor_number=?, shop_number=?, subscription_plan=? WHERE id=?`
  ).run(
    fields.name ?? b.name,
    fields.category ?? b.category,
    fields.description ?? b.description,
    fields.address ?? b.address,
    fields.city ?? b.city,
    fields.lat !== undefined ? Number(fields.lat) : b.lat,
    fields.lng !== undefined ? Number(fields.lng) : b.lng,
    fields.phone ?? b.phone,
    fields.opening_hours ?? b.opening_hours,
    fields.mall_id !== undefined ? (fields.mall_id ? Number(fields.mall_id) : null) : b.mall_id,
    fields.floor_number !== undefined ? Number(fields.floor_number) : b.floor_number,
    fields.shop_number ?? b.shop_number,
    fields.subscription_plan ?? b.subscription_plan,
    id
  );
  res.json({ business: enrichBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(id)) });
});

app.delete('/api/businesses/:id', requireAuth, requireRole('mall_admin', 'platform_admin', 'business_owner'), (req, res) => {
  const id = Number(req.params.id);
  const b = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!b) return res.status(404).json({ error: 'Business not found.' });
  if (req.user.role === 'business_owner' && b.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized to remove this business.' });
  }
  db.prepare('DELETE FROM businesses WHERE id = ?').run(id);
  logActivity({
    actorUserId: req.user.id,
    actorName: req.user.name,
    role: req.user.role,
    action: 'BUSINESS_REMOVED',
    targetType: 'business',
    targetId: id,
    details: `Removed business "${b.name}".`,
  });
  res.json({ ok: true });
});

// ==================== PRODUCTS & SERVICES ====================
app.get('/api/products', (req, res) => {
  const { search, category, businessId, type } = req.query;
  let sql = `
    SELECT p.*, b.name AS business_name, b.category AS business_category, b.city, b.mall_id, b.floor_number, b.shop_number
    FROM products p
    JOIN businesses b ON p.business_id = b.id
    WHERE p.active = 1
  `;
  const params = [];
  if (businessId) {
    sql += ' AND p.business_id = ?';
    params.push(Number(businessId));
  }
  if (category && category !== 'all') {
    sql += ' AND b.category = ?';
    params.push(category);
  }
  if (type && type !== 'all') {
    sql += ' AND p.type = ?';
    params.push(type);
  }
  if (search) {
    sql += ' AND (LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(b.name) LIKE ?)';
    const q = `%${String(search).toLowerCase()}%`;
    params.push(q, q, q);
  }
  sql += ' ORDER BY p.views_count DESC, p.id DESC';
  res.json({ products: db.prepare(sql).all(...params) });
});

app.post('/api/products', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin'), (req, res) => {
  const {
    business_id,
    name,
    type = 'product',
    description = '',
    price,
    discount_percent = 0,
    stock = 20,
    unit_or_duration = '1 unit',
    specs = {},
  } = req.body || {};

  if (!business_id || !name || price === undefined) {
    return res.status(400).json({ error: 'business_id, name, and price are required.' });
  }
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(business_id));
  if (!biz) return res.status(404).json({ error: 'Business not found.' });
  if (req.user.role === 'business_owner' && biz.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized for this business.' });
  }

  const info = db
    .prepare(
      `INSERT INTO products (business_id, name, type, description, price, discount_percent, stock, unit_or_duration, specs_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(business_id),
      String(name).trim(),
      type,
      description,
      Number(price),
      Number(discount_percent),
      Number(stock),
      unit_or_duration,
      typeof specs === 'string' ? specs : JSON.stringify(specs)
    );
  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ product: created });
});

app.patch('/api/products/:id', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin', 'staff'), (req, res) => {
  const id = Number(req.params.id);
  const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });
  const f = req.body || {};
  db.prepare(
    `UPDATE products SET name=?, description=?, price=?, discount_percent=?, stock=?, unit_or_duration=?, active=? WHERE id=?`
  ).run(
    f.name ?? prod.name,
    f.description ?? prod.description,
    f.price !== undefined ? Number(f.price) : prod.price,
    f.discount_percent !== undefined ? Number(f.discount_percent) : prod.discount_percent,
    f.stock !== undefined ? Number(f.stock) : prod.stock,
    f.unit_or_duration ?? prod.unit_or_duration,
    f.active !== undefined ? Number(f.active) : prod.active,
    id
  );
  res.json({ product: db.prepare('SELECT * FROM products WHERE id = ?').get(id) });
});

app.delete('/api/products/:id', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ==================== OFFERS ====================
app.get('/api/offers', (req, res) => {
  const { businessId } = req.query;
  let sql = `SELECT o.*, b.name AS business_name, b.category AS business_category FROM offers o JOIN businesses b ON o.business_id = b.id WHERE o.active = 1`;
  const params = [];
  if (businessId) {
    sql += ' AND o.business_id = ?';
    params.push(Number(businessId));
  }
  sql += ' ORDER BY o.id DESC';
  res.json({ offers: db.prepare(sql).all(...params) });
});

app.post('/api/offers', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin'), (req, res) => {
  const { business_id, code, title, description = '', discount_percent, min_order = 0, valid_until = '2026-12-31' } = req.body || {};
  if (!business_id || !code || !title || !discount_percent) {
    return res.status(400).json({ error: 'business_id, code, title, and discount_percent are required.' });
  }
  try {
    const info = db
      .prepare(
        `INSERT INTO offers (business_id, code, title, description, discount_percent, min_order, valid_until)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(Number(business_id), String(code).trim().toUpperCase(), title, description, Number(discount_percent), Number(min_order), valid_until);
    res.status(201).json({ offer: db.prepare('SELECT * FROM offers WHERE id = ?').get(Number(info.lastInsertRowid)) });
  } catch {
    res.status(409).json({ error: 'Promo code already exists. Use a unique code.' });
  }
});

// ==================== MALLS & ROUTEX INDOOR NAVIGATION ====================
app.get('/api/malls', (_req, res) => {
  const malls = db.prepare('SELECT * FROM malls ORDER BY id ASC').all().map((m) => {
    const shops = db.prepare('SELECT * FROM businesses WHERE mall_id = ? ORDER BY floor_number ASC, shop_number ASC').all(m.id).map(enrichBusiness);
    const promos = db.prepare('SELECT * FROM mall_promotions WHERE mall_id = ? AND active = 1 ORDER BY id DESC').all(m.id);
    return {
      ...m,
      floors: JSON.parse(m.floors_json || '[]'),
      shops,
      promotions: promos,
    };
  });
  res.json({ malls });
});

app.post('/api/malls', requireAuth, requireRole('mall_admin', 'platform_admin'), (req, res) => {
  const { name, location, city = 'Bengaluru', address, building_info = '', floors = [], lat = 12.975, lng = 77.61 } = req.body || {};
  if (!name || !location || !address) {
    return res.status(400).json({ error: 'Mall name, location, and address are required.' });
  }
  const defaultFloors = floors.length
    ? floors
    : [
        { floor: 0, label: 'Ground Floor', categories: ['Grocery', 'Supermarket', 'Electronics'] },
        { floor: 1, label: 'First Floor', categories: ['Clothing', 'Fashion'] },
        { floor: 2, label: 'Second Floor', categories: ['Restaurants', 'Food Court'] },
        { floor: 3, label: 'Third Floor', categories: ['Entertainment', 'Services'] },
      ];
  const info = db
    .prepare(
      `INSERT INTO malls (admin_user_id, name, location, city, address, building_info, floors_json, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(req.user.id, name, location, city, address, building_info, JSON.stringify(defaultFloors), Number(lat), Number(lng));
  const created = db.prepare('SELECT * FROM malls WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ mall: { ...created, floors: defaultFloors, shops: [], promotions: [] } });
});

app.post('/api/malls/:id/promotions', requireAuth, requireRole('mall_admin', 'platform_admin'), (req, res) => {
  const mallId = Number(req.params.id);
  const { title, description = '', discount_text, valid_until = '2026-12-31' } = req.body || {};
  if (!title || !discount_text) {
    return res.status(400).json({ error: 'Promotion title and discount_text are required.' });
  }
  const info = db
    .prepare(`INSERT INTO mall_promotions (mall_id, title, description, discount_text, valid_until) VALUES (?, ?, ?, ?, ?)`)
    .run(mallId, title, description, discount_text, valid_until);
  res.status(201).json({ promotion: db.prepare('SELECT * FROM mall_promotions WHERE id = ?').get(Number(info.lastInsertRowid)) });
});

app.get('/api/routex/mall/:mallId/graph', (req, res) => {
  const mallId = Number(req.params.mallId);
  const mall = db.prepare('SELECT * FROM malls WHERE id = ?').get(mallId);
  if (!mall) return res.status(404).json({ error: 'Mall not found.' });
  db.prepare('UPDATE malls SET total_discovery_views = total_discovery_views + 1 WHERE id = ?').run(mallId);
  const shops = db.prepare('SELECT * FROM businesses WHERE mall_id = ?').all(mallId);
  const graph = buildMallFloorGraph(shops);
  res.json({
    mall: { ...mall, floors: JSON.parse(mall.floors_json || '[]') },
    poweredBy: 'RouteX – Future Integration',
    nodes: Object.values(graph.nodes),
    edges: graph.edges,
    shopNodes: graph.shopNodes,
  });
});

app.post('/api/routex/navigate', (req, res) => {
  const { mallId, fromNodeId = 'QR-NORTH', toNodeId, accessibleOnly = false } = req.body || {};
  if (!mallId || !toNodeId) {
    return res.status(400).json({ error: 'mallId and destination node (toNodeId) are required.' });
  }
  const shops = db.prepare('SELECT * FROM businesses WHERE mall_id = ?').all(Number(mallId));
  const route = findRouteXPath({
    shops,
    fromNodeId,
    toNodeId,
    accessibleOnly: Boolean(accessibleOnly),
  });
  if (!route) {
    return res.status(404).json({ error: 'Unable to compute indoor route between selected checkpoints.' });
  }
  res.json({ route });
});

// ==================== AI MARKETING STUDIO & CAMPAIGNS ====================
app.post('/api/ai/campaign', requireAuth, async (req, res) => {
  const result = await generateMarketingCampaign(req.body || {});
  res.json({ generated: result });
});

app.get('/api/campaigns', (req, res) => {
  const { businessId } = req.query;
  let sql = `SELECT c.*, b.name AS business_name, b.category AS business_category FROM campaigns c JOIN businesses b ON c.business_id = b.id WHERE 1=1`;
  const params = [];
  if (businessId) {
    sql += ' AND c.business_id = ?';
    params.push(Number(businessId));
  }
  sql += ' ORDER BY c.id DESC';
  res.json({ campaigns: db.prepare(sql).all(...params) });
});

app.post('/api/campaigns', requireAuth, requireRole('business_owner', 'mall_admin', 'platform_admin'), (req, res) => {
  const {
    business_id,
    title,
    product_name,
    target_audience,
    objective,
    discount_percent = 0,
    duration = '7 Days',
    language = 'en',
    strategy,
    headline,
    caption,
    whatsapp_text,
    hashtags = [],
    poster_config = {},
  } = req.body || {};

  if (!business_id || !title || !headline) {
    return res.status(400).json({ error: 'business_id, title, and headline are required.' });
  }
  const info = db
    .prepare(
      `INSERT INTO campaigns (business_id, title, product_name, target_audience, objective, discount_percent, duration, language, strategy, headline, caption, whatsapp_text, hashtags, poster_config_json, impressions, clicks, conversions)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(business_id),
      title,
      product_name || title,
      target_audience || 'Local Residents',
      objective || 'Brand Awareness',
      Number(discount_percent),
      duration,
      language,
      strategy || '',
      headline,
      caption || '',
      whatsapp_text || '',
      JSON.stringify(hashtags),
      JSON.stringify(poster_config),
      0,
      0,
      0
    );
  const created = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(Number(info.lastInsertRowid));
  logActivity({
    actorUserId: req.user.id,
    actorName: req.user.name,
    role: req.user.role,
    action: 'CAMPAIGN_SAVED',
    targetType: 'campaign',
    targetId: created.id,
    details: `Saved AI campaign "${title}" in ${language}.`,
  });
  res.status(201).json({ campaign: created });
});

// ==================== APPOINTMENTS ====================
app.get('/api/appointments', requireAuth, (req, res) => {
  const { businessId } = req.query;
  let sql = `SELECT a.*, b.name AS business_name, b.category AS business_category FROM appointments a JOIN businesses b ON a.business_id = b.id WHERE 1=1`;
  const params = [];
  if (req.user.role === 'customer') {
    sql += ' AND a.customer_id = ?';
    params.push(req.user.id);
  } else if (businessId) {
    sql += ' AND a.business_id = ?';
    params.push(Number(businessId));
  }
  sql += ' ORDER BY a.id DESC';
  res.json({ appointments: db.prepare(sql).all(...params) });
});

app.post('/api/appointments', requireAuth, (req, res) => {
  const { business_id, service_name, appointment_date, time_slot, notes = '', customer_phone = '' } = req.body || {};
  if (!business_id || !service_name || !appointment_date || !time_slot) {
    return res.status(400).json({ error: 'business_id, service_name, appointment_date, and time_slot are required.' });
  }
  const info = db
    .prepare(
      `INSERT INTO appointments (business_id, customer_id, customer_name, customer_phone, service_name, appointment_date, time_slot, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(Number(business_id), req.user.id, req.user.name, customer_phone, service_name, appointment_date, time_slot, notes);
  res.status(201).json({ appointment: db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(info.lastInsertRowid)) });
});

app.patch('/api/appointments/:id', requireAuth, requireRole('business_owner', 'staff', 'platform_admin', 'customer'), (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const valid = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid appointment status.' });
  }
  db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);
  res.json({ appointment: db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) });
});

// ==================== ORDERS & PHONEPE CHECKOUT (DEMO MODE + ARCHITECTURE) ====================
app.get('/api/orders', requireAuth, (req, res) => {
  const { businessId } = req.query;
  let sql = `SELECT o.*, b.name AS business_name FROM orders o JOIN businesses b ON o.business_id = b.id WHERE 1=1`;
  const params = [];
  if (req.user.role === 'customer') {
    sql += ' AND o.customer_id = ?';
    params.push(req.user.id);
  } else if (businessId) {
    sql += ' AND o.business_id = ?';
    params.push(Number(businessId));
  }
  sql += ' ORDER BY o.id DESC';
  const orders = db.prepare(sql).all(...params).map((o) => {
    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1').get(o.id);
    return { ...o, items: JSON.parse(o.items_json || '[]'), payment };
  });
  res.json({ orders });
});

// Step 1: Create pending order on server (never trust client-calculated totals or frontend payment success)
app.post('/api/orders/checkout', requireAuth, (req, res) => {
  const { business_id, items = [], promo_code = '', delivery_info = 'In-store Pickup', payment_method = 'PHONEPE_DEMO' } = req.body || {};
  if (!business_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Business and at least one cart item are required.' });
  }

  let subtotal = 0;
  const verifiedItems = [];
  for (const item of items) {
    const prod = db.prepare('SELECT * FROM products WHERE id = ? AND business_id = ?').get(Number(item.productId), Number(business_id));
    if (!prod) {
      return res.status(400).json({ error: `Invalid product ID ${item.productId} for this business.` });
    }
    const qty = Math.max(1, Number(item.qty || 1));
    const effectivePrice = Number(prod.price) * (1 - Number(prod.discount_percent || 0) / 100);
    subtotal += effectivePrice * qty;
    verifiedItems.push({ productId: prod.id, name: prod.name, unitPrice: Number(effectivePrice.toFixed(2)), qty });
  }

  let discountAmount = 0;
  let appliedCode = '';
  if (promo_code) {
    const offer = db
      .prepare('SELECT * FROM offers WHERE UPPER(code) = UPPER(?) AND business_id = ? AND active = 1')
      .get(String(promo_code).trim(), Number(business_id));
    if (offer && subtotal >= Number(offer.min_order || 0)) {
      discountAmount = Number(((subtotal * Number(offer.discount_percent)) / 100).toFixed(2));
      appliedCode = offer.code;
    }
  }

  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number((taxable * 0.05).toFixed(2));
  const totalAmount = Number((taxable + taxAmount).toFixed(2));
  const orderNumber = `VYK-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
  const merchantTxnId = `MT-${orderNumber}`;

  const ordInfo = db
    .prepare(
      `INSERT INTO orders (order_number, customer_id, customer_name, business_id, items_json, subtotal, discount_amount, tax_amount, total_amount, promo_code, delivery_info, payment_method, payment_status, order_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'PLACED')`
    )
    .run(
      orderNumber,
      req.user.id,
      req.user.name,
      Number(business_id),
      JSON.stringify(verifiedItems),
      Number(subtotal.toFixed(2)),
      discountAmount,
      taxAmount,
      totalAmount,
      appliedCode,
      delivery_info,
      payment_method
    );
  const orderId = Number(ordInfo.lastInsertRowid);

  // Build PhonePe-compliant server-side payload hash preview (using test placeholder salt if live creds aren't configured)
  const payloadObj = {
    merchantId: process.env.PHONEPE_MERCHANT_ID || 'DEMO_MERCHANT_VEYORAK',
    merchantTransactionId: merchantTxnId,
    merchantUserId: `USR_${req.user.id}`,
    amount: Math.round(totalAmount * 100), // paise
    callbackUrl: process.env.PHONEPE_CALLBACK_URL || 'http://localhost:4000/api/payments/phonepe/callback',
    paymentInstrument: { type: 'PAY_PAGE' },
  };
  const base64Payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64');
  const saltIndex = process.env.PHONEPE_SALT_INDEX || '1';
  const checksumPreview =
    crypto
      .createHash('sha256')
      .update(`${base64Payload}/pg/v1/pay${process.env.PHONEPE_SALT_KEY || 'DEMO_ONLY_SALT_NOT_LIVE'}`)
      .digest('hex') +
    '###' +
    saltIndex;

  db.prepare(
    `INSERT INTO payments (order_id, customer_id, business_id, gateway, merchant_transaction_id, provider_reference, amount, status, mode_label, checksum_preview, verified_on_server)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'INITIATED', ?, ?, 0)`
  ).run(
    orderId,
    req.user.id,
    Number(business_id),
    process.env.PHONEPE_MERCHANT_ID ? 'PHONEPE_SANDBOX' : 'PHONEPE_DEMO',
    merchantTxnId,
    `PENDING-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    totalAmount,
    process.env.PHONEPE_MERCHANT_ID ? 'SANDBOX MODE' : 'DEMO MODE (Simulated PhonePe Gateway)',
    checksumPreview
  );

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(orderId);
  res.status(201).json({
    order: { ...order, items: verifiedItems },
    payment,
    modeNotice: 'DEMO MODE: No real money is charged. Live PhonePe requires official merchant onboarding and server-side salt key.',
  });
});

// Step 2: Server-side simulated payment verification callback (or failure simulation)
app.post('/api/payments/phonepe/verify-demo', requireAuth, (req, res) => {
  const { order_id, outcome = 'SUCCESS' } = req.body || {};
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(order_id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role === 'customer' && order.customer_id !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized order verification.' });
  }

  const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order.id);
  const providerRef = `DEMO-PPE-${crypto.randomInt(100000, 999999)}`;

  if (outcome === 'FAILED') {
    db.prepare(`UPDATE payments SET status='FAILED', provider_reference=?, verified_on_server=1, raw_callback_json=? WHERE id=?`).run(
      providerRef,
      JSON.stringify({ code: 'PAYMENT_ERROR', demo: true, verifiedAt: new Date().toISOString() }),
      payment.id
    );
    db.prepare(`UPDATE orders SET payment_status='FAILED', transaction_ref=? WHERE id=?`).run(providerRef, order.id);
    return res.json({
      verified: false,
      status: 'FAILED',
      order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id),
      payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id),
    });
  }

  // Verified Paid on Server
  db.prepare(`UPDATE payments SET status='SUCCESS', provider_reference=?, verified_on_server=1, raw_callback_json=? WHERE id=?`).run(
    providerRef,
    JSON.stringify({ code: 'PAYMENT_SUCCESS', demo: true, verifiedAt: new Date().toISOString() }),
    payment.id
  );
  db.prepare(`UPDATE orders SET payment_status='PAID', order_status='CONFIRMED', transaction_ref=? WHERE id=?`).run(providerRef, order.id);

  // Decrement product stock cleanly
  const items = JSON.parse(order.items_json || '[]');
  for (const it of items) {
    db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ? AND type = ?').run(it.qty, it.productId, 'product');
  }

  logActivity({
    actorUserId: req.user.id,
    actorName: req.user.name,
    role: req.user.role,
    action: 'PAYMENT_VERIFIED_DEMO',
    targetType: 'order',
    targetId: order.order_number,
    details: `Server verified DEMO PhonePe payment ${providerRef} for ₹${order.total_amount}.`,
  });

  res.json({
    verified: true,
    status: 'PAID',
    order: { ...db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id), items },
    payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id),
  });
});

app.post('/api/orders/:id/refund', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  if (req.user.role === 'customer') {
    if (order.customer_id !== req.user.id) return res.status(403).json({ error: 'Unauthorized.' });
    db.prepare(`UPDATE orders SET payment_status='REFUND_REQUESTED' WHERE id=?`).run(id);
  } else if (['business_owner', 'platform_admin'].includes(req.user.role)) {
    db.prepare(`UPDATE orders SET payment_status='REFUNDED', order_status='CANCELLED' WHERE id=?`).run(id);
    db.prepare(`UPDATE payments SET status='REFUNDED' WHERE order_id=?`).run(id);
  }
  res.json({ order: db.prepare('SELECT * FROM orders WHERE id = ?').get(id) });
});

app.patch('/api/orders/:id/status', requireAuth, requireRole('business_owner', 'staff', 'platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { order_status } = req.body || {};
  const valid = ['PLACED', 'CONFIRMED', 'PREPARING', 'COMPLETED', 'CANCELLED'];
  if (!valid.includes(order_status)) return res.status(400).json({ error: 'Invalid order status.' });
  db.prepare('UPDATE orders SET order_status = ? WHERE id = ?').run(order_status, id);
  res.json({ order: db.prepare('SELECT * FROM orders WHERE id = ?').get(id) });
});

// ==================== REVIEWS & FAVOURITES ====================
app.post('/api/reviews', requireAuth, (req, res) => {
  const { business_id, rating, comment } = req.body || {};
  const r = Number(rating);
  if (!business_id || !r || r < 1 || r > 5 || !comment) {
    return res.status(400).json({ error: 'business_id, rating (1-5), and comment are required.' });
  }
  const info = db
    .prepare(`INSERT INTO reviews (business_id, customer_id, customer_name, rating, comment) VALUES (?, ?, ?, ?, ?)`)
    .run(Number(business_id), req.user.id, req.user.name, r, String(comment).trim());
  res.status(201).json({ review: db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(info.lastInsertRowid)) });
});

app.patch('/api/reviews/:id', requireAuth, requireRole('business_owner', 'platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { owner_reply, status } = req.body || {};
  const rev = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!rev) return res.status(404).json({ error: 'Review not found.' });
  db.prepare('UPDATE reviews SET owner_reply = ?, status = ? WHERE id = ?').run(
    owner_reply !== undefined ? owner_reply : rev.owner_reply,
    status || rev.status,
    id
  );
  res.json({ review: db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) });
});

app.get('/api/favourites', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT b.* FROM favourites f JOIN businesses b ON f.business_id = b.id WHERE f.customer_id = ? ORDER BY f.id DESC`
    )
    .all(req.user.id)
    .map(enrichBusiness);
  res.json({ favourites: rows });
});

app.post('/api/favourites/:businessId', requireAuth, (req, res) => {
  const businessId = Number(req.params.businessId);
  const existing = db
    .prepare('SELECT id FROM favourites WHERE customer_id = ? AND business_id = ?')
    .get(req.user.id, businessId);
  if (existing) {
    db.prepare('DELETE FROM favourites WHERE id = ?').run(existing.id);
    return res.json({ favourited: false });
  }
  db.prepare('INSERT INTO favourites (customer_id, business_id) VALUES (?, ?)').run(req.user.id, businessId);
  res.json({ favourited: true });
});

// ==================== STAFF & ENQUIRIES ====================
app.get('/api/staff/workspace', requireAuth, requireRole('staff', 'business_owner', 'platform_admin'), (req, res) => {
  const { businessId } = req.query;
  const bizFilter = businessId ? ' WHERE business_id = ?' : '';
  const args = businessId ? [Number(businessId)] : [];

  const staff = db.prepare(`SELECT s.*, b.name AS business_name FROM staff_members s JOIN businesses b ON s.business_id = b.id${bizFilter ? ' WHERE s.business_id = ?' : ''}`).all(...args);
  const tasks = db.prepare(`SELECT t.*, b.name AS business_name FROM staff_tasks t JOIN businesses b ON t.business_id = b.id${bizFilter ? ' WHERE t.business_id = ?' : ''} ORDER BY t.id DESC`).all(...args);
  const enquiries = db.prepare(`SELECT e.*, b.name AS business_name FROM enquiries e JOIN businesses b ON e.business_id = b.id${bizFilter ? ' WHERE e.business_id = ?' : ''} ORDER BY e.id DESC`).all(...args);
  const appointments = db.prepare(`SELECT a.*, b.name AS business_name FROM appointments a JOIN businesses b ON a.business_id = b.id${bizFilter ? ' WHERE a.business_id = ?' : ''} ORDER BY a.id DESC`).all(...args);
  const orders = db.prepare(`SELECT o.*, b.name AS business_name FROM orders o JOIN businesses b ON o.business_id = b.id${bizFilter ? ' WHERE o.business_id = ?' : ''} ORDER BY o.id DESC`).all(...args);
  const logs = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 30').all();

  res.json({ staff, tasks, enquiries, appointments, orders, logs });
});

app.post('/api/staff/tasks', requireAuth, requireRole('staff', 'business_owner', 'platform_admin'), (req, res) => {
  const { business_id, title, priority = 'medium', due_date = '2026-12-10' } = req.body || {};
  if (!business_id || !title) return res.status(400).json({ error: 'business_id and title are required.' });
  const info = db
    .prepare(`INSERT INTO staff_tasks (business_id, title, priority, status, due_date) VALUES (?, ?, ?, 'todo', ?)`)
    .run(Number(business_id), title, priority, due_date);
  res.status(201).json({ task: db.prepare('SELECT * FROM staff_tasks WHERE id = ?').get(Number(info.lastInsertRowid)) });
});

app.patch('/api/staff/tasks/:id', requireAuth, requireRole('staff', 'business_owner', 'platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!['todo', 'in_progress', 'done'].includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  db.prepare('UPDATE staff_tasks SET status = ? WHERE id = ?').run(status, id);
  logActivity({
    actorUserId: req.user.id,
    actorName: req.user.name,
    role: req.user.role,
    action: 'TASK_UPDATED',
    targetType: 'staff_task',
    targetId: id,
    details: `Updated task #${id} status to ${status}.`,
  });
  res.json({ task: db.prepare('SELECT * FROM staff_tasks WHERE id = ?').get(id) });
});

app.post('/api/enquiries', optionalAuth, (req, res) => {
  const { business_id, customer_name, message } = req.body || {};
  if (!business_id || !message) return res.status(400).json({ error: 'business_id and message are required.' });
  const name = req.user?.name || customer_name || 'Guest Customer';
  const info = db
    .prepare(`INSERT INTO enquiries (business_id, customer_id, customer_name, message) VALUES (?, ?, ?, ?)`)
    .run(Number(business_id), req.user?.id || null, name, message);
  db.prepare('UPDATE businesses SET enquiry_count = enquiry_count + 1 WHERE id = ?').run(Number(business_id));
  res.status(201).json({ enquiry: db.prepare('SELECT * FROM enquiries WHERE id = ?').get(Number(info.lastInsertRowid)) });
});

app.patch('/api/enquiries/:id', requireAuth, requireRole('staff', 'business_owner', 'platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { reply, status = 'resolved' } = req.body || {};
  db.prepare('UPDATE enquiries SET reply = ?, status = ? WHERE id = ?').run(reply || '', status, id);
  res.json({ enquiry: db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) });
});

// ==================== BUSINESS INTELLIGENCE & ANALYTICS ====================
app.get('/api/analytics/business/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!business) return res.status(404).json({ error: 'Business not found.' });

  const products = db.prepare('SELECT * FROM products WHERE business_id = ?').all(id);
  const campaigns = db.prepare('SELECT * FROM campaigns WHERE business_id = ?').all(id);
  const orders = db.prepare('SELECT * FROM orders WHERE business_id = ?').all(id);
  const reviews = db.prepare(`SELECT * FROM reviews WHERE business_id = ? AND status = 'published'`).all(id);
  const appointments = db.prepare('SELECT * FROM appointments WHERE business_id = ?').all(id);

  const paidRevenue = orders
    .filter((o) => o.payment_status === 'PAID')
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const totalProductViews = products.reduce((sum, p) => sum + Number(p.views_count || 0), 0);
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length).toFixed(1))
      : 0;

  const recommendations = generateGrowthRecommendations({ business, products, campaigns, orders, reviews });

  res.json({
    summary: {
      totalViews: business.views_count,
      productViews: totalProductViews,
      enquiries: business.enquiry_count,
      campaignsCount: campaigns.length,
      ordersCount: orders.length,
      appointmentsCount: appointments.length,
      paidRevenue: Number(paidRevenue.toFixed(2)),
      avgRating,
      reviewsCount: reviews.length,
      estimatedRetentionPercent: orders.length > 1 ? 68 : 45,
      dataNote: 'Revenue and order counts reflect live SQLite records; baseline storefront discovery views include initial demo traffic.',
    },
    popularProducts: products.slice(0, 5),
    campaigns,
    recommendations,
    // Weekly trend series derived deterministically from store activity
    trendLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    viewsSeries: [
      Math.round(business.views_count * 0.1),
      Math.round(business.views_count * 0.12),
      Math.round(business.views_count * 0.14),
      Math.round(business.views_count * 0.13),
      Math.round(business.views_count * 0.16),
      Math.round(business.views_count * 0.19),
      Math.round(business.views_count * 0.16),
    ],
  });
});

// ==================== ADMIN PORTAL ====================
app.get('/api/admin/overview', requireAuth, requireRole('platform_admin'), (_req, res) => {
  const users = db.prepare('SELECT id, name, email, role, language, city, status, created_at FROM users ORDER BY id DESC').all();
  const businesses = db.prepare('SELECT * FROM businesses ORDER BY id DESC').all().map(enrichBusiness);
  const malls = db.prepare('SELECT * FROM malls ORDER BY id DESC').all();
  const reviews = db.prepare('SELECT r.*, b.name AS business_name FROM reviews r JOIN businesses b ON r.business_id = b.id ORDER BY r.id DESC').all();
  const payments = db.prepare('SELECT p.*, b.name AS business_name FROM payments p JOIN businesses b ON p.business_id = b.id ORDER BY p.id DESC').all();
  const campaigns = db.prepare('SELECT c.*, b.name AS business_name FROM campaigns c JOIN businesses b ON c.business_id = b.id ORDER BY c.id DESC').all();
  const logs = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 50').all();

  const totalPaidVolume = payments
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  res.json({
    metrics: {
      totalUsers: users.length,
      totalBusinesses: businesses.length,
      verifiedBusinesses: businesses.filter((b) => b.verified === 1).length,
      totalMalls: malls.length,
      totalPayments: payments.length,
      totalPaidVolume: Number(totalPaidVolume.toFixed(2)),
      totalCampaigns: campaigns.length,
    },
    users,
    businesses,
    malls,
    reviews,
    payments,
    campaigns,
    logs,
  });
});

app.patch('/api/admin/businesses/:id/verify', requireAuth, requireRole('platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { verified, subscription_plan } = req.body || {};
  const b = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!b) return res.status(404).json({ error: 'Business not found.' });
  db.prepare('UPDATE businesses SET verified = ?, subscription_plan = ? WHERE id = ?').run(
    verified !== undefined ? (verified ? 1 : 0) : b.verified,
    subscription_plan || b.subscription_plan,
    id
  );
  logActivity({
    actorUserId: req.user.id,
    actorName: req.user.name,
    role: req.user.role,
    action: 'BUSINESS_ADMIN_UPDATE',
    targetType: 'business',
    targetId: id,
    details: `Updated verification=${verified} plan=${subscription_plan || b.subscription_plan} for ${b.name}.`,
  });
  res.json({ business: enrichBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(id)) });
});

app.patch('/api/admin/users/:id/status', requireAuth, requireRole('platform_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!['active', 'suspended'].includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true });
});

// Serve frontend build in production if dist exists
const distDir = path.join(__dirname, '..', 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 4000);
if (process.env.VEYORAK_NO_LISTEN !== '1') {
  app.listen(PORT, () => {
    console.log(`VEYORAK AI backend listening on http://localhost:${PORT}`);
  });
}
