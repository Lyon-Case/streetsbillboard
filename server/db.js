/* ============================================================================
 * Streets Billboard — SQLite database layer (node:sqlite, no dependencies)
 * ----------------------------------------------------------------------------
 * Stores the full CMS content in one SQLite file:
 *   DATA_DIR/streetsbillboard.db   (default DATA_DIR = server/data)
 *   DATA_DIR/uploads/              (uploaded images)
 *
 * Tables: admins, sessions, categories, listings, marketplace_categories,
 *         marketplace_items, pricing_plans, site_settings
 * ========================================================================== */
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(__dirname, '..');
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'streetsbillboard.db');
export const SEED_PATH = path.join(REPO_ROOT, 'assets', 'cms-seed.json');

export const DEFAULT_ADMIN_EMAIL = 'streetsbillboardbw@gmail.com';
export const DEFAULT_ADMIN_PASSWORD = 'StreetsBillboard2026!';
const SESSION_DAYS = 30;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/* ------------------------------------------------------------------ schema */
db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES admins (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  card_desc TEXT NOT NULL DEFAULT '',
  count_label TEXT NOT NULL DEFAULT '',
  icon_svg TEXT NOT NULL DEFAULT '',
  hero_title TEXT NOT NULL DEFAULT '',
  hero_sub TEXT NOT NULL DEFAULT '',
  hero_image TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_slug TEXT REFERENCES categories (slug) ON UPDATE CASCADE ON DELETE SET NULL,
  short_desc TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  image_alt TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  rating REAL NOT NULL DEFAULT 4.5,
  reviews INTEGER NOT NULL DEFAULT 0,
  tags TEXT NOT NULL DEFAULT '[]',
  address TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  ward TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  top_rated INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS listings_category_slug_idx ON listings (category_slug);
CREATE INDEX IF NOT EXISTS listings_published_idx ON listings (published);

CREATE TABLE IF NOT EXISTS marketplace_categories (
  name TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS marketplace_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT REFERENCES marketplace_categories (name) ON UPDATE CASCADE ON DELETE SET NULL,
  price REAL NOT NULL DEFAULT 0,
  condition TEXT NOT NULL DEFAULT 'Used' CHECK (condition IN ('New', 'Used')),
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  ward TEXT NOT NULL DEFAULT '',
  seller TEXT NOT NULL DEFAULT '',
  posted_at TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  negotiable INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL DEFAULT '',
  image_alt TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS marketplace_items_category_idx ON marketplace_items (category);
CREATE INDEX IF NOT EXISTS marketplace_items_published_idx ON marketplace_items (published);

CREATE TABLE IF NOT EXISTS pricing_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  monthly_price REAL NOT NULL DEFAULT 0,
  annual_price REAL NOT NULL DEFAULT 0,
  features TEXT NOT NULL DEFAULT '[]',
  popular INTEGER NOT NULL DEFAULT 0,
  cta_label TEXT NOT NULL DEFAULT 'Get Started',
  cta_whatsapp_text TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL DEFAULT '',
  group_name TEXT NOT NULL DEFAULT 'General',
  field_type TEXT NOT NULL DEFAULT 'text',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
`);

/* ------------------------------------------------------- table definitions */
// `nullable` columns accept null (empty string is stored as null for FK columns).
export const TABLES = {
  categories: {
    pk: 'slug',
    order: 'sort_order',
    publicFilter: 'published = 1',
    columns: ['slug', 'name', 'card_desc', 'count_label', 'icon_svg', 'hero_title', 'hero_sub', 'hero_image', 'sort_order', 'published', 'created_at', 'updated_at'],
    writable: ['slug', 'name', 'card_desc', 'count_label', 'icon_svg', 'hero_title', 'hero_sub', 'hero_image', 'sort_order', 'published'],
    booleans: ['published'],
    json: [],
    numbers: ['sort_order'],
    nullable: [],
    defaults: { card_desc: '', count_label: '', icon_svg: '', hero_title: '', hero_sub: '', hero_image: '', sort_order: 0, published: true }
  },
  listings: {
    pk: 'id',
    order: 'sort_order',
    publicFilter: 'published = 1',
    columns: ['id', 'slug', 'name', 'category_slug', 'short_desc', 'image_url', 'image_alt', 'badge', 'rating', 'reviews', 'tags', 'address', 'country', 'city', 'ward', 'phone', 'whatsapp', 'website', 'featured', 'top_rated', 'published', 'sort_order', 'created_at', 'updated_at'],
    writable: ['id', 'slug', 'name', 'category_slug', 'short_desc', 'image_url', 'image_alt', 'badge', 'rating', 'reviews', 'tags', 'address', 'country', 'city', 'ward', 'phone', 'whatsapp', 'website', 'featured', 'top_rated', 'published', 'sort_order'],
    booleans: ['featured', 'top_rated', 'published'],
    json: ['tags'],
    numbers: ['rating', 'reviews', 'sort_order'],
    nullable: ['category_slug'],
    defaults: {
      category_slug: null, short_desc: '', image_url: '', image_alt: '', badge: '', rating: 4.5, reviews: 0, tags: [],
      address: '', country: '', city: '', ward: '', phone: '', whatsapp: '', website: '',
      featured: false, top_rated: false, published: true, sort_order: 0
    }
  },
  marketplace_categories: {
    pk: 'name',
    order: 'sort_order',
    publicFilter: null,
    columns: ['name', 'sort_order', 'created_at', 'updated_at'],
    writable: ['name', 'sort_order'],
    booleans: [],
    json: [],
    numbers: ['sort_order'],
    nullable: [],
    defaults: { sort_order: 0 }
  },
  marketplace_items: {
    pk: 'id',
    order: 'sort_order',
    publicFilter: 'published = 1',
    columns: ['id', 'title', 'category', 'price', 'condition', 'country', 'city', 'ward', 'seller', 'posted_at', 'badge', 'negotiable', 'image_url', 'image_alt', 'description', 'published', 'sort_order', 'created_at', 'updated_at'],
    writable: ['id', 'title', 'category', 'price', 'condition', 'country', 'city', 'ward', 'seller', 'posted_at', 'badge', 'negotiable', 'image_url', 'image_alt', 'description', 'published', 'sort_order'],
    booleans: ['negotiable', 'published'],
    json: [],
    numbers: ['price', 'sort_order'],
    nullable: ['category'],
    defaults: {
      category: null, price: 0, condition: 'Used', country: '', city: '', ward: '', seller: '', badge: '',
      negotiable: false, image_url: '', image_alt: '', description: '', published: true, sort_order: 0
    }
  },
  pricing_plans: {
    pk: 'id',
    order: 'sort_order',
    publicFilter: 'active = 1',
    columns: ['id', 'name', 'description', 'monthly_price', 'annual_price', 'features', 'popular', 'cta_label', 'cta_whatsapp_text', 'active', 'sort_order', 'created_at', 'updated_at'],
    writable: ['id', 'name', 'description', 'monthly_price', 'annual_price', 'features', 'popular', 'cta_label', 'cta_whatsapp_text', 'active', 'sort_order'],
    booleans: ['popular', 'active'],
    json: ['features'],
    numbers: ['monthly_price', 'annual_price', 'sort_order'],
    nullable: [],
    defaults: {
      description: '', monthly_price: 0, annual_price: 0, features: [], popular: false,
      cta_label: 'Get Started', cta_whatsapp_text: '', active: true, sort_order: 0
    }
  },
  site_settings: {
    pk: 'key',
    order: 'sort_order',
    publicFilter: null,
    columns: ['key', 'value', 'label', 'group_name', 'field_type', 'sort_order', 'updated_at'],
    writable: ['key', 'value', 'label', 'group_name', 'field_type', 'sort_order'],
    booleans: [],
    json: [],
    numbers: ['sort_order'],
    nullable: [],
    defaults: { value: '', label: '', group_name: 'General', field_type: 'text', sort_order: 0 }
  }
};

export function assertTable(table) {
  if (!TABLES[table]) {
    const err = new Error('Unknown table: ' + table);
    err.status = 404;
    throw err;
  }
  return TABLES[table];
}

/* ----------------------------------------------------- row (de)serializing */
function parseJsonArray(text) {
  if (Array.isArray(text)) return text;
  if (text == null || text === '') return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function rowToApi(table, row) {
  const meta = TABLES[table];
  const out = {};
  for (const col of meta.columns) {
    const val = row[col];
    if (meta.json.includes(col)) out[col] = parseJsonArray(val);
    else if (meta.booleans.includes(col)) out[col] = val === null || val === undefined ? false : Boolean(Number(val));
    else if (meta.numbers.includes(col)) out[col] = val === null || val === undefined ? 0 : Number(val);
    else out[col] = val === null || val === undefined ? '' : String(val);
  }
  return out;
}

function toBoolInt(value) {
  return (value === true || value === 1 || value === '1' || value === 'true' || value === 'on') ? 1 : 0;
}

function coerceValue(table, col, value) {
  const meta = TABLES[table];
  if (meta.nullable.includes(col)) {
    if (value === null || value === undefined || value === '') return null;
    return String(value);
  }
  if (meta.booleans.includes(col)) return toBoolInt(value);
  if (meta.json.includes(col)) {
    if (Array.isArray(value)) return JSON.stringify(value.map((v) => String(v)));
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return JSON.stringify(parsed.map((v) => String(v)));
      } catch (e) { /* fall through: treat as single value */ }
      return JSON.stringify(value.trim() ? [value] : []);
    }
    return '[]';
  }
  if (meta.numbers.includes(col)) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return value === null || value === undefined ? '' : String(value);
}

/* ---------------------------------------------------------- error mapping */
function mapSqliteError(err, status) {
  const msg = String((err && err.message) || err || '');
  const out = new Error(msg || 'Database error.');
  if (/UNIQUE constraint failed/i.test(msg)) {
    out.status = 409;
    if (/listings\.slug/i.test(msg)) out.message = 'A listing with that slug already exists.';
    else if (/categories\.slug/i.test(msg)) out.message = 'A category with that slug already exists.';
    else if (/marketplace_categories\.name/i.test(msg)) out.message = 'A category with that name already exists.';
    else if (/\.slug/i.test(msg)) out.message = 'A record with that slug already exists.';
    else if (/\.id/i.test(msg)) out.message = 'A record with that ID already exists.';
    else if (/\.key/i.test(msg)) out.message = 'A setting with that key already exists.';
    else out.message = 'A record with that ID or slug already exists.';
    return out;
  }
  if (/FOREIGN KEY constraint failed/i.test(msg)) {
    out.status = 400;
    out.message = 'Related record is missing (check the category / slug).';
    return out;
  }
  if (/CHECK constraint failed/i.test(msg)) {
    out.status = 400;
    out.message = 'A value is out of the allowed range (check rating 0–5, price ≥ 0, condition New/Used).';
    return out;
  }
  if (/NOT NULL constraint failed/i.test(msg)) {
    out.status = 400;
    const col = (msg.match(/NOT NULL constraint failed: [\w]+\.(\w+)/) || [])[1];
    out.message = 'Missing required field' + (col ? ': ' + col : '.');
    return out;
  }
  if (status) out.status = status;
  return out;
}

function httpError(message, status) {
  const err = new Error(message);
  err.status = status || 400;
  return err;
}

/* ------------------------------------------------------------------- order */
function orderClause(table) {
  const meta = TABLES[table];
  let order = `${meta.order} ASC`;
  if (table === 'marketplace_items') order += ', posted_at DESC';
  return order;
}

/* ---------------------------------------------------------------- content */
export function listRows(table) {
  assertTable(table);
  const rows = db.prepare(`SELECT * FROM ${table} ORDER BY ${orderClause(table)}`).all();
  return rows.map((r) => rowToApi(table, r));
}

export function getRow(table, pkValue) {
  assertTable(table);
  const meta = TABLES[table];
  const row = db.prepare(`SELECT * FROM ${table} WHERE ${meta.pk} = ?`).get(pkValue);
  return row ? rowToApi(table, row) : null;
}

function prepareRecord(table, body, isCreate) {
  const meta = TABLES[table];
  const now = new Date().toISOString();
  const record = {};
  if (isCreate) {
    for (const [k, v] of Object.entries(meta.defaults)) record[k] = coerceValue(table, k, v);
    record.created_at = now;
    record.updated_at = now;
  }
  const input = body && typeof body === 'object' ? body : {};
  for (const col of meta.writable) {
    if (isCreate && meta.defaults[col] !== undefined && (input[col] === undefined || input[col] === null)) continue;
    if (Object.prototype.hasOwnProperty.call(input, col) && input[col] !== undefined) {
      record[col] = coerceValue(table, col, input[col]);
    }
  }
  return record;
}

function applyValidation(table, record, isCreate) {
  const meta = TABLES[table];
  const pk = record[meta.pk];
  if (isCreate) {
    if (pk === undefined || pk === null || pk === '') throw httpError('Missing ' + meta.pk + '.');
    if (table === 'categories' && !String(record.name || '').trim()) throw httpError('Category name is required.');
    if (table === 'listings' && !String(record.slug || '').trim()) throw httpError('Listing slug is required.');
    if (table === 'listings' && !String(record.name || '').trim()) throw httpError('Listing name is required.');
    if (table === 'marketplace_items' && !String(record.title || '').trim()) throw httpError('Item title is required.');
    if (table === 'pricing_plans' && !String(record.name || '').trim()) throw httpError('Plan name is required.');
  }
  if (table === 'listings') {
    if (record.rating !== undefined) record.rating = Math.max(0, Math.min(5, Number(record.rating) || 0));
    if (record.reviews !== undefined) record.reviews = Math.max(0, Math.round(Number(record.reviews) || 0));
    if (record.sort_order !== undefined) record.sort_order = Math.round(Number(record.sort_order) || 0);
  }
  if (table === 'marketplace_items') {
    if (record.price !== undefined) record.price = Math.max(0, Number(record.price) || 0);
    if (record.condition !== undefined && record.condition !== 'New' && record.condition !== 'Used') {
      throw httpError('Condition must be "New" or "Used".');
    }
    if (record.sort_order !== undefined) record.sort_order = Math.round(Number(record.sort_order) || 0);
  }
  if (table === 'pricing_plans') {
    if (record.monthly_price !== undefined) record.monthly_price = Math.max(0, Number(record.monthly_price) || 0);
    if (record.annual_price !== undefined) record.annual_price = Math.max(0, Number(record.annual_price) || 0);
    if (record.sort_order !== undefined) record.sort_order = Math.round(Number(record.sort_order) || 0);
  }
  if (table === 'categories' || table === 'marketplace_categories' || table === 'site_settings') {
    if (record.sort_order !== undefined) record.sort_order = Math.round(Number(record.sort_order) || 0);
  }
}

export function createRow(table, body) {
  const meta = assertTable(table);
  const record = prepareRecord(table, body, true);

  // Friendly defaults for identifiers the admin might leave blank.
  if (table === 'listings' && !record.id) record.id = crypto.randomUUID();
  if (table === 'pricing_plans' && !record.id && record.name) {
    record.id = String(record.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  if (table === 'marketplace_items') {
    if (!record.id && record.title) record.id = crypto.randomUUID();
    if (!record.posted_at) record.posted_at = new Date().toISOString();
  }
  if (table === 'marketplace_items' && !record.condition) record.condition = 'Used';

  applyValidation(table, record, true);

  const cols = Object.keys(record);
  const placeholders = cols.map(() => '?').join(', ');
  const values = cols.map((c) => record[c]);
  try {
    db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`).run(...values);
  } catch (err) {
    throw mapSqliteError(err, 400);
  }
  return getRow(table, record[meta.pk]);
}

