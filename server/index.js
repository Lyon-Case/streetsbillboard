/* ============================================================================
 * Streets Billboard — CMS API + static site server
 * ----------------------------------------------------------------------------
 * Zero-dependency Node.js server (Node 22.5+):
 *   • Serves the static public site and the unlisted /StreetsAdmin app.
 *   • Exposes a small JSON API under /api backed by SQLite (server/db.js).
 *   • Stores uploaded images in DATA_DIR/uploads and serves them at /uploads/…
 *
 * Run:      npm start              (default http://localhost:3000)
 * Env vars:  PORT, DATA_DIR, ADMIN_EMAIL, ADMIN_PASSWORD, PUBLIC_BASE_URL,
 *            CORS_ORIGIN
 * ========================================================================== */
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  REPO_ROOT, DATA_DIR, UPLOAD_DIR, DB_PATH,
  listRows, createRow, updateRow, removeRow, getPublicData,
  seedIfEmpty, ensureDefaultAdmin, signIn, signOut, getUserByToken,
  assertTable, TABLES
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const IS_MAIN = process.argv[1] && path.resolve(process.argv[1]) === __filename;

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/avif': '.avif'
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2'
};

// Top-level directories that contain public site files. Everything else
// (server code, package files, docs, database, .git…) is never served.
const PUBLIC_DIRS = new Set(['assets', 'categories', 'icons', 'StreetsAdmin']);
const PUBLIC_ROOT_FILES = new Set([
  'index.html', 'home.html', 'category.html', 'marketplace.html', 'how-it-works.html',
  'contact.html', 'all-categories.html', 'favicon.ico', 'manifest.webmanifest',
  'robots.txt', 'sw.js'
]);

/* ------------------------------------------------------------------ helpers */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function sendJson(res, status, data, extraHeaders) {
  const body = JSON.stringify(data == null ? null : data);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }, extraHeaders || {}));
  res.end(body);
}

