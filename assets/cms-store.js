/* ============================================================================
 * Streets Billboard CMS — data store
 * ----------------------------------------------------------------------------
 * One small client-side adapter with two interchangeable backends:
 *
 *   • "supabase" — Supabase Postgres (REST), Auth and Storage. Used when
 *     assets/cms-config.js holds a Project URL + anon key.
 *   • "demo"     — localStorage only (seed data from assets/cms-seed.js,
 *     uploads stored as data URLs). Used by /StreetsAdmin while Supabase is not
 *     configured, and by public pages when opened with ?cms=demo.
 *
 * Public API (window.SBCMS):
 *   mode            'static' | 'demo' | 'supabase'   (public pages)
 *   adminMode       'demo' | 'supabase'              (admin app)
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

  var CFG = Object.assign({ supabaseUrl: '', supabaseAnonKey: '', mediaBucket: 'media' }, global.SB_CMS_CONFIG || {});
  var SUPA_URL = String(CFG.supabaseUrl || '').trim().replace(/\/+$/, '');
  var ANON_KEY = String(CFG.supabaseAnonKey || '').trim();
  var BUCKET = String(CFG.mediaBucket || 'media').trim() || 'media';
  var IS_CONFIGURED = /^https?:\/\/[^\s]+$/i.test(SUPA_URL) && ANON_KEY.length >= 20;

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
    return IS_CONFIGURED ? 'supabase' : 'static';
  }
  function adminMode() {
    if (forceDemo()) return 'demo';
    return IS_CONFIGURED ? 'supabase' : 'demo';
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
      var err = new Error('Browser storage is full. Demo mode keeps uploads and data in localStorage — use smaller images or connect Supabase.');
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
  // Demo-mode administrator account (used only while Supabase is not connected;
  // data stays in this browser's localStorage). With Supabase connected, real
  // Supabase Auth credentials replace this.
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
      if (file.size > 2 * 1024 * 1024) return reject(new Error('Demo mode stores uploads in localStorage — please use an image under 2 MB (or connect Supabase for 5 MB uploads).'));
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
            return reject(new Error('Browser storage is full. Use an image URL instead, delete old demo media, or connect Supabase.'));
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
   * SUPABASE BACKEND (REST + Auth + Storage — no SDK required)
   * ========================================================================= */
  var sbAuthListeners = [];
  function readSession() {
    var s = readJSON(SESSION_KEY, null);
    return s && s.access_token ? s : null;
  }
  function saveSession(session) { writeJSON(SESSION_KEY, session); }
  function clearSession() {
    try { global.localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
  function sbEmitAuth(user) {
    sbAuthListeners.forEach(function (fn) { try { fn(user || null); } catch (e) { /* ignore */ } });
  }
  function parseAuthError(payload, fallback) {
    var msg = (payload && (payload.error_description || payload.msg || payload.message || payload.error)) || fallback || 'Request failed.';
    if (/invalid login credentials/i.test(msg)) return 'Incorrect e-mail or password.';
    if (/email not confirmed/i.test(msg)) return 'This e-mail is not confirmed yet. Confirm the user in Supabase → Authentication → Users.';
    if (/invalid api key/i.test(msg)) return 'Invalid Supabase anon key in assets/cms-config.js.';
    return msg;
  }

  function sbRefreshSession() {
    var session = readSession();
    if (!session || !session.refresh_token) return Promise.reject(new Error('No active session.'));
    return fetch(SUPA_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data.access_token) {
          clearSession();
          throw new Error('Your session has expired. Please sign in again.');
        }
        var next = {
          access_token: data.access_token,
          refresh_token: data.refresh_token || session.refresh_token,
          expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
          user: session.user
        };
        saveSession(next);
        return next;
      });
    });
  }
  function sbValidSession() {
    var session = readSession();
    if (!session) return Promise.resolve(null);
    if (session.expires_at && session.expires_at - 60000 < Date.now()) {
      return sbRefreshSession().catch(function () { return null; });
    }
    return Promise.resolve(session);
  }

  function sbFetch(path, opts, retry) {
    opts = opts || {};
    var sessionPromise = opts.noAuth ? Promise.resolve(null) : sbValidSession();
    return sessionPromise.then(function (session) {
      var token = session ? session.access_token : ANON_KEY;
      var headers = Object.assign({
        apikey: ANON_KEY,
        Authorization: 'Bearer ' + token,
        Accept: 'application/json'
      }, opts.headers || {});
      var init = { method: opts.method || 'GET', headers: headers };
      if (opts.body !== undefined && opts.body !== null) {
        if (typeof opts.body === 'string' || opts.raw) {
          init.body = opts.body;
        } else {
          headers['Content-Type'] = 'application/json';
          init.body = JSON.stringify(opts.body);
        }
      }
      return fetch(SUPA_URL + path, init).catch(function () {
        throw new Error('Network error — could not reach Supabase. Check your connection and assets/cms-config.js.');
      }).then(function (res) {
        if (res.status === 401 && retry !== false && session && opts.noAuth !== true) {
          return sbRefreshSession().then(function () { return sbFetch(path, opts, false); }).catch(function () {
            clearSession();
            sbEmitAuth(null);
            throw new Error('Your session has expired. Please sign in again.');
          });
        }
        return res;
      });
    });
  }

  function sbError(res) {
    return res.text().catch(function () { return ''; }).then(function (text) {
      var msg = '';
      try {
        var j = JSON.parse(text);
        msg = j.message || j.error_description || j.msg || j.error || j.hint || '';
        if (j.code === '23505' || /duplicate key/i.test(msg)) msg = 'A record with that ID or slug already exists.';
        else if (j.code === '23503') msg = 'Related record is missing or still referenced (check the category / slug).';
        else if (j.code === '42501' || /row-level security/i.test(msg)) msg = 'Permission denied by Supabase RLS. Make sure this user is listed in public.admins and you ran supabase/schema.sql.';
        else if (j.code === '42P01' || /does not exist/i.test(msg)) msg = 'Database table missing — run supabase/schema.sql and supabase/seed.sql in the Supabase SQL editor.';
        else if (j.code === '42703') msg = 'A column is missing — re-run supabase/schema.sql to update the schema.';
        else if (j.code === '23514') msg = 'A value is out of the allowed range (check rating 0–5, price ≥ 0, condition New/Used).';
      } catch (e) { msg = text ? text.slice(0, 180) : ''; }
      if (res.status === 401) msg = msg || 'Not authorised — please sign in again.';
      if (res.status === 403 && !msg) msg = 'Permission denied — make sure this user is listed in public.admins.';
      if (res.status === 404 && !msg) msg = 'Not found — check that supabase/schema.sql has been run.';
      return new Error(msg || ('Request failed (HTTP ' + res.status + ').'));
    });
  }

  function sbSignIn(email, password) {
    email = String(email || '').trim();
    password = String(password || '');
    if (!email || !password) return Promise.reject(new Error('Enter your e-mail and password.'));
    return fetch(SUPA_URL + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    }).catch(function () {
      throw new Error('Network error — could not reach Supabase. Check the URL in assets/cms-config.js.');
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data.access_token) throw new Error(parseAuthError(data, 'Sign in failed.'));
        var session = {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
          user: { id: data.user && data.user.id, email: (data.user && data.user.email) || email }
        };
        // Confirm this user is listed in public.admins before keeping the session.
        return fetch(SUPA_URL + '/rest/v1/admins?select=user_id&user_id=eq.' + encodeURIComponent(session.user.id), {
          headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + session.access_token, Accept: 'application/json' }
        }).then(function (adminRes) {
          return adminRes.json().catch(function () { return null; }).then(function (rows) {
            if (!adminRes.ok || !Array.isArray(rows) || !rows.length) {
              return fetch(SUPA_URL + '/auth/v1/logout', {
                method: 'POST',
                headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + session.access_token }
              }).catch(function () {}).then(function () {
                throw new Error('This account is not an administrator. Add its user ID to the public.admins table in Supabase.');
              });
            }
            saveSession(session);
            sbEmitAuth(session.user);
            return session.user;
          });
        });
      });
    });
  }
  function sbSignOut() {
    var session = readSession();
    clearSession();
    sbEmitAuth(null);
    var done = session && session.access_token
      ? fetch(SUPA_URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + session.access_token } }).catch(function () {})
      : Promise.resolve();
    return done.then(function () { return true; });
  }
  function sbGetUser() {
    var session = readSession();
    return session && session.user ? session.user : null;
  }

  /* Supabase CRUD ----------------------------------------------------------- */
  function sbList(table) {
    var meta = TABLES[table];
    if (!meta) return Promise.reject(new Error('Unknown table: ' + table));
    var order = 'order=' + meta.order + '.asc';
    if (table === 'marketplace_items') order += ',posted_at.desc';
    return sbFetch('/rest/v1/' + table + '?select=*&' + order).then(function (res) {
      if (!res.ok) return sbError(res).then(function (e) { throw e; });
      return res.json();
    });
  }
  function sbCreate(table, row) {
    return sbFetch('/rest/v1/' + table, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: row
    }).then(function (res) {
      if (!res.ok) return sbError(res).then(function (e) { throw e; });
      return res.json().then(function (rows) { return rows && rows[0]; });
    });
  }
  function sbUpdate(table, id, patch) {
    var meta = TABLES[table];
    if (!meta) return Promise.reject(new Error('Unknown table: ' + table));
    return sbFetch('/rest/v1/' + table + '?' + meta.pk + '=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: patch
    }).then(function (res) {
      if (!res.ok) return sbError(res).then(function (e) { throw e; });
      return res.json().then(function (rows) { return rows && rows[0]; });
    });
  }
  function sbRemove(table, id) {
    var meta = TABLES[table];
    if (!meta) return Promise.reject(new Error('Unknown table: ' + table));
    return sbFetch('/rest/v1/' + table + '?' + meta.pk + '=eq.' + encodeURIComponent(id), {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' }
    }).then(function (res) {
      if (!res.ok) return sbError(res).then(function (e) { throw e; });
      return true;
    });
  }
  function sbRenameMarketplaceCategory(oldName, newName) {
    return sbUpdate('marketplace_categories', oldName, { name: newName });
  }
  function sbDeleteMarketplaceCategory(name) {
    return sbRemove('marketplace_categories', name);
  }

  /* Supabase Storage -------------------------------------------------------- */
  function encPath(path) {
    return String(path).split('/').map(encodeURIComponent).join('/');
  }
  function safeFileName(name) {
    var base = String(name || 'image').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
    if (!base) base = 'image';
    return base.slice(-60);
  }
  function sbUpload(file, folder) {
    folder = folder || 'uploads';
    if (!file) return Promise.reject(new Error('Choose an image file first.'));
    if (!/^image\//i.test(file.type || '')) return Promise.reject(new Error('Only image files (JPG, PNG, WebP, GIF, SVG, AVIF) can be uploaded.'));
    if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('Image is too large — the limit is 5 MB.'));
    return sbValidSession().then(function (session) {
      if (!session) throw new Error('Please sign in again to upload images.');
      var path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '-' + safeFileName(file.name);
      var headers = {
        apikey: ANON_KEY,
        Authorization: 'Bearer ' + session.access_token,
        'Content-Type': file.type || 'application/octet-stream',
        'x-upsert': 'true',
        'cache-control': '3600'
      };
      return fetch(SUPA_URL + '/storage/v1/object/' + BUCKET + '/' + encPath(path), {
        method: 'POST', headers: headers, body: file
      }).then(function (res) {
        if (!res.ok) {
          return res.text().catch(function () { return ''; }).then(function (t) {
            var msg = 'Upload failed (HTTP ' + res.status + ').';
            if (/bucket/i.test(t) || res.status === 404) msg = 'Storage bucket "' + BUCKET + '" was not found — run supabase/schema.sql to create it.';
            else if (res.status === 403 || /row-level security|not authorized/i.test(t)) msg = 'Upload blocked by storage policies — make sure this user is in public.admins and re-run supabase/schema.sql.';
            else if (/size|too large/i.test(t)) msg = 'Image is too large for this bucket (5 MB limit).';
            throw new Error(msg);
          });
        }
        return SUPA_URL + '/storage/v1/object/public/' + BUCKET + '/' + encPath(path);
      });
    });
  }
  function sbListMedia() {
    // Uploads are stored in the "uploads" folder of the bucket.
    return sbFetch('/storage/v1/object/list/' + BUCKET, {
      method: 'POST',
      body: { prefix: 'uploads', limit: 100, offset: 0, sortBy: { column: 'created_at', order: 'desc' } }
    }).then(function (res) {
      if (!res.ok) return sbError(res).then(function (e) { throw e; });
      return res.json();
    }).then(function (items) {
      return (items || []).filter(function (it) {
        if (!it || !it.name || it.name === '.emptyFolderPlaceholder') return false;
        return Boolean(it.id) || Boolean(it.metadata && typeof it.metadata === 'object' && Object.keys(it.metadata).length);
      }).map(function (it) {
          var full = 'uploads/' + it.name;
          return {
            name: full,
            url: SUPA_URL + '/storage/v1/object/public/' + BUCKET + '/' + encPath(full),
            created_at: it.created_at || it.updated_at || null,
            size: it.metadata && (it.metadata.size || it.metadata.contentLength) || null,
            demo: false
          };
        });
    });
  }
  function sbRemoveMedia(name) {
    return sbFetch('/storage/v1/object/' + BUCKET, {
      method: 'DELETE',
      body: { prefixes: [name] }
    }).then(function (res) {
      if (!res.ok) return sbError(res).then(function (e) { throw e; });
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

  function sbGetPublic() {
    var queries = {
      categories: '/rest/v1/categories?select=*&published=eq.true&order=sort_order.asc',
      listings: '/rest/v1/listings?select=*&published=eq.true&order=sort_order.asc',
      marketplace_categories: '/rest/v1/marketplace_categories?select=*&order=sort_order.asc',
      marketplace_items: '/rest/v1/marketplace_items?select=*&published=eq.true&order=sort_order.asc',
      pricing_plans: '/rest/v1/pricing_plans?select=*&active=eq.true&order=sort_order.asc',
      site_settings: '/rest/v1/site_settings?select=*&order=sort_order.asc'
    };
    var keys = Object.keys(queries);
    return Promise.all(keys.map(function (k) {
      return sbFetch(queries[k], { noAuth: true }).then(function (res) {
        if (!res.ok) throw new Error('Public content request failed (' + res.status + ') for ' + k);
        return res.json();
      });
    })).then(function (results) {
      var out = {};
      keys.forEach(function (k, i) { out[k] = results[i] || []; });
      return out;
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
        if (cached && cached.url === SUPA_URL && cached.data && (Date.now() - cached.at) < PUBLIC_CACHE_TTL) {
          return Promise.resolve(cached.data);
        }
      } catch (e) { /* ignore */ }
    }
    return sbGetPublic().then(function (data) {
      try { global.sessionStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify({ at: Date.now(), url: SUPA_URL, data: data })); } catch (e) { /* ignore */ }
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
  var isDemo = function () { return publicMode() === 'demo'; };
  var isSupaAdmin = function () { return adminMode() === 'supabase'; };

  var SBCMS = {
    version: '1.0.0',
    config: { supabaseUrl: SUPA_URL, mediaBucket: BUCKET, configured: IS_CONFIGURED },
    slugify: slugify,
    uid: uid,
    onExternalChange: onExternalChange,
    auth: {
      signIn: function (email, password) { return isSupaAdmin() ? sbSignIn(email, password) : demoSignIn(email, password); },
      signOut: function () { return isSupaAdmin() ? sbSignOut() : demoSignOut(); },
      getUser: function () { return isSupaAdmin() ? sbGetUser() : demoGetUser(); },
      onChange: function (fn) {
        if (typeof fn !== 'function') return;
        if (isSupaAdmin()) sbAuthListeners.push(fn); else authListeners.push(fn);
      }
    },
    db: {
      list: function (table) { return isSupaAdmin() ? sbList(table) : demoList(table); },
      create: function (table, row) { return isSupaAdmin() ? sbCreate(table, row) : demoCreate(table, row); },
      update: function (table, id, patch) { return isSupaAdmin() ? sbUpdate(table, id, patch) : demoUpdate(table, id, patch); },
      remove: function (table, id) { return isSupaAdmin() ? sbRemove(table, id) : demoRemove(table, id); },
      renameMarketplaceCategory: function (oldName, newName) {
        return isSupaAdmin() ? sbRenameMarketplaceCategory(oldName, newName) : demoRenameMarketplaceCategory(oldName, newName);
      },
      deleteMarketplaceCategory: function (name) {
        return isSupaAdmin() ? sbDeleteMarketplaceCategory(name) : demoDeleteMarketplaceCategory(name);
      },
      resetDemo: resetDemo
    },
    storage: {
      upload: function (file, folder) { return isSupaAdmin() ? sbUpload(file, folder) : demoUpload(file); },
      listMedia: function () { return isSupaAdmin() ? sbListMedia() : Promise.resolve(demoMediaList()); },
      removeMedia: function (item) {
        var name = typeof item === 'string' ? item : (item && item.name);
        return isSupaAdmin() ? sbRemoveMedia(name) : demoRemoveMedia(name);
      }
    },
    'public': {
      load: loadPublicData,
      clearCache: clearPublicCache
    }
  };

  Object.defineProperty(SBCMS, 'mode', { get: publicMode, enumerable: true });
  Object.defineProperty(SBCMS, 'adminMode', { get: adminMode, enumerable: true });
  // Demo-mode administrator credentials (only used when Supabase is not configured).
  SBCMS.demoAccount = { email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_PASSWORD };

  global.SBCMS = SBCMS;
})(window);