export function updateRow(table, id, patch) {
  const meta = assertTable(table);
  const existing = db.prepare(`SELECT * FROM ${table} WHERE ${meta.pk} = ?`).get(id);
  if (!existing) throw httpError('Record not found: ' + id, 404);

  const input = patch && typeof patch === 'object' ? patch : {};
  const changes = prepareRecord(table, input, false);

  // The primary key is immutable except for marketplace category renames.
  let newPk = id;
  if (table === 'marketplace_categories' && Object.prototype.hasOwnProperty.call(input, 'name') && input.name !== undefined) {
    const nextName = String(input.name == null ? '' : input.name).trim();
    if (!nextName) throw httpError('Category name is required.');
    changes.name = nextName;
    newPk = nextName;
  } else {
    delete changes[meta.pk];
  }
  delete changes.created_at;

  const merged = Object.assign({}, rowToApi(table, existing), changes);
  const forValidation = prepareRecord(table, merged, false);
  applyValidation(table, forValidation, false);
  // Copy clamped numbers back.
  for (const k of Object.keys(forValidation)) {
    if (meta.writable.includes(k) && meta.numbers.includes(k)) changes[k] = forValidation[k];
  }

  changes.updated_at = new Date().toISOString();
  const cols = Object.keys(changes);
  const setSql = cols.map((c) => `${c} = ?`).join(', ');
  const values = cols.map((c) => changes[c]);
  try {
    db.prepare(`UPDATE ${table} SET ${setSql} WHERE ${meta.pk} = ?`).run(...values, id);
  } catch (err) {
    throw mapSqliteError(err, 400);
  }
  return getRow(table, newPk);
}