function sendText(res, status, text, extraHeaders) {
  res.writeHead(status, Object.assign({
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }, extraHeaders || {}));
  res.end(text);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    req.on('data', (chunk) => {
      if (failed) return;
      size += chunk.length;
      if (size > limit) {
        failed = true;
        reject(httpError(413, 'Request body is too large (limit ' + Math.round(limit / (1024 * 1024)) + ' MB).'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => { if (!failed) resolve(Buffer.concat(chunks)); });
    req.on('error', (err) => { if (!failed) { failed = true; reject(err); } });
  });
}

async function readJson(req) {
  const buf = await readBody(req, MAX_JSON_BYTES);
  if (!buf.length) return {};
  try {
    const parsed = JSON.parse(buf.toString('utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    throw httpError(400, 'Invalid JSON body.');
  }
}

function bearerToken(req) {
  const header = String(req.headers.authorization || '');
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function requireUser(req) {
  const user = getUserByToken(bearerToken(req));
  if (!user) throw httpError(401, 'Not signed in or session expired. Please sign in again.');
  return user;
}

function requestBaseUrl(req) {
  const configured = String(process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() ||
    (req.socket && req.socket.encrypted ? 'https' : 'http');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || ('localhost:' + PORT)).split(',')[0].trim();
  return proto + '://' + host;
}

/* -------------------------------------------------------------------- CORS */
const CORS_ORIGINS = String(process.env.CORS_ORIGIN || '').split(',')
  .map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

function applyCors(req, res) {
  const origin = String(req.headers.origin || '').trim().replace(/\/+$/, '');
  if (!origin) return false;
  if (CORS_ORIGINS.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (CORS_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    return false;
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');
  res.setHeader('Access-Control-Max-Age', '86400');
  return true;
}

/* ----------------------------------------------------------- login throttling */
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 20;

function loginClientKey(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
}
function assertLoginAllowed(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return;
  if (entry.resetAt < Date.now()) { loginAttempts.delete(key); return; }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) throw httpError(429, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
}
function noteLoginFailure(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  else entry.count += 1;
  if (loginAttempts.size > 5000) {
    for (const [k, v] of loginAttempts) if (v.resetAt < now) loginAttempts.delete(k);
  }
}

/* ------------------------------------------------------------- media library */
function sanitizeBaseName(name) {
  const base = String(name || 'image').replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (base || 'image').slice(-48);
}

function mediaItem(req, fileName, stat) {
  const base = requestBaseUrl(req);
  return {
    name: 'uploads/' + fileName,
    url: base + '/uploads/' + encodeURIComponent(fileName),
    created_at: stat ? stat.mtime.toISOString() : new Date().toISOString(),
    size: stat ? stat.size : null,
    demo: false
  };
}

async function listMedia(req) {
  let entries = [];
  try { entries = await fsp.readdir(UPLOAD_DIR, { withFileTypes: true }); } catch (e) { return []; }
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue;
    try {
      const stat = await fsp.stat(path.join(UPLOAD_DIR, entry.name));
      files.push({ name: entry.name, stat });
    } catch (e) { /* skip races */ }
  }
  files.sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);
  return files.slice(0, 300).map((f) => mediaItem(req, f.name, f.stat));
}

async function saveUpload(req) {
  const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const ext = ALLOWED_IMAGE_TYPES[contentType];
  if (!ext) throw httpError(415, 'Only image files (JPG, PNG, WebP, GIF, SVG, AVIF) can be uploaded.');
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (declaredLength > MAX_UPLOAD_BYTES) {
    // Drain the request so the connection can be reused/closed cleanly.
    req.resume();
    throw httpError(413, 'Image is too large — the limit is 5 MB.');
  }
  const buf = await readBody(req, MAX_UPLOAD_BYTES);
  if (!buf.length) throw httpError(400, 'The uploaded file is empty.');
  const url = new URL(req.url, 'http://localhost');
  const original = url.searchParams.get('name') || 'image';
  const fileName = Date.now() + '-' + crypto.randomBytes(4).toString('hex') + '-' + sanitizeBaseName(original) + ext;
  await fsp.writeFile(path.join(UPLOAD_DIR, fileName), buf);
  const stat = await fsp.stat(path.join(UPLOAD_DIR, fileName));
  return mediaItem(req, fileName, stat);
}

async function deleteUpload(name) {
  const cleaned = String(name || '').replace(/\\/g, '/');
  const base = path.posix.basename(cleaned);
  if (!base || base === '.' || base === '..') throw httpError(400, 'Missing image name.');
  const filePath = path.join(UPLOAD_DIR, base);
  if (path.dirname(path.resolve(filePath)) !== path.resolve(UPLOAD_DIR)) throw httpError(400, 'Invalid image name.');
  try {
    await fsp.unlink(filePath);
  } catch (err) {
    if (err && err.code !== 'ENOENT') throw err;
  }
  return true;
}

/* -------------------------------------------------------------- API routing */
async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  const parts = url.pathname.split('/').filter(Boolean).map((p) => {
    try { return decodeURIComponent(p); } catch (e) { return p; }
  });
  // parts[0] === 'api'

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const route = parts.slice(1).join('/');

  if (route === 'health' && method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      service: 'streets-billboard-cms',
      version: '1.0.0',
      time: new Date().toISOString(),
      tables: Object.keys(TABLES)
    });
    return;
  }

  // ---- auth ----
  if (route === 'auth/login' && method === 'POST') {
    const client = loginClientKey(req);
    assertLoginAllowed(client);
    const body = await readJson(req);
    try {
      const result = signIn(body.email, body.password);
      loginAttempts.delete(client);
      sendJson(res, 200, { token: result.token, user: result.user });
    } catch (err) {
      if (err && err.status === 401) noteLoginFailure(client);
      throw err;
    }
    return;
  }
  if (route === 'auth/logout' && method === 'POST') {
    signOut(bearerToken(req));
    sendJson(res, 200, { ok: true });
    return;
  }
  if (route === 'auth/me' && method === 'GET') {
    const user = requireUser(req);
    sendJson(res, 200, { user });
    return;
  }

  // ---- public content (published rows only, no auth) ----
  if (route === 'public' && method === 'GET') {
    sendJson(res, 200, getPublicData());
    return;
  }

  // ---- admin CRUD ----
  if (parts[1] === 'db' && parts[2]) {
    const table = parts[2];
    assertTable(table);
    if (!parts[3]) {
      if (method === 'GET') {
        requireUser(req);
        sendJson(res, 200, listRows(table));
        return;
      }
      if (method === 'POST') {
        requireUser(req);
        const body = await readJson(req);
        const created = createRow(table, body);
        sendJson(res, 201, created);
        return;
      }
      throw httpError(405, 'Method not allowed.');
    }
    const id = parts.slice(3).join('/');
    if (method === 'PATCH' || method === 'PUT') {
      requireUser(req);
      const body = await readJson(req);
      sendJson(res, 200, updateRow(table, id, body));
      return;
    }
    if (method === 'DELETE') {
      requireUser(req);
      removeRow(table, id);
      sendJson(res, 200, { ok: true });
      return;
    }
    throw httpError(405, 'Method not allowed.');
  }

  // ---- media library ----
  if (route === 'media' || route.startsWith('media/')) {
    requireUser(req);
    if (method === 'GET') {
      sendJson(res, 200, await listMedia(req));
      return;
    }
    if (method === 'POST') {
      sendJson(res, 201, await saveUpload(req));
      return;
    }
    if (method === 'DELETE') {
      const name = url.searchParams.get('name') || parts.slice(2).join('/');
      await deleteUpload(name);
      sendJson(res, 200, { ok: true });
      return;
    }
    throw httpError(405, 'Method not allowed.');
  }

  throw httpError(404, 'Unknown API endpoint.');
}

/* ----------------------------------------------------------- static serving */
function safeDecodePath(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch (e) { throw httpError(400, 'Bad request path.'); }
  if (decoded.includes('\0') || decoded.includes('\\')) throw httpError(400, 'Bad request path.');
  return decoded;
}

async function serveFile(req, res, filePath, cacheControl, extraHeaders) {
  let stat;
  try { stat = await fsp.stat(filePath); } catch (e) { stat = null; }
  if (!stat || !stat.isFile()) {
    sendText(res, 404, 'Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const headers = Object.assign({
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': cacheControl || 'no-cache',
    'Last-Modified': stat.mtime.toUTCString(),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  }, extraHeaders || {});
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => { try { res.destroy(); } catch (e) { /* ignore */ } });
  stream.pipe(res);
}

async function serveStatic(req, res, url) {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method not allowed.', { Allow: 'GET, HEAD' });
    return;
  }
  const pathname = safeDecodePath(url.pathname);

  // /StreetsAdmin → /StreetsAdmin/ (so relative ../asset links resolve as intended)
  if (pathname === '/StreetsAdmin') {
    res.writeHead(301, { Location: '/StreetsAdmin/' + (url.search || '') });
    res.end();
    return;
  }

  // Uploaded images
  if (pathname.startsWith('/uploads/')) {
    const name = pathname.slice('/uploads/'.length);
    if (!name || name.includes('/') || name === '.' || name === '..' || name.startsWith('.')) {
      sendText(res, 404, 'Not found');
      return;
    }
    const filePath = path.resolve(UPLOAD_DIR, name);
    if (path.dirname(filePath) !== path.resolve(UPLOAD_DIR)) { sendText(res, 404, 'Not found'); return; }
    await serveFile(req, res, filePath, 'public, max-age=31536000, immutable', {
      // Uploaded SVGs must never script against the site origin.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    });
    return;
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.some((s) => s === '..' || s === '.')) { sendText(res, 403, 'Forbidden'); return; }

  if (!segments.length) {
    await serveFile(req, res, path.join(REPO_ROOT, 'index.html'), 'no-cache');
    return;
  }

  const first = segments[0];
  const isAdminDir = first === 'StreetsAdmin';
  if (!PUBLIC_DIRS.has(first) && !(segments.length === 1 && PUBLIC_ROOT_FILES.has(first))) {
    sendText(res, 404, 'Not found');
    return;
  }
  if (isAdminDir && (segments.length === 1 || (segments.length === 2 && segments[1] === 'index.html'))) {
    await serveFile(req, res, path.join(REPO_ROOT, 'StreetsAdmin', 'index.html'), 'no-cache', {
      'X-Robots-Tag': 'noindex, nofollow'
    });
    return;
  }
  if (segments.some((s) => s.startsWith('.'))) { sendText(res, 404, 'Not found'); return; }

  const target = path.resolve(REPO_ROOT, ...segments);
  const rootWithSep = path.resolve(REPO_ROOT) + path.sep;
  if (!target.startsWith(rootWithSep)) { sendText(res, 403, 'Forbidden'); return; }
  const ext = path.extname(target).toLowerCase();
  if (!MIME[ext]) { sendText(res, 404, 'Not found'); return; }

  // Code and markup are revalidated every time (the service worker handles
  // offline caching); images/fonts may be cached briefly by the browser.
  const isCode = ['.html', '.js', '.css', '.json', '.webmanifest', '.txt'].includes(ext);
  const cache = isCode ? 'no-cache' : 'public, max-age=3600';
  const extra = {};
  if (ext === '.html' && path.basename(target) === 'index.html') extra['X-Robots-Tag'] = 'noindex, nofollow';
  await serveFile(req, res, target, cache, extra);
}

/* -------------------------------------------------------------- HTTP server */
export function createAppServer() {
  return http.createServer(async (req, res) => {
    const started = Date.now();
    let url;
    try {
      url = new URL(req.url || '/', 'http://localhost');
    } catch (e) {
      sendText(res, 400, 'Bad request.');
      return;
    }
    const isApi = url.pathname === '/api' || url.pathname.startsWith('/api/');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (isApi) {
      applyCors(req, res);
      if (req.method === 'OPTIONS' && !res.getHeader('Access-Control-Allow-Origin') && req.headers.origin) {
        // Cross-origin preflight from an origin that is not allowed.
        sendJson(res, 403, { error: 'Origin not allowed. Add it to CORS_ORIGIN on the server.' });
        return;
      }
    }

    try {
      if (isApi) await handleApi(req, res, url);
      else await serveStatic(req, res, url);
    } catch (err) {
      const status = Number(err && err.status) || 500;
      if (status >= 500) console.error('[error]', req.method, url.pathname, err && (err.stack || err));
      if (res.headersSent) {
        try { res.end(); } catch (e) { /* ignore */ }
      } else if (isApi) {
        sendJson(res, status, { error: (err && err.message) || 'Server error.' });
      } else {
        sendText(res, status, status === 404 ? 'Not found' : status === 500 ? 'Server error.' : 'Request error.');
      }
    } finally {
      if (isApi && process.env.LOG_REQUESTS !== '0') {
        const ms = Date.now() - started;
        console.log(`[api] ${req.method} ${url.pathname} ${res.statusCode} ${ms}ms`);
      }
    }
  });
}

/* --------------------------------------------------------------- start-up */
export function start() {
  seedIfEmpty();
  const seededAdmin = ensureDefaultAdmin();
  const server = createAppServer();
  server.listen(PORT, HOST, () => {
    console.log('Streets Billboard CMS server running on http://localhost:' + PORT);
    console.log('  Database: ' + DB_PATH);
    console.log('  Uploads:  ' + UPLOAD_DIR);
    console.log('  Admin:    /StreetsAdmin');
    if (seededAdmin) console.log('  Seeded administrator: ' + seededAdmin + ' (set ADMIN_PASSWORD in production to change it)');
  });
  const shutdown = (signal) => {
    console.log('\n' + signal + ' received — shutting down.');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  return server;
}

if (IS_MAIN) start();

export { DATA_DIR, DB_PATH };
