/* ============================================================================
 * Streets Billboard CMS — data store
 * ----------------------------------------------------------------------------
 * One small client-side adapter with two interchangeable backends:
 *
 *   • "api"  — the custom Streets Billboard Node.js + SQLite backend in
 *     server/ (REST under /api, token auth, uploads in /uploads). Used when
 *     assets/cms-config.js has enabled: true (the default) and, for a
 *     separately hosted frontend, points apiBase at the backend URL.
 *   • "demo" — localStorage only (seed data from assets/cms-seed.js,
 *     uploads stored as data URLs). Used by /StreetsAdmin when the backend is
 *     disabled/unconfigured, and by public pages opened with ?cms=demo.
 *
 * Public API (window.SBCMS):
 *   mode            'static' | 'demo' | 'api'   (public pages)
 *   adminMode       'demo' | 'api'              (admin app)
 *   auth            signIn / signOut / getUser / onChange
 *   db              list / create / update / remove / renameMarketplaceCategory
 *                   / deleteMarketplaceCategory / resetDemo
 *   storage         upload / listMedia / removeMedia
 *   public          load / clearCache / onChange
 *   helpers         slugify / uid / escapeHtml / formatPrice / postedLabel
 * ========================================================================== */
(function (global) {
  'use strict';

  var scriptEl = document.currentScript;
  var ASSET_BASE = scriptEl && scriptEl.src ? scriptEl.src.replace(/cms-store\.js(?:\?.*)?$/, '') : 'assets/';

  var CFG = Object.assign({ apiBase: '', enabled: true, timeoutMs: 15000 }, global.SB_CMS_CONFIG || {});
  var API_BASE = String(CFG.apiBase || '').trim().replace(/\/+$/, '');
  var API_URL = (API_BASE || '') + '/api';
  var IS_CONFIGURED = CFG.enabled !== false && (API_BASE === '' || /^https?:\/\/[^\s]+$/i.test(API_BASE));

  var DEMO_DB_KEY = 'sb-cms-demo-db-v1';
  var DEMO_MEDIA_KEY = 'sb-cms-demo-media-v1';
  var DEMO_USER_KEY = 'sb-cms-demo-user-v1';
  var DEMO_REV_KEY = 'sb-cms-demo-rev-v1';
  var SESSION_KEY = 'sb-cms-session-v1';
  var PUBLIC_CACHE_KEY = 'sb-cms-public-cache-v1';
  var PUBLIC_CACHE_TTL = 30 * 1000;
  var DEMO_CHANNEL = 'sb-cms-demo';

  var TABLES = {
    categories: { pk: 'slug', order: 'sort_order' },
    listings: { pk: 'id', order: 'sort_order' },
    marketplace_categories: { pk: 'name', order: 'sort_order' },
    marketplace_items: { pk: 'id', order: 'sort_order' },
    pricing_plans: { pk: 'id', order: 'sort_order' },
    site_settings: { pk: 'key', order: 'sort_order' }
  };

  function forceDemo() {
    try { return new URLSearchParams(global.location.search).get('cms') === 'demo'; } catch (e) { return false; }
  }
  function publicMode() {
    if (forceDemo()) return 'demo';
    return IS_CONFIGURED ? 'api' : 'static';
  }
  function adminMode() {
    if (forceDemo()) return 'demo';
    return IS_CONFIGURED ? 'api' : 'demo';
  }

  /* ---------------------------------------------------------------- helpers */
  function uid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }
  function slugify(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }
  function clone(value) {
    if (value == null) return value;
    try { return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value)); }
    catch (e) { return JSON.parse(JSON.stringify(value)); }
  }
  function sortRows(rows, table) {
    var order = (TABLES[table] && TABLES[table].order) || 'sort_order';
    return rows.slice().sort(function (a, b) {
      var d = (Number(a[order]) || 0) - (Number(b[order]) || 0);
      if (d !== 0) return d;
      if (table === 'marketplace_items') {
        var pa = Date.parse(a.posted_at || '') || 0;
        var pb = Date.parse(b.posted_at || '') || 0;
        return pb - pa;
      }
      return 0;
    });
  }
  function readJSON(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { global.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  /* =========================================================================
   * DEMO BACKEND (localStorage, seeded from assets/cms-seed.js)
   * ========================================================================= */
  var seedPromise = null;
  function ensureSeed() {
    if (global.SB_CMS_SEED) return Promise.resolve(global.SB_CMS_SEED);
    if (seedPromise) return seedPromise;
    seedPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = ASSET_BASE + 'cms-seed.js';
      s.async = true;
      s.onload = function () {
        if (global.SB_CMS_SEED) resolve(global.SB_CMS_SEED);
        else reject(new Error('assets/cms-seed.js loaded but window.SB_CMS_SEED is missing.'));
      };
      s.onerror = function () { reject(new Error('Could not load assets/cms-seed.js — demo data unavailable.')); };
      (document.head || document.documentElement).appendChild(s);
    });
    return seedPromise;
  }

  function buildDemoSeed(seed) {
    var now = new Date().toISOString();
    var db = {
      categories: (seed.categories || []).map(function (c) {
        return Object.assign({ created_at: now, updated_at: now }, clone(c));
      }),
      listings: (seed.listings || []).map(function (l) {
        var row = Object.assign({}, clone(l));
        delete row.posted_hours;
        return Object.assign({ id: uid(), created_at: now, updated_at: now, tags: row.tags || [] }, row);
      }),
      marketplace_categories: (seed.marketplace_categories || []).map(function (c) {
        return Object.assign({ created_at: now }, clone(c));
      }),
      marketplace_items: (seed.marketplace_items || []).map(function (it) {
        var row = Object.assign({}, clone(it));
        var hours = Number(row.posted_hours);
        if (!isFinite(hours)) hours = 1;
        delete row.posted_hours;
        row.posted_at = new Date(Date.now() - hours * 3600 * 1000).toISOString();
        return Object.assign({ created_at: now, updated_at: now }, row);
      }),
      pricing_plans: (seed.pricing_plans || []).map(function (p) {
        var row = Object.assign({}, clone(p));
        row.features = row.features || [];
        return Object.assign({ created_at: now, updated_at: now }, row);
      }),
      site_settings: (seed.site_settings || []).map(function (s) {
        return Object.assign({ updated_at: now }, clone(s));
      })
    };
    return db;
  }

  function readDemoDb() {
    var db = readJSON(DEMO_DB_KEY, null);
    if (!db || typeof db !== 'object') return null;
    var ok = true;
    Object.keys(TABLES).forEach(function (t) { if (!Array.isArray(db[t])) ok = false; });
    return ok ? db : null;
  }
  function writeDemoDb(db, bump) {
    var saved = writeJSON(DEMO_DB_KEY, db);
    if (!saved) {
      var err = new Error('Browser storage is full. Demo mode keeps uploads and data in localStorage — use smaller images or connect the backend.');
      err.code = 'QUOTA';
      throw err;
    }
    if (bump !== false) bumpDemoRev();
  }
  function getDemoDb() {
    if (demoMemory) return Promise.resolve(demoMemory);
    var db = readDemoDb();
    if (db) return Promise.resolve(db);
    return ensureSeed().then(function (seed) {
      var fresh = buildDemoSeed(seed);
      try { writeDemoDb(fresh, false); } catch (e) { /* storage unavailable — still usable in memory */ demoMemory = fresh; }
      return fresh;
    });
  }
  var demoMemory = null;

  var demoChannel = null;
  function getDemoChannel() {
    if (demoChannel || typeof global.BroadcastChannel !== 'function') return demoChannel;
    try { demoChannel = new global.BroadcastChannel(DEMO_CHANNEL); } catch (e) { demoChannel = null; }
    return demoChannel;
  }
  function bumpDemoRev() {
    try { global.localStorage.setItem(DEMO_REV_KEY, String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8)); } catch (e) { /* ignore */ }
    var ch = getDemoChannel();
    if (ch) { try { ch.postMessage({ type: 'change', at: Date.now() }); } catch (e) { /* ignore */ } }
  }
  function resetDemo() {
    try {
      global.localStorage.removeItem(DEMO_DB_KEY);
      global.localStorage.removeItem(DEMO_MEDIA_KEY);
    } catch (e) { /* ignore */ }
    demoMemory = null;
    bumpDemoRev();
    return Promise.resolve(true);
  }

  /* Demo auth --------------------------------------------------------------- */
  var authListeners = [];
  function emitAuth(user) {
    authListeners.forEach(function (fn) { try { fn(user || null); } catch (e) { /* ignore */ } });
  }
  // Demo-mode administrator account (used only while the backend is disabled;
  // data stays in this browser's localStorage). With the backend connected,
  // the Node server's administrator credentials replace this.
  var DEMO_ADMIN_EMAIL = 'streetsbillboardbw@gmail.com';
  var DEMO_ADMIN_PASSWORD = 'StreetsBillboard2026!';
  function demoSignIn(email, password) {
    email = String(email || '').trim();
    password = String(password || '');
    if (!/^\S+@\S+\.\S+$/.test(email)) return Promise.reject(new Error('Enter a valid e-mail address.'));
    if (!password) return Promise.reject(new Error('Enter your password.'));
    if (email.toLowerCase() !== DEMO_ADMIN_EMAIL || password !== DEMO_ADMIN_PASSWORD) {
      return Promise.reject(new Error('Incorrect e-mail or password.'));
    }
    var user = { id: 'demo-admin', email: DEMO_ADMIN_EMAIL, demo: true };
    writeJSON(DEMO_USER_KEY, user);
    emitAuth(user);
    return Promise.resolve(user);
  }
  function demoSignOut() {
    try { global.localStorage.removeItem(DEMO_USER_KEY); } catch (e) { /* ignore */ }
    emitAuth(null);
    return Promise.resolve(true);
  }
  function demoGetUser() {
    var user = readJSON(DEMO_USER_KEY, null);
    return user && user.email ? user : null;
  }

  /* Demo CRUD --------------------------------------------------------------- */
  function demoDefaults(table, row) {
    var now = new Date().toISOString();
    var out = clone(row);
    if (table === 'listings') {
      if (!out.id) out.id = uid();
      if (!Array.isArray(out.tags)) out.tags = [];
      out.rating = Number(out.rating) || 0;
      out.reviews = Number(out.reviews) || 0;
    }
    if (table === 'marketplace_items') {
      out.price = Number(out.price) || 0;
      out.negotiable = Boolean(out.negotiable);
      if (!out.posted_at) out.posted_at = now;
    }
    if (table === 'pricing_plans') {
      out.monthly_price = Number(out.monthly_price) || 0;
      out.annual_price = Number(out.annual_price) || 0;
      if (!Array.isArray(out.features)) out.features = [];
      out.popular = Boolean(out.popular);
      out.active = out.active !== false;
    }
    if (table === 'categories') {
      out.published = out.published !== false;
      out.sort_order = Number(out.sort_order) || 0;
    }
    if (table === 'site_settings') {
      if (out.value === undefined || out.value === null) out.value = '';
      out.updated_at = now;
    }
    if (!out.created_at) out.created_at = now;
    out.updated_at = now;
    return out;
  }

  function demoList(table) {
    return getDemoDb().then(function (db) {
      return sortRows(db[table] || [], table).map(clone);
    });
  }
  function demoCreate(table, row) {
    var meta = TABLES[table];
    if (!meta) return Promise.reject(new Error('Unknown table: ' + table));
    return getDemoDb().then(function (db) {
      var pkVal = row[meta.pk];
      if (pkVal === undefined || pkVal === null || pkVal === '') return Promise.reject(new Error('Missing ' + meta.pk + '.'));
      var exists = (db[table] || []).some(function (r) { return String(r[meta.pk]) === String(pkVal); });
      if (exists) return Promise.reject(new Error('A record with ' + meta.pk + ' "' + pkVal + '" already exists.'));
      var record = demoDefaults(table, row);
      db[table] = db[table] || [];
      db[table].push(record);
      writeDemoDb(db);
      return clone(record);
    });
  }
  function demoUpdate(table, id, patch) {
    var meta = TABLES[table];
    if (!meta) return Promise.reject(new Error('Unknown table: ' + table));
    return getDemoDb().then(function (db) {
      var rows = db[table] || [];
      var idx = -1;
      for (var i = 0; i < rows.length; i++) { if (String(rows[i][meta.pk]) === String(id)) { idx = i; break; } }
      if (idx === -1) return Promise.reject(new Error('Record not found: ' + id));
      var updated = Object.assign({}, rows[idx], clone(patch));
      updated[meta.pk] = rows[idx][meta.pk];
      updated.updated_at = new Date().toISOString();
      if (table === 'site_settings') updated.updated_at = new Date().toISOString();
      rows[idx] = updated;
      writeDemoDb(db);
      return clone(updated);
    });
  }
  function demoRemove(table, id) {
    var meta = TABLES[table];
    if (!meta) return Promise.reject(new Error('Unknown table: ' + table));
    return getDemoDb().then(function (db) {
      var before = (db[table] || []).length;
      db[table] = (db[table] || []).filter(function (r) { return String(r[meta.pk]) !== String(id); });
      if (db[table].length === before) return Promise.reject(new Error('Record not found: ' + id));
      writeDemoDb(db);
      return true;
    });
  }
  function demoRenameMarketplaceCategory(oldName, newName) {
    return getDemoDb().then(function (db) {
      var cats = db.marketplace_categories || [];
      var cat = cats.find(function (c) { return c.name === oldName; });
      if (!cat) return Promise.reject(new Error('Category not found: ' + oldName));
      if (cats.some(function (c) { return c.name === newName; })) return Promise.reject(new Error('A category called "' + newName + '" already exists.'));
      cat.name = newName;
      (db.marketplace_items || []).forEach(function (it) { if (it.category === oldName) it.category = newName; });
      writeDemoDb(db);
      return clone(cat);
    });
  }
  function demoDeleteMarketplaceCategory(name) {
    return getDemoDb().then(function (db) {
      db.marketplace_categories = (db.marketplace_categories || []).filter(function (c) { return c.name !== name; });
      (db.marketplace_items || []).forEach(function (it) { if (it.category === name) it.category = ''; });
      writeDemoDb(db);
      return true;
    });
  }

  /* Demo media (data URLs in localStorage) ---------------------------------- */
  function demoMediaList() {
    var list = readJSON(DEMO_MEDIA_KEY, []);
    return Array.isArray(list) ? list : [];
  }
  function demoUpload(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('Choose an image file first.'));
      if (!/^image\//i.test(file.type || '')) return reject(new Error('Only image files can be uploaded.'));
      if (file.size > 2 * 1024 * 1024) return reject(new Error('Demo mode stores uploads in localStorage — please use an image under 2 MB (or connect the backend for 5 MB uploads).'));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read that file.')); };
      reader.onload = function () {
        try {
          var list = demoMediaList();
          var entry = {
            name: 'demo-' + Date.now() + '-' + String(file.name || 'image').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-40),
            url: String(reader.result),
            created_at: new Date().toISOString(),
            size: file.size,
            demo: true
          };
          list.unshift(entry);
          if (!writeJSON(DEMO_MEDIA_KEY, list)) {
            return reject(new Error('Browser storage is full. Use an image URL instead, delete old demo media, or connect the backend.'));
          }
          resolve(entry.url);
        } catch (e) { reject(e); }
      };
      reader.readAsDataURL(file);
    });
  }
  function demoRemoveMedia(name) {
    var list = demoMediaList().filter(function (m) { return m.name !== name; });
    writeJSON(DEMO_MEDIA_KEY, list);
    return Promise.resolve(true);
  }

  /* =========================================================================
   * API BACKEND (custom Node.js + SQLite server in server/)
   * ========================================================================= */
  var apiAuthListeners = [];
  function readSession() {
    var s = readJSON(SESSION_KEY, null);
    return s && s.token ? s : null;
  }
  function saveSession(session) { writeJSON(SESSION_KEY, session); }
  function clearSession() {
    try { global.localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
  function apiEmitAuth(user) {
    apiAuthListeners.forEach(function (fn) { try { fn(user || null); } catch (e) { /* ignore */ } });
  }

  function rawFetch(path, opts) {
    opts = opts || {};
    var headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    var init = { method: opts.method || 'GET', headers: headers };
    if (opts.body !== undefined && opts.body !== null) {
      if (opts.raw) {
        init.body = opts.body;
      } else {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(opts.body);
      }
    }
    var timer = null;
    var controller = null;
    if (typeof AbortController !== 'undefined') {
      controller = new AbortController();
      init.signal = controller.signal;
      timer = setTimeout(function () { controller.abort(); }, Number(opts.timeoutMs || CFG.timeoutMs) || 15000);
    }
    return fetch(API_URL + path, init).then(function (res) {
      if (timer) clearTimeout(timer);
      return res;
    }, function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === 'AbortError') throw new Error('The CMS server took too long to respond. Please try again.');
      throw new Error('Network error — could not reach the CMS server. Make sure the backend is running and assets/cms-config.js points to it.');
    });
  }

  function serverMessage(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') return serverMessage(value.message || value.error || value.detail || '');
    return '';
  }
  function backendMissingMessage() {
    return 'The CMS backend was not found at this address (HTTP 404). If you are viewing a static copy of the site (such as the Vercel deployment), open /StreetsAdmin/ on your Railway server URL instead, or set apiBase in assets/cms-config.js to the server URL.';
  }

  function apiError(res) {
    return res.text().catch(function () { return ''; }).then(function (text) {
      var msg = '';
      try {
        var j = JSON.parse(text);
        msg = serverMessage(j && (j.error || j.message));
      } catch (e) {
        var plain = String(text || '').trim();
        msg = plain && plain.charAt(0) !== '<' ? plain.slice(0, 180) : '';
      }
      if (!msg) {
        if (res.status === 401) msg = 'Please sign in again.';
        else if (res.status === 403) msg = 'Permission denied.';
        else if (res.status === 404) msg = backendMissingMessage();
        else if (res.status === 413) msg = 'That file is too large.';
        else msg = 'Request failed (HTTP ' + res.status + ').';
      }
      return new Error(msg);
    });
  }

  // Authenticated request used by the admin app.
  function apiFetch(path, opts) {
    opts = opts || {};
    var session = readSession();
    var headers = Object.assign({}, opts.headers || {});
    if (session && session.token) headers.Authorization = 'Bearer ' + session.token;
    return rawFetch(path, Object.assign({}, opts, { headers: headers })).then(function (res) {
      if (res.status === 401 && session) {
        clearSession();
        apiEmitAuth(null);
        return res.text().catch(function () { return ''; }).then(function () {
          throw new Error('Your session has expired. Please sign in again.');
        });
      }
      if (!res.ok) return apiError(res).then(function (e) { throw e; });
      return res;
    });
  }

  function apiSignIn(email, password) {
    email = String(email || '').trim();
    password = String(password || '');
    if (!email || !password) return Promise.reject(new Error('Enter your e-mail and password.'));
    return rawFetch('/auth/login', { method: 'POST', body: { email: email, password: password } }).then(function (res) {
      return res.text().catch(function () { return ''; }).then(function (text) {
        var data = {};
        try { data = JSON.parse(text) || {}; } catch (e) { data = {}; }
        if (!res.ok || !data.token) {
          var msg = serverMessage(data.error || data.message);
          if (!msg && res.status === 401) msg = 'Incorrect e-mail address or password.';
          if (!msg && (res.status === 404 || (res.ok && !data.token))) msg = backendMissingMessage();
          if (!msg) msg = 'Sign in failed (HTTP ' + res.status + ').';
          throw new Error(msg);
        }
        var session = { token: data.token, user: data.user || { email: email } };
        saveSession(session);
        apiEmitAuth(session.user);
        return session.user;
      });
    });
  }
  function apiSignOut() {
    var session = readSession();
    clearSession();
    apiEmitAuth(null);
    var headers = session && session.token ? { Authorization: 'Bearer ' + session.token } : {};
    return rawFetch('/auth/logout', { method: 'POST', headers: headers }).catch(function () {}).then(function () {
      return true;
    });
  }
  function apiGetUser() {
    var session = readSession();
    return session && session.user ? session.user : null;
  }

  /* API CRUD ---------------------------------------------------------------- */
  function apiList(table) {
    return apiFetch('/db/' + encodeURIComponent(table)).then(function (res) { return res.json(); });
  }
  function apiCreate(table, row) {
    return apiFetch('/db/' + encodeURIComponent(table), { method: 'POST', body: row }).then(function (res) {
      return res.json();
    });
  }
  function apiUpdate(table, id, patch) {
    return apiFetch('/db/' + encodeURIComponent(table) + '/' + encodeURIComponent(id), { method: 'PATCH', body: patch }).then(function (res) {
      return res.json();
    });
  }
  function apiRemove(table, id) {
    return apiFetch('/db/' + encodeURIComponent(table) + '/' + encodeURIComponent(id), { method: 'DELETE' }).then(function () {
      return true;
    });
  }
  function apiRenameMarketplaceCategory(oldName, newName) {
    return apiUpdate('marketplace_categories', oldName, { name: newName });
  }
  function apiDeleteMarketplaceCategory(name) {
    return apiRemove('marketplace_categories', name);
  }

  /* API media library ------------------------------------------------------- */
  function apiUpload(file) {
    if (!file) return Promise.reject(new Error('Choose an image file first.'));
    if (!/^image\//i.test(file.type || '')) return Promise.reject(new Error('Only image files (JPG, PNG, WebP, GIF, SVG, AVIF) can be uploaded.'));
    if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('Image is too large — the limit is 5 MB.'));
    var session = readSession();
    if (!session || !session.token) return Promise.reject(new Error('Please sign in again to upload images.'));
    return rawFetch('/media?name=' + encodeURIComponent(file.name || 'image'), {
      method: 'POST',
      raw: true,
      body: file,
      timeoutMs: 60000,
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        Authorization: 'Bearer ' + session.token
      }
    }).then(function (res) {
      if (res.status === 401) {
        clearSession();
        apiEmitAuth(null);
        throw new Error('Your session has expired. Please sign in again.');
      }
      if (!res.ok) return apiError(res).then(function (e) { throw e; });
      return res.json().then(function (item) { return item && item.url; });
    });
  }
  function apiListMedia() {
    return apiFetch('/media').then(function (res) { return res.json(); });
  }
  function apiRemoveMedia(name) {
    if (!name) return Promise.reject(new Error('Missing image name.'));
    return apiFetch('/media?name=' + encodeURIComponent(name), { method: 'DELETE' }).then(function () {
      return true;
    });
  }

  /* =========================================================================
   * PUBLIC DATA LOADING
   * ========================================================================= */
  function filterPublicDb(db) {
    return {
      categories: sortRows((db.categories || []).filter(function (c) { return c.published !== false; }), 'categories'),
      listings: sortRows((db.listings || []).filter(function (l) { return l.published !== false; }), 'listings'),
      marketplace_categories: sortRows(db.marketplace_categories || [], 'marketplace_categories'),
      marketplace_items: sortRows((db.marketplace_items || []).filter(function (i) { return i.published !== false; }), 'marketplace_items'),
      pricing_plans: sortRows((db.pricing_plans || []).filter(function (p) { return p.active !== false; }), 'pricing_plans'),
      site_settings: sortRows(db.site_settings || [], 'site_settings')
    };
  }

  function apiGetPublic() {
    return rawFetch('/public').then(function (res) {
      if (!res.ok) return apiError(res).then(function (e) { throw e; });
      return res.json();
    });
  }

  function loadPublicData(force) {
    var mode = publicMode();
    if (mode === 'static') return Promise.resolve(null);
    if (mode === 'demo') {
      return getDemoDb().then(filterPublicDb);
    }
    if (!force) {
      try {
        var cached = readJSON(PUBLIC_CACHE_KEY, null);
        if (cached && cached.url === API_URL && cached.data && (Date.now() - cached.at) < PUBLIC_CACHE_TTL) {
          return Promise.resolve(cached.data);
        }
      } catch (e) { /* ignore */ }
    }
    return apiGetPublic().then(function (data) {
      try { global.sessionStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify({ at: Date.now(), url: API_URL, data: data })); } catch (e) { /* ignore */ }
      return data;
    });
  }
  function clearPublicCache() {
    try { global.sessionStorage.removeItem(PUBLIC_CACHE_KEY); } catch (e) { /* ignore */ }
  }

  /* Live updates while a demo tab is open (BroadcastChannel + storage event) */
  var externalListeners = [];
  function fireExternalChange() {
    externalListeners.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
  }
  function onExternalChange(fn) {
    if (typeof fn !== 'function') return;
    externalListeners.push(fn);
    if (externalListeners.length > 1) return;
    var ch = getDemoChannel();
    if (ch) ch.addEventListener('message', function (ev) { if (ev && ev.data && ev.data.type === 'change') fireExternalChange(); });
    global.addEventListener('storage', function (ev) {
      if (ev && (ev.key === DEMO_REV_KEY || ev.key === DEMO_DB_KEY)) fireExternalChange();
    });
  }

  /* =========================================================================
   * PUBLIC SURFACE
   * ========================================================================= */
  /* Live updates while a demo tab is open (BroadcastChannel + storage event) */
  var externalListeners = [];
  function fireExternalChange() {
    externalListeners.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
  }
  function onExternalChange(fn) {
    if (typeof fn !== 'function') return;
    externalListeners.push(fn);
    if (externalListeners.length > 1) return;
    var ch = getDemoChannel();
    if (ch) ch.addEventListener('message', function (ev) { if (ev && ev.data && ev.data.type === 'change') fireExternalChange(); });
    global.addEventListener('storage', function (ev) {
      if (ev && (ev.key === DEMO_REV_KEY || ev.key === DEMO_DB_KEY)) fireExternalChange();
    });
  }

  /* =========================================================================
   * PUBLIC SURFACE
   * ========================================================================= */
  var isApiAdmin = function () { return adminMode() === 'api'; };

  var SBCMS = {
    version: '1.1.0',
    config: { apiBase: API_BASE, apiUrl: API_URL, configured: IS_CONFIGURED, enabled: IS_CONFIGURED },
    slugify: slugify,
    uid: uid,
    onExternalChange: onExternalChange,
    auth: {
      signIn: function (email, password) { return isApiAdmin() ? apiSignIn(email, password) : demoSignIn(email, password); },
      signOut: function () { return isApiAdmin() ? apiSignOut() : demoSignOut(); },
      getUser: function () { return isApiAdmin() ? apiGetUser() : demoGetUser(); },
      onChange: function (fn) {
        if (typeof fn !== 'function') return;
        if (isApiAdmin()) apiAuthListeners.push(fn); else authListeners.push(fn);
      }
    },
    db: {
      list: function (table) { return isApiAdmin() ? apiList(table) : demoList(table); },
      create: function (table, row) { return isApiAdmin() ? apiCreate(table, row) : demoCreate(table, row); },
      update: function (table, id, patch) { return isApiAdmin() ? apiUpdate(table, id, patch) : demoUpdate(table, id, patch); },
      remove: function (table, id) { return isApiAdmin() ? apiRemove(table, id) : demoRemove(table, id); },
      renameMarketplaceCategory: function (oldName, newName) {
        return isApiAdmin() ? apiRenameMarketplaceCategory(oldName, newName) : demoRenameMarketplaceCategory(oldName, newName);
      },
      deleteMarketplaceCategory: function (name) {
        return isApiAdmin() ? apiDeleteMarketplaceCategory(name) : demoDeleteMarketplaceCategory(name);
      },
      resetDemo: resetDemo
    },
    storage: {
      upload: function (file, folder) { return isApiAdmin() ? apiUpload(file, folder) : demoUpload(file); },
      listMedia: function () { return isApiAdmin() ? apiListMedia() : Promise.resolve(demoMediaList()); },
      removeMedia: function (item) {
        var name = typeof item === 'string' ? item : (item && item.name);
        return isApiAdmin() ? apiRemoveMedia(name) : demoRemoveMedia(name);
      }
    },
    'public': {
      load: loadPublicData,
      clearCache: clearPublicCache
    }
  };

  Object.defineProperty(SBCMS, 'mode', { get: publicMode, enumerable: true });
  Object.defineProperty(SBCMS, 'adminMode', { get: adminMode, enumerable: true });
  // Demo-mode administrator credentials (only used when the backend is disabled
  // or ?cms=demo is present). Live sign-in is checked by the Node server.
  SBCMS.demoAccount = { email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_PASSWORD };

  global.SBCMS = SBCMS;
})(window);