export function removeRow(table, id) {
  const meta = assertTable(table);
  let res;
  try {
    res = db.prepare(`DELETE FROM ${table} WHERE ${meta.pk} = ?`).run(id);
  } catch (err) {
    throw mapSqliteError(err, 400);
  }
  if (!res || Number(res.changes) === 0) throw httpError('Record not found: ' + id, 404);
  return true;
}

export function renameMarketplaceCategory(oldName, newName) {
  return updateRow('marketplace_categories', oldName, { name: newName });
}

export function deleteMarketplaceCategory(name) {
  return removeRow('marketplace_categories', name);
}

export function getPublicData() {
  const out = {};
  for (const table of Object.keys(TABLES)) {
    const meta = TABLES[table];
    const where = meta.publicFilter ? ' WHERE ' + meta.publicFilter : '';
    const rows = db.prepare(`SELECT * FROM ${table}${where} ORDER BY ${orderClause(table)}`).all();
    out[table] = rows.map((r) => rowToApi(table, r));
  }
  return out;
}

/* ----------------------------------------------------------------- seeding */
function seedRecords(seed) {
  const now = new Date().toISOString();
  const records = {
    categories: (seed.categories || []).map((c) => ({
      slug: c.slug, name: c.name || c.slug, card_desc: c.card_desc || '', count_label: c.count_label || '',
      icon_svg: c.icon_svg || '', hero_title: c.hero_title || '', hero_sub: c.hero_sub || '', hero_image: c.hero_image || '',
      sort_order: Number(c.sort_order) || 0, published: c.published === false ? 0 : 1, created_at: now, updated_at: now
    })),
    listings: (seed.listings || []).map((l, i) => ({
      id: crypto.randomUUID(), slug: l.slug, name: l.name || l.slug, category_slug: l.category_slug || null,
      short_desc: l.short_desc || '', image_url: l.image_url || '', image_alt: l.image_alt || '', badge: l.badge || '',
      rating: Number(l.rating) || 0, reviews: Number(l.reviews) || 0, tags: JSON.stringify(Array.isArray(l.tags) ? l.tags : []),
      address: l.address || '', country: l.country || '', city: l.city || '', ward: l.ward || '',
      phone: l.phone || '', whatsapp: l.whatsapp || '', website: l.website || '',
      featured: l.featured ? 1 : 0, top_rated: l.top_rated ? 1 : 0, published: l.published === false ? 0 : 1,
      sort_order: Number(l.sort_order) || i + 1, created_at: now, updated_at: now
    })),
    marketplace_categories: (seed.marketplace_categories || []).map((c) => ({
      name: c.name, sort_order: Number(c.sort_order) || 0, created_at: now, updated_at: now
    })),
    marketplace_items: (seed.marketplace_items || []).map((it, i) => {
      const hours = Number(it.posted_hours);
      const postedAt = new Date(Date.now() - (Number.isFinite(hours) ? hours : 1) * 3600 * 1000).toISOString();
      return {
        id: it.id, title: it.title || it.id, category: it.category || null, price: Number(it.price) || 0,
        condition: it.condition === 'New' ? 'New' : 'Used', country: it.country || '', city: it.city || '', ward: it.ward || '',
        seller: it.seller || '', posted_at: postedAt, badge: it.badge || '', negotiable: it.negotiable ? 1 : 0,
        image_url: it.image_url || '', image_alt: it.image_alt || '', description: it.description || '',
        published: it.published === false ? 0 : 1, sort_order: Number(it.sort_order) || i + 1, created_at: now, updated_at: now
      };
    }),
    pricing_plans: (seed.pricing_plans || []).map((p) => ({
      id: p.id, name: p.name || p.id, description: p.description || '',
      monthly_price: Number(p.monthly_price) || 0, annual_price: Number(p.annual_price) || 0,
      features: JSON.stringify(Array.isArray(p.features) ? p.features : []),
      popular: p.popular ? 1 : 0, cta_label: p.cta_label || 'Get Started', cta_whatsapp_text: p.cta_whatsapp_text || '',
      active: p.active === false ? 0 : 1, sort_order: Number(p.sort_order) || 0, created_at: now, updated_at: now
    })),
    site_settings: (seed.site_settings || []).map((s) => ({
      key: s.key, value: s.value == null ? '' : String(s.value), label: s.label || '',
      group_name: s.group_name || 'General', field_type: s.field_type || 'text',
      sort_order: Number(s.sort_order) || 0, updated_at: now
    }))
  };
  return records;
}

function upsert(table, record) {
  const meta = TABLES[table];
  const cols = Object.keys(record);
  const updateCols = cols.filter((c) => c !== meta.pk);
  const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')}) ` +
    `ON CONFLICT(${meta.pk}) DO UPDATE SET ${updateCols.map((c) => `${c} = excluded.${c}`).join(', ')}`;
  db.prepare(sql).run(...cols.map((c) => record[c]));
}

export function seedContent() {
  if (!fs.existsSync(SEED_PATH)) throw new Error('Seed file not found: ' + SEED_PATH);
  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  const records = seedRecords(seed);
  db.exec('BEGIN');
  try {
    // Parent tables first so foreign keys resolve.
    for (const table of ['categories', 'marketplace_categories', 'listings', 'marketplace_items', 'pricing_plans', 'site_settings']) {
      for (const rec of records[table] || []) upsert(table, rec);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return {
    categories: records.categories.length,
    listings: records.listings.length,
    marketplace_categories: records.marketplace_categories.length,
    marketplace_items: records.marketplace_items.length,
    pricing_plans: records.pricing_plans.length,
    site_settings: records.site_settings.length
  };
}

export function seedIfEmpty() {
  const n = Number(db.prepare('SELECT COUNT(*) AS n FROM categories').get().n) +
    Number(db.prepare('SELECT COUNT(*) AS n FROM listings').get().n) +
    Number(db.prepare('SELECT COUNT(*) AS n FROM site_settings').get().n);
  if (n > 0) return null;
  return seedContent();
}

/* ------------------------------------------------------------ admins/session */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return 'scrypt$' + salt + '$' + hash;
}

export function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = parts[1];
  const expected = Buffer.from(parts[2], 'hex');
  const actual = crypto.scryptSync(String(password), salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function createAdmin(email, password) {
  email = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid e-mail address.');
  if (String(password || '').length < 6) throw new Error('Password must be at least 6 characters.');
  const hash = hashPassword(password);
  const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
  if (existing) {
    db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hash, existing.id);
    return { id: Number(existing.id), email };
  }
  const res = db.prepare('INSERT INTO admins (email, password_hash, created_at) VALUES (?, ?, ?)').run(email, hash, new Date().toISOString());
  return { id: Number(res.lastInsertRowid), email };
}

export function ensureDefaultAdmin() {
  const count = Number(db.prepare('SELECT COUNT(*) AS n FROM admins').get().n);
  const email = String(process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  if (count > 0) {
    replaceDefaultPassword(email);
    return null;
  }
  const password = String(process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD);
  createAdmin(email, password);
  return email;
}

/* An account first created without ADMIN_PASSWORD keeps the public default.
 * Once a real password is configured, swap it in and drop that account's sessions.
 * Passwords changed to anything else are left alone. */
function replaceDefaultPassword(email) {
  const password = String(process.env.ADMIN_PASSWORD || '');
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!admin || !verifyPassword(DEFAULT_ADMIN_PASSWORD, admin.password_hash)) return;
  if (!password || password === DEFAULT_ADMIN_PASSWORD) {
    console.warn('  WARNING: the admin still has the default password. Set ADMIN_PASSWORD to a private one.');
    return;
  }
  createAdmin(email, password);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(admin.id);
  console.log('  Replaced the default administrator password with ADMIN_PASSWORD.');
}

export function signIn(email, password) {
  email = String(email || '').trim().toLowerCase();
  password = String(password || '');
  if (!email || !password) throw httpError('Enter your e-mail and password.');
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!admin || !verifyPassword(password, admin.password_hash)) throw httpError('Incorrect e-mail or password.', 401);
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const expiresAt = new Date(now + SESSION_DAYS * 86400000).toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(nowIso);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(tokenHash, admin.id, expiresAt, nowIso);
  return { token, user: { id: Number(admin.id), email: admin.email } };
}

export function getUserByToken(token) {
  if (!token) return null;
  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
  const row = db.prepare('SELECT s.expires_at, a.id AS id, a.email AS email FROM sessions s JOIN admins a ON a.id = s.user_id WHERE s.token_hash = ?').get(tokenHash);
  if (!row) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { id: Number(row.id), email: row.email };
}

export function signOut(token) {
  if (!token) return;
  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}
