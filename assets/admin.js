/* ============================================================================
 * Streets Billboard CMS — admin application
 * ----------------------------------------------------------------------------
 * Vanilla JS admin SPA (hash routed): Overview, Business Listings, Marketplace
 * Items, Categories (+ marketplace categories), Pricing Plans, Site Content
 * and a Media Library. Runs on the Node.js + SQLite backend (server/) when
 * assets/cms-config.js is enabled, otherwise falls back to a localStorage demo
 * backend (seed data included).
 * ========================================================================== */
(function () {
  'use strict';

  const S = window.SBCMS;
  const bootEl = document.getElementById('adm-boot');
  if (!S) {
    if (bootEl) bootEl.innerHTML = '<p>Could not load assets/cms-store.js. Check that the file exists and refresh.</p>';
    return;
  }

  /* ------------------------------------------------------------- helpers -- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtPrice = (n) => 'P' + (Number(n) || 0).toLocaleString('en-US');
  const COUNTRIES = ['Botswana', 'South Africa', 'Zambia', 'Namibia', 'Zimbabwe'];

  const ICONS = {
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    listings: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    card: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
  };
  function icon(name) {
    return '<svg class="adm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* --------------------------------------------------------------- DOM refs */
  const contentEl = $('#adm-content');
  const modalRoot = $('#adm-modal-root');
  const toastsEl = $('#adm-toasts');
  const loginEl = $('#adm-login');
  const appEl = $('#adm-app');

  /* ---------------------------------------------------------- time helpers */
  function parseTime(value) {
    if (!value) return 0;
    const t = Date.parse(value);
    return isNaN(t) ? 0 : t;
  }
  function timeAgo(value) {
    const t = parseTime(value);
    if (!t) return '—';
    const hours = Math.max(0, (Date.now() - t) / 3600000);
    if (hours < 1) return 'Just now';
    if (hours < 24) {
      const h = Math.round(hours);
      return h + (h === 1 ? ' hour ago' : ' hours ago');
    }
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return days + ' days ago';
    if (days < 30) {
      const w = Math.max(1, Math.floor(days / 7));
      return w + (w === 1 ? ' week ago' : ' weeks ago');
    }
    if (days < 365) {
      const m = Math.max(1, Math.round(days / 30));
      return m + (m === 1 ? ' month ago' : ' months ago');
    }
    const y = Math.max(1, Math.round(days / 365));
    return y + (y === 1 ? ' year ago' : ' years ago');
  }
  function formatDate(value) {
    const t = parseTime(value);
    if (!t) return '—';
    try { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return '—'; }
  }
  function toLocalInput(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fromLocalInput(value) {
    const d = value ? new Date(value) : new Date();
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }

  /* ---------------------------------------------------------------- toasts */
  function toast(message, type) {
    const el = document.createElement('div');
    el.className = 'adm-toast ' + (type === 'err' ? 'err' : 'ok');
    el.setAttribute('role', type === 'err' ? 'alert' : 'status');
    el.innerHTML = icon(type === 'err' ? 'alert' : 'check') + '<span>' + esc(message) + '</span>';
    toastsEl.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 240);
    }, type === 'err' ? 5600 : 3400);
  }

  /* ---------------------------------------------------------------- modals */
  let modalState = null;
  function closeModal() {
    if (!modalRoot) return;
    modalRoot.innerHTML = '';
    modalState = null;
    document.body.style.overflow = '';
  }

  function openModal(opts) {
    closeModal();
    modalRoot.innerHTML =
      '<div class="adm-modal" id="adm-modal-backdrop">' +
        '<div class="adm-modal-panel ' + (opts.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="adm-modal-title">' +
          '<div class="adm-modal-head">' +
            '<div><h2 id="adm-modal-title">' + esc(opts.title) + '</h2>' + (opts.subtitle ? '<p>' + esc(opts.subtitle) + '</p>' : '') + '</div>' +
            '<button type="button" class="adm-modal-close" data-modal-close aria-label="Close dialog">' + icon('x') + '</button>' +
          '</div>' +
          '<form class="adm-modal-form" id="adm-modal-form" novalidate>' +
            '<div class="adm-modal-body">' + (opts.body || '') + '</div>' +
            '<div class="adm-modal-foot">' +
              (opts.note ? '<span class="adm-foot-note">' + esc(opts.note) + '</span>' : '') +
              '<button type="button" class="adm-btn adm-btn-ghost" data-modal-close>Cancel</button>' +
              '<button type="submit" class="adm-btn adm-btn-primary" id="adm-modal-submit">' + esc(opts.submitLabel || 'Save changes') + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    const backdrop = $('#adm-modal-backdrop');
    const form = $('#adm-modal-form');
    modalState = { onSubmit: opts.onSubmit, busy: false, form: form };

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) { closeModal(); return; }
      const closeBtn = e.target.closest('[data-modal-close]');
      if (closeBtn) { closeModal(); return; }
      const uploadBtn = e.target.closest('[data-upload-btn]');
      if (uploadBtn) {
        const widget = uploadBtn.closest('[data-upload]');
        const fileInput = widget && widget.querySelector('[data-upload-input]');
        if (fileInput) fileInput.click();
      }
    });
    backdrop.addEventListener('change', (e) => {
      const fileInput = e.target.closest('[data-upload-input]');
      if (fileInput) handleUploadFile(fileInput);
    });
    backdrop.addEventListener('input', (e) => {
      const input = e.target.closest('[data-preview-input]');
      if (!input) return;
      const widget = input.closest('[data-upload]');
      if (widget) updatePreview(widget, input.value);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!modalState || modalState.busy) return;
      const btn = $('#adm-modal-submit');
      const original = btn.textContent;
      modalState.busy = true;
      btn.disabled = true;
      btn.textContent = opts.busyLabel || 'Saving…';
      try {
        await modalState.onSubmit(form);
      } catch (err) {
        toast((err && err.message) || 'Something went wrong.', 'err');
      } finally {
        if (modalState) modalState.busy = false;
        if (btn.isConnected) { btn.disabled = false; btn.textContent = original; }
      }
    });

    document.body.style.overflow = 'hidden';
    if (opts.onOpen) { try { opts.onOpen(form); } catch (e) { /* ignore */ } }
    setTimeout(() => {
      const first = form.querySelector('.adm-modal-body input:not([type="hidden"]):not([disabled]):not([type="checkbox"]):not([type="file"]), .adm-modal-body textarea, .adm-modal-body select');
      if (first) first.focus();
    }, 50);
  }

  /* --------------------------------------------------------------- confirm */
  let confirmState = null;
  function finishConfirm(value) {
    if (!confirmState) return;
    const resolve = confirmState.resolve;
    confirmState = null;
    modalRoot.innerHTML = '';
    document.body.style.overflow = '';
    resolve(Boolean(value));
  }
  function confirmDialog(opts) {
    if (confirmState) finishConfirm(false);
    if (modalState) closeModal();
    return new Promise((resolve) => {
      confirmState = { resolve: resolve };
      modalRoot.innerHTML =
        '<div class="adm-modal" id="adm-confirm-backdrop">' +
          '<div class="adm-modal-panel narrow" role="alertdialog" aria-modal="true" aria-labelledby="adm-confirm-title" aria-describedby="adm-confirm-text">' +
            '<div class="adm-confirm">' +
              '<div class="adm-confirm-icon">' + icon(opts.icon || 'trash') + '</div>' +
              '<h2 id="adm-confirm-title">' + esc(opts.title || 'Are you sure?') + '</h2>' +
              '<p id="adm-confirm-text">' + esc(opts.text || '') + '</p>' +
              '<div class="adm-confirm-actions">' +
                '<button type="button" class="adm-btn adm-btn-ghost" data-confirm-no>Cancel</button>' +
                '<button type="button" class="adm-btn ' + (opts.danger === false ? 'adm-btn-primary' : 'adm-btn-danger') + '" data-confirm-yes>' + esc(opts.confirmLabel || 'Delete') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      const backdrop = $('#adm-confirm-backdrop');
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) { finishConfirm(false); return; }
        if (e.target.closest('[data-confirm-no]')) finishConfirm(false);
        if (e.target.closest('[data-confirm-yes]')) finishConfirm(true);
      });
      document.body.style.overflow = 'hidden';
      setTimeout(() => { const no = backdrop.querySelector('[data-confirm-no]'); if (no) no.focus(); }, 40);
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (confirmState) { finishConfirm(false); return; }
    if (modalState) closeModal();
  });

  /* ------------------------------------------------------ image upload UI -- */
  function updatePreview(widget, url) {
    const box = widget.querySelector('[data-preview]');
    if (!box) return;
    url = String(url || '').trim();
    if (!url) { box.innerHTML = icon('image'); return; }
    box.innerHTML = '<img alt="">';
    const img = box.querySelector('img');
    img.addEventListener('error', () => { box.innerHTML = icon('image'); });
    img.src = url;
  }

  function uploadWidget(opts) {
    const name = opts.name || 'image_url';
    const value = opts.value || '';
    return (
      '<div class="adm-upload" data-upload>' +
        '<div class="adm-upload-preview" data-preview>' + (value ? '<img src="' + esc(value) + '" alt="">' : icon('image')) + '</div>' +
        '<div class="adm-upload-fields">' +
          '<div class="adm-upload-row">' +
            '<button type="button" class="adm-btn adm-btn-soft adm-btn-sm" data-upload-btn>' + icon('upload') + ' Upload image</button>' +
            '<input type="file" class="adm-file-input" accept="image/*" data-upload-input>' +
            '<span class="adm-hint" data-upload-status></span>' +
          '</div>' +
          '<input type="text" name="' + esc(name) + '" id="f_' + esc(name) + '" value="' + esc(value) + '" placeholder="https://… or upload a file" data-preview-input autocomplete="off">' +
          '<span class="adm-hint">' + esc(opts.hint || 'JPG, PNG, WebP, GIF or SVG. Uploads are stored on the server (max 5 MB) — demo mode keeps them in this browser (max 2 MB).') + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  async function handleUploadFile(fileInput) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const widget = fileInput.closest('[data-upload]');
    if (!widget) return;
    const btn = widget.querySelector('[data-upload-btn]');
    const status = widget.querySelector('[data-upload-status]');
    const target = widget.querySelector('[data-preview-input]');
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Uploading…';
    if (status) status.textContent = 'Uploading ' + (file.name || 'image') + '…';
    try {
      const url = await S.storage.upload(file, 'uploads');
      if (target) target.value = url;
      updatePreview(widget, url);
      if (status) status.textContent = 'Uploaded — remember to save.';
      toast('Image uploaded. Save the form to apply it.');
    } catch (err) {
      if (status) status.textContent = '';
      toast((err && err.message) || 'Upload failed.', 'err');
    } finally {
      if (btn.isConnected) { btn.disabled = false; btn.innerHTML = original; }
      fileInput.value = '';
    }
  }

  /* ----------------------------------------------------- generic form bits */
  function fieldValue(form, name) {
    const el = form.elements[name];
    return el ? String(el.value == null ? '' : el.value).trim() : '';
  }
  function fieldChecked(form, name) {
    const el = form.elements[name];
    return Boolean(el && el.checked);
  }
  function fieldNumber(form, name, fallback) {
    const raw = fieldValue(form, name);
    if (raw === '') return fallback == null ? 0 : fallback;
    const n = Number(raw);
    return isNaN(n) ? (fallback == null ? 0 : fallback) : n;
  }
  function nextSort(rows) {
    let max = 0;
    (rows || []).forEach((r) => { const n = Number(r.sort_order) || 0; if (n > max) max = n; });
    return max + 1;
  }
  function thumb(url) {
    url = String(url || '').trim();
    if (!url) return '<span class="adm-thumb-ph">' + icon('image') + '</span>';
    return '<img class="adm-thumb" src="' + esc(url) + '" alt="" loading="lazy" data-thumb>';
  }
  // Graceful fallback for broken thumbnails
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img && img.matches && img.matches('img[data-thumb]')) {
      const ph = document.createElement('span');
      ph.className = 'adm-thumb-ph';
      ph.innerHTML = icon('image');
      if (img.parentNode) img.parentNode.replaceChild(ph, img);
    }
  }, true);

  function switchHtml(opts) {
    const onLabel = opts.onLabel || 'Live';
    const offLabel = opts.offLabel || 'Draft';
    return (
      '<label class="adm-switch adm-published">' +
        '<input type="checkbox" data-toggle="' + esc(opts.field) + '" data-table="' + esc(opts.table) + '" data-id="' + esc(opts.id) + '" data-label-on="' + esc(onLabel) + '" data-label-off="' + esc(offLabel) + '"' + (opts.checked ? ' checked' : '') + ' aria-label="' + esc(opts.ariaLabel || ('Toggle ' + onLabel.toLowerCase())) + '">' +
        '<span class="adm-switch-track" aria-hidden="true"></span>' +
        '<span class="adm-switch-label">' + esc(opts.checked ? onLabel : offLabel) + '</span>' +
      '</label>'
    );
  }

  function countryOptions(selected) {
    const current = selected || '';
    const list = COUNTRIES.slice();
    if (current && list.indexOf(current) === -1) list.push(current);
    return '<option value="">— Select country —</option>' + list.map((c) => '<option value="' + esc(c) + '"' + (c === current ? ' selected' : '') + '>' + esc(c) + '</option>').join('');
  }

  /* ---------------------------------------------------------------- state -- */
  const state = {
    loaded: false,
    section: 'overview',
    lastRendered: null,
    data: { categories: [], listings: [], marketplace_categories: [], marketplace_items: [], pricing_plans: [], site_settings: [] },
    filters: {
      listings: { q: '', category: '', status: '' },
      marketplace: { q: '', category: '', status: '' }
    },
    media: [],
    mediaLoaded: false,
    mediaError: null
  };
  const TABLES = ['categories', 'listings', 'marketplace_categories', 'marketplace_items', 'pricing_plans', 'site_settings'];

  const SECTION_META = {
    overview: { title: 'Overview', sub: 'A snapshot of everything on Streets Billboard, with quick shortcuts.' },
    listings: { title: 'Business Listings', sub: 'Businesses shown on the home page and on the 12 category pages.' },
    marketplace: { title: 'Marketplace Items', sub: 'New and pre-loved items for sale on the Marketplace page.' },
    categories: { title: 'Categories', sub: 'Business categories (with hero content) and Marketplace categories.' },
    pricing: { title: 'Pricing Plans', sub: 'Plans shown in the “Choose Your Perfect Plan” section on the home page.' },
    content: { title: 'Site Content', sub: 'Hero headlines, section copy and calls to action across the public pages.' },
    media: { title: 'Media Library', sub: 'Images uploaded through the CMS.' }
  };
  const VALID_SECTIONS = Object.keys(SECTION_META);

  function currentSection() {
    const hash = String(location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return VALID_SECTIONS.indexOf(hash) !== -1 ? hash : 'overview';
  }

  async function loadAll() {
    const results = await Promise.all(TABLES.map((t) => S.db.list(t)));
    TABLES.forEach((t, i) => { state.data[t] = Array.isArray(results[i]) ? results[i] : []; });
    updateNavCounts();
  }
  async function loadMedia() {
    try {
      const list = await S.storage.listMedia();
      state.media = Array.isArray(list) ? list : [];
      state.mediaError = null;
    } catch (err) {
      state.media = [];
      state.mediaError = (err && err.message) || 'Could not load media.';
    }
    state.mediaLoaded = true;
    updateNavCounts();
  }
  function updateNavCounts() {
    const d = state.data;
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    set('adm-count-listings', d.listings.length);
    set('adm-count-items', d.marketplace_items.length);
    set('adm-count-categories', d.categories.length);
    set('adm-count-plans', d.pricing_plans.length);
    set('adm-count-content', d.site_settings.length);
    set('adm-count-media', state.mediaLoaded ? state.media.length : '–');
  }
  async function refreshAndRender() {
    try {
      await loadAll();
      S['public'].clearCache();
      renderSection();
    } catch (err) {
      toast((err && err.message) || 'Could not refresh data.', 'err');
    }
  }

  /* ------------------------------------------------------------ auth / boot */
  function setupLoginUI() {
    const live = S.adminMode === 'api';
    const modeEl = $('#adm-login-mode');
    const noticeEl = $('#adm-login-notice');
    const demoWrap = $('#adm-login-demo-wrap');
    const submit = $('#adm-login-submit');
    if (!modeEl || !noticeEl || !demoWrap || !submit) return;
    if (live) {
      modeEl.classList.add('live');
      modeEl.querySelector('span').textContent = 'Live · connected to backend';
      $('#adm-login-lead').textContent = 'Sign in with your Streets Billboard administrator account.';
      noticeEl.hidden = true;
      demoWrap.hidden = true;
      submit.textContent = 'Sign in';
    } else {
      modeEl.classList.remove('live');
      modeEl.querySelector('span').textContent = 'Demo mode · browser preview';
      $('#adm-login-lead').textContent = 'Sign in with the Streets Billboard administrator account.';
      noticeEl.innerHTML = icon('alert') + '<div><strong>Backend is not connected (demo mode)</strong>Sign in with the administrator e-mail and password. Changes are stored in this browser only. To go live, run the Node.js backend (<code>npm start</code>) or set <code>apiBase</code> in <code>assets/cms-config.js</code>.</div>';
      noticeEl.hidden = false;
      demoWrap.hidden = false;
      submit.textContent = 'Sign in to demo';
    }
  }

  function showLogin() {
    state.loaded = false;
    closeModal();
    if (confirmState) finishConfirm(false);
    if (appEl) appEl.hidden = true;
    if (loginEl) loginEl.hidden = false;
    if (appEl) appEl.classList.remove('nav-open');
    const menuBtn = $('#adm-menu-btn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    const err = $('#adm-login-error');
    if (err) { err.hidden = true; err.textContent = ''; }
    if (bootEl) bootEl.hidden = true;
    setTimeout(() => {
      const email = $('#adm-login-email');
      if (email && !email.value) email.focus();
    }, 60);
  }

  async function showApp() {
    const user = S.auth.getUser();
    if (!user) { showLogin(); return; }
    if (loginEl) loginEl.hidden = true;
    if (appEl) appEl.hidden = false;
    if (bootEl) bootEl.hidden = true;

    const email = user.email || 'streetsbillboardbw@gmail.com';
    $('#adm-user-email').textContent = email;
    $('#adm-user-email').title = email;
    $('#adm-user-avatar').textContent = email.slice(0, 1).toUpperCase();
    const live = S.adminMode === 'api';
    $('#adm-user-role').textContent = live ? 'Administrator' : 'Demo administrator';
    $('#adm-side-mode').classList.toggle('live', live);
    $('#adm-side-mode-title').textContent = live ? 'Live · connected' : 'Demo mode';
    $('#adm-side-mode-text').textContent = live ? 'Changes go live on the site' : 'Saved in this browser only';
    const pill = $('#adm-mode-pill');
    pill.className = 'adm-pill adm-topbar-hide ' + (live ? 'green' : 'amber');
    pill.innerHTML = '<i></i>' + (live ? 'Live' : 'Demo');

    if (!state.loaded) {
      contentEl.innerHTML =
        '<div class="adm-empty"><div class="adm-empty-icon">' + icon('refresh') + '</div>' +
        '<h4>Loading your content…</h4><p>Fetching listings, marketplace items, categories and settings.</p></div>';
      try {
        await Promise.all([loadAll(), loadMedia()]);
        state.loaded = true;
      } catch (err) {
        toast((err && err.message) || 'Could not load CMS data.', 'err');
        contentEl.innerHTML =
          '<div class="adm-empty"><div class="adm-empty-icon">' + icon('alert') + '</div>' +
          '<h4>Could not load content</h4><p>' + esc((err && err.message) || 'Unknown error') + '</p>' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="reload">' + icon('refresh') + ' Try again</button></div>';
        return;
      }
    }
    renderSection();
  }

  async function doLogin(email, password) {
    const errBox = $('#adm-login-error');
    const btn = $('#adm-login-submit');
    if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
    if (!email || !password) {
      if (errBox) { errBox.textContent = 'Enter your e-mail address and password.'; errBox.hidden = false; }
      return;
    }
    const original = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }
    try {
      await S.auth.signIn(email, password);
      const pw = $('#adm-login-password');
      if (pw) pw.value = '';
      await showApp();
    } catch (err) {
      if (errBox) { errBox.textContent = (err && err.message) || 'Sign in failed.'; errBox.hidden = false; }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = original; }
    }
  }

  /* -------------------------------------------------------------- routing -- */
  function setActiveNav(section) {
    $$('.adm-nav a').forEach((a) => {
      const active = a.dataset.nav === section;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const meta = SECTION_META[section] || SECTION_META.overview;
    $('#adm-page-title').textContent = meta.title;
    $('#adm-page-sub').textContent = meta.sub;
    document.title = meta.title + ' · Streets Billboard CMS';
  }

  function renderSection() {
    const section = currentSection();
    const changed = state.lastRendered !== section;
    state.section = section;
    state.lastRendered = section;
    setActiveNav(section);
    if (!state.loaded) return;
    if (section === 'overview') contentEl.innerHTML = renderOverview();
    else if (section === 'listings') { contentEl.innerHTML = renderListings(); applyRowFilters('listings'); }
    else if (section === 'marketplace') { contentEl.innerHTML = renderMarketplace(); applyRowFilters('marketplace'); }
    else if (section === 'categories') contentEl.innerHTML = renderCategories();
    else if (section === 'pricing') contentEl.innerHTML = renderPricing();
    else if (section === 'content') contentEl.innerHTML = renderContent();
    else if (section === 'media') renderMedia();
    if (changed) window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------- row filters ---- */
  function applyRowFilters(section) {
    const isListings = section === 'listings';
    const table = $(isListings ? '#adm-listings-table' : '#adm-marketplace-table');
    if (!table) return;
    const f = state.filters[section] || {};
    const q = String(f.q || '').trim().toLowerCase();
    const rows = $$('tbody tr[data-row-id]', table);
    let visible = 0;
    rows.forEach((tr) => {
      const ok = (!f.category || tr.dataset.category === f.category) &&
        (!f.status || tr.dataset.status === f.status) &&
        (!q || (tr.dataset.search || '').indexOf(q) !== -1);
      tr.hidden = !ok;
      if (ok) visible++;
    });
    const noRes = $(isListings ? '#adm-listings-noresults' : '#adm-marketplace-noresults');
    if (noRes) noRes.hidden = !(visible === 0 && rows.length > 0);
    const count = $(isListings ? '#adm-listings-count' : '#adm-marketplace-count');
    if (count) count.innerHTML = 'Showing <strong>' + visible + '</strong> of ' + rows.length;
  }

  function onFilterEvent(e) {
    const el = e.target.closest ? e.target.closest('[data-filter-input]') : null;
    if (!el) return;
    const parts = String(el.dataset.filterInput || '').split('.');
    const section = parts[0];
    const key = parts[1];
    if (!section || !key || !state.filters[section]) return;
    state.filters[section][key] = el.value;
    applyRowFilters(section);
  }

  function clearSectionFilters(section) {
    if (!state.filters[section]) return;
    Object.keys(state.filters[section]).forEach((k) => { state.filters[section][k] = ''; });
    renderSection();
  }

  /* ------------------------------------------------------------- toggles -- */
  async function handleToggle(el) {
    const table = el.dataset.table;
    const id = el.dataset.id;
    const field = el.dataset.toggle;
    if (!table || !id || !field) return;
    el.disabled = true;
    try {
      await S.db.update(table, id, { [field]: el.checked });
      const pk = table === 'categories' ? 'slug' : 'id';
      const row = (state.data[table] || []).find((r) => String(r[pk]) === String(id));
      if (row) row[field] = el.checked;
      const tr = el.closest('tr');
      if (tr) tr.classList.toggle('is-draft', !el.checked);
      const label = el.closest('.adm-published') ? el.closest('.adm-published').querySelector('.adm-switch-label') : null;
      if (label) label.textContent = el.checked ? (el.dataset.labelOn || 'Live') : (el.dataset.labelOff || 'Draft');
      S['public'].clearCache();
      const noun = table === 'listings' ? 'Listing' : table === 'marketplace_items' ? 'Item' : table === 'categories' ? 'Category' : 'Plan';
      toast(noun + (el.checked ? ' is now visible on the public site.' : ' is now hidden from the public site.'));
    } catch (err) {
      el.checked = !el.checked;
      toast((err && err.message) || 'Could not update. Please try again.', 'err');
    } finally {
      el.disabled = false;
    }
  }

  /* =========================================================================
   * OVERVIEW
   * ========================================================================= */
  function renderOverview() {
    const d = state.data;
    const user = S.auth.getUser() || {};
    const email = user.email || 'streetsbillboardbw@gmail.com';
    const rawName = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    const firstName = /^streetsbillboardbw$/i.test(rawName)
      ? 'Admin'
      : (rawName ? rawName.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Admin');
    const isDemo = S.adminMode !== 'api';

    const pubListings = d.listings.filter((l) => l.published !== false).length;
    const pubItems = d.marketplace_items.filter((i) => i.published !== false).length;
    const activePlans = d.pricing_plans.filter((p) => p.active !== false).length;
    const pubCats = d.categories.filter((c) => c.published !== false).length;
    const groups = new Set(d.site_settings.map((s) => s.group_name || 'General'));

    const recent = d.marketplace_items.slice().sort((a, b) => parseTime(b.posted_at) - parseTime(a.posted_at)).slice(0, 5);
    const catCounts = d.categories.map((c) => ({ name: c.name, count: d.listings.filter((l) => l.category_slug === c.slug).length })).sort((a, b) => b.count - a.count);
    const maxCount = Math.max.apply(null, [1].concat(catCounts.map((c) => c.count)));

    const stat = (href, iconName, value, label, sub) =>
      '<a class="adm-stat" href="' + href + '">' +
        '<div class="adm-stat-top"><span class="adm-stat-icon">' + icon(iconName) + '</span><span class="adm-stat-arrow">' + icon('arrowRight') + '</span></div>' +
        '<div class="adm-stat-value">' + value + '</div>' +
        '<div class="adm-stat-label">' + esc(label) + '</div>' +
        '<div class="adm-stat-sub">' + esc(sub) + '</div>' +
      '</a>';

    const recentRows = recent.length
      ? recent.map((it) =>
          '<button type="button" class="adm-recent-row" data-action="edit-item" data-id="' + esc(it.id) + '" style="width:100%;text-align:left;">' +
            thumb(it.image_url) +
            '<span class="adm-recent-meta"><strong>' + esc(it.title) + '</strong><span>' + esc(it.category || 'Uncategorised') + ' · ' + esc(it.city || it.country || '—') + ' · ' + esc(timeAgo(it.posted_at)) + '</span></span>' +
            '<span class="adm-recent-price">' + esc(fmtPrice(it.price)) + '</span>' +
          '</button>'
        ).join('')
      : '<div class="adm-empty"><p>No marketplace items yet.</p></div>';

    const bars = catCounts.length
      ? catCounts.map((c) =>
          '<div class="adm-bar-row">' +
            '<span title="' + esc(c.name) + '">' + esc(c.name) + '</span>' +
            '<span class="adm-bar-track"><span class="adm-bar-fill" style="display:block;width:' + Math.max(4, Math.round((c.count / maxCount) * 100)) + '%;"></span></span>' +
            '<strong>' + c.count + '</strong>' +
          '</div>'
        ).join('')
      : '<p class="adm-hint">No business categories yet.</p>';

    const draftListings = d.listings.length - pubListings;
    const draftItems = d.marketplace_items.length - pubItems;

    return (
      '<section class="adm-hero">' +
        '<div>' +
          '<span class="adm-hero-eyebrow">' + icon('zap') + ' CMS overview</span>' +
          '<h2>Welcome back, ' + esc(firstName) + '</h2>' +
          '<p>Everything on Streets Billboard is managed from here. You are signed in as <strong style="color:#fff;">' + esc(email) + '</strong>.</p>' +
        '</div>' +
        '<div class="adm-hero-actions">' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="add-listing">' + icon('plus') + ' New listing</button>' +
          '<button type="button" class="adm-btn adm-btn-ghost" data-action="add-item">' + icon('plus') + ' New marketplace item</button>' +
        '</div>' +
      '</section>' +

      (isDemo
        ? '<div class="adm-notice">' + icon('alert') +
            '<div class="adm-notice-content"><strong>Demo mode — changes stay in this browser.</strong> You are editing sample content saved in localStorage. To go live, start the Node.js + SQLite backend (<code>npm start</code>) or set <code>apiBase</code> in <code>assets/cms-config.js</code> to your server URL. Preview public pages with the demo content by adding <code>?cms=demo</code> to any page URL.</div>' +
            '<div class="adm-notice-actions"><button type="button" class="adm-btn adm-btn-danger-soft adm-btn-sm" data-action="reset-demo">' + icon('refresh') + ' Reset demo data</button></div>' +
          '</div>'
        : '') +

      '<div class="adm-stats">' +
        stat('#listings', 'listings', pubListings + ' <small>/ ' + d.listings.length + '</small>', 'Live listings', draftListings > 0 ? draftListings + ' draft' + (draftListings === 1 ? '' : 's') + ' hidden' : 'All published') +
        stat('#marketplace', 'tag', pubItems + ' <small>/ ' + d.marketplace_items.length + '</small>', 'Marketplace items', 'Across ' + d.marketplace_categories.length + ' categories') +
        stat('#categories', 'layers', String(d.categories.length), 'Business categories', pubCats + ' published') +
        stat('#pricing', 'card', String(activePlans), 'Active pricing plans', d.pricing_plans.length + ' plan' + (d.pricing_plans.length === 1 ? '' : 's') + ' in total') +
        stat('#content', 'file', String(d.site_settings.length), 'Editable content fields', 'In ' + groups.size + ' page group' + (groups.size === 1 ? '' : 's')) +
      '</div>' +

      '<div class="adm-overview-grid">' +
        '<div class="adm-card">' +
          '<div class="adm-card-head">' +
            '<div><h3>Recently posted marketplace items</h3><p>The newest items by posting date.</p></div>' +
            '<a class="adm-btn adm-btn-ghost adm-btn-sm" href="#marketplace">View all ' + icon('arrowRight') + '</a>' +
          '</div>' +
          '<div class="adm-recent">' + recentRows + '</div>' +
        '</div>' +
        '<div>' +
          '<div class="adm-card" style="margin-bottom:18px;">' +
            '<div class="adm-card-head">' +
              '<div><h3>Listings by category</h3><p>' + d.listings.length + ' listings assigned to categories.</p></div>' +
            '</div>' +
            '<div class="adm-card-body"><div class="adm-bars">' + bars + '</div></div>' +
          '</div>' +
          '<div class="adm-card">' +
            '<div class="adm-card-head"><div><h3>Shortcuts</h3><p>Jump straight to common tasks.</p></div></div>' +
            '<div class="adm-card-body" style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<a class="adm-btn adm-btn-ghost adm-btn-sm" href="#content">' + icon('file') + ' Edit page content</a>' +
              '<a class="adm-btn adm-btn-ghost adm-btn-sm" href="#categories">' + icon('layers') + ' Manage categories</a>' +
              '<a class="adm-btn adm-btn-ghost adm-btn-sm" href="#media">' + icon('image') + ' Media library</a>' +
              '<a class="adm-btn adm-btn-ghost adm-btn-sm" href="../marketplace.html" target="_blank" rel="noopener">' + icon('external') + ' Open marketplace</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* =========================================================================
   * BUSINESS LISTINGS
   * ========================================================================= */
  function renderListings() {
    const d = state.data;
    const cats = d.categories;
    const catName = (slug) => { const c = cats.find((x) => x.slug === slug); return c ? c.name : (slug || 'Uncategorised'); };
    const f = state.filters.listings;

    const rows = d.listings.map((l) => {
      const search = [l.name, l.slug, catName(l.category_slug), l.city, l.ward, l.country, l.short_desc, (l.tags || []).join(' ')].join(' ').toLowerCase();
      const flags = [];
      if (l.featured) flags.push('<span class="adm-pill orange"><i></i>Featured</span>');
      if (l.top_rated) flags.push('<span class="adm-pill blue"><i></i>Top rated</span>');
      if (!l.category_slug) flags.push('<span class="adm-pill red"><i></i>No category</span>');
      return (
        '<tr data-row-id="' + esc(l.id) + '" data-category="' + esc(l.category_slug || '') + '" data-status="' + (l.published !== false ? 'published' : 'draft') + '" data-search="' + esc(search) + '"' + (l.published !== false ? '' : ' class="is-draft"') + '>' +
          '<td><div class="adm-cell-main">' + thumb(l.image_url) +
            '<div class="adm-cell-title"><strong>' + esc(l.name) + '</strong><span>' + esc(l.slug) + '</span></div></div></td>' +
          '<td><span class="adm-pill">' + esc(catName(l.category_slug)) + '</span></td>' +
          '<td class="adm-hide-sm">' + esc(l.city || '—') + '<span class="adm-cell-sub">' + esc([l.ward, l.country].filter(Boolean).join(', ') || '—') + '</span></td>' +
          '<td class="adm-hide-md"><span class="adm-cell-strong">' + esc((Number(l.rating) || 0).toFixed(1)) + ' ★</span><span class="adm-cell-sub">' + (Number(l.reviews) || 0) + ' reviews</span></td>' +
          '<td class="adm-hide-md"><div class="adm-badges">' + (flags.length ? flags.join('') : '<span class="adm-hint">—</span>') + '</div></td>' +
          '<td>' + switchHtml({ table: 'listings', field: 'published', id: l.id, checked: l.published !== false, ariaLabel: 'Published: ' + l.name }) + '</td>' +
          '<td class="adm-col-actions"><div class="adm-row-actions">' +
            '<button type="button" class="adm-icon-btn orange" data-action="edit-listing" data-id="' + esc(l.id) + '" title="Edit listing" aria-label="Edit ' + esc(l.name) + '">' + icon('edit') + '</button>' +
            '<button type="button" class="adm-icon-btn danger" data-action="delete-listing" data-id="' + esc(l.id) + '" title="Delete listing" aria-label="Delete ' + esc(l.name) + '">' + icon('trash') + '</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join('');

    const catFilter = '<option value="">All categories</option>' + cats.map((c) => '<option value="' + esc(c.slug) + '"' + (f.category === c.slug ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
    const statusFilter = '<option value="">All statuses</option><option value="published"' + (f.status === 'published' ? ' selected' : '') + '>Published</option><option value="draft"' + (f.status === 'draft' ? ' selected' : '') + '>Draft</option>';

    return (
      '<div class="adm-section-head">' +
        '<div><h2>Business listings</h2><p>' + d.listings.length + ' listing' + (d.listings.length === 1 ? '' : 's') + ' in the directory. Published listings appear on the home page and on their category page.</p></div>' +
        '<div class="adm-section-actions">' +
          '<a class="adm-btn adm-btn-ghost" href="../home.html" target="_blank" rel="noopener">' + icon('external') + ' View home page</a>' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="add-listing">' + icon('plus') + ' Add listing</button>' +
        '</div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search">' + icon('search') + '<input type="search" placeholder="Search name, city, tag…" data-filter-input="listings.q" value="' + esc(f.q) + '" aria-label="Search listings"></div>' +
          '<select data-filter-input="listings.category" aria-label="Filter by category">' + catFilter + '</select>' +
          '<select data-filter-input="listings.status" aria-label="Filter by status">' + statusFilter + '</select>' +
          '<span class="adm-toolbar-count" id="adm-listings-count"></span>' +
        '</div>' +
        (d.listings.length
          ? '<div class="adm-table-wrap"><table class="adm-table" id="adm-listings-table">' +
              '<thead><tr><th>Business</th><th>Category</th><th class="adm-hide-sm">Location</th><th class="adm-hide-md">Rating</th><th class="adm-hide-md">Flags</th><th>Published</th><th class="adm-col-actions">Actions</th></tr></thead>' +
              '<tbody>' + rows +
                '<tr id="adm-listings-noresults" hidden><td colspan="7"><div class="adm-empty"><h4>No listings match your filters</h4><p>Try a different search term or clear the filters.</p><button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-action="clear-filters" data-section="listings">Clear filters</button></div></td></tr>' +
              '</tbody></table></div>'
          : '<div class="adm-empty"><div class="adm-empty-icon">' + icon('listings') + '</div><h4>No business listings yet</h4><p>Add your first listing and it will appear on the home page and on its category page — or reset the demo data from the Overview.</p><button type="button" class="adm-btn adm-btn-primary" data-action="add-listing">' + icon('plus') + ' Add your first listing</button></div>') +
      '</div>'
    );
  }

  function openListingForm(id) {
    const existing = id ? state.data.listings.find((l) => String(l.id) === String(id)) : null;
    if (id && !existing) { toast('That listing no longer exists.', 'err'); refreshAndRender(); return; }
    const cats = state.data.categories;
    const l = existing || {
      name: '', slug: '', category_slug: cats.length ? cats[0].slug : '', short_desc: '', badge: '', rating: 4.5, reviews: 0,
      tags: [], image_url: '', image_alt: '', address: '', country: 'Botswana', city: '', ward: '', phone: '', whatsapp: '',
      website: '', featured: false, top_rated: false, published: true, sort_order: nextSort(state.data.listings)
    };
    const catOptions = '<option value="">— No category —</option>' + cats.map((c) => '<option value="' + esc(c.slug) + '"' + (c.slug === (l.category_slug || '') ? ' selected' : '') + '>' + esc(c.name) + (c.published === false ? ' (draft)' : '') + '</option>').join('');

    const body =
      '<div class="adm-form-grid">' +
        '<div class="adm-field span-2"><label for="f_name">Business name <span class="adm-req">*</span></label><input type="text" id="f_name" name="name" value="' + esc(l.name) + '" placeholder="e.g. Kalahari Express Logistics" required></div>' +
        '<div class="adm-field"><label for="f_slug">Slug (URL ID)</label><input type="text" id="f_slug" name="slug" value="' + esc(l.slug) + '"' + (existing ? ' disabled' : '') + ' placeholder="kalahari-express-logistics" autocomplete="off" spellcheck="false"><span class="adm-hint">' + (existing ? 'Slug cannot be changed after creation.' : 'Auto-filled from the name. Lowercase letters, numbers and hyphens.') + '</span></div>' +
        '<div class="adm-field"><label for="f_category_slug">Category</label><select id="f_category_slug" name="category_slug">' + catOptions + '</select><span class="adm-hint">Determines which category page shows this listing.</span></div>' +
        '<div class="adm-field span-2"><label for="f_short_desc">Short description</label><textarea id="f_short_desc" name="short_desc" rows="2" placeholder="One line shown under the business name">' + esc(l.short_desc) + '</textarea></div>' +
        '<div class="adm-field"><label for="f_badge">Badge</label><input type="text" id="f_badge" name="badge" value="' + esc(l.badge) + '" placeholder="e.g. Featured" list="adm-badge-list"><datalist id="adm-badge-list"><option value="Featured"></option><option value="Verified"></option><option value="New"></option></datalist><span class="adm-hint">Leave blank for no badge.</span></div>' +
        '<div class="adm-field"><label for="f_tags">Tags</label><input type="text" id="f_tags" name="tags" value="' + esc((l.tags || []).join(', ')) + '" placeholder="e.g. Same-Day Courier, Freight"><span class="adm-hint">Comma separated; shown as small pills on the card.</span></div>' +
      '</div>' +
      '<fieldset class="adm-fieldset"><legend>Rating &amp; ordering</legend><div class="adm-form-grid-3">' +
        '<div class="adm-field"><label for="f_rating">Rating (0–5)</label><input type="number" id="f_rating" name="rating" min="0" max="5" step="0.1" value="' + esc(l.rating) + '"></div>' +
        '<div class="adm-field"><label for="f_reviews">Number of reviews</label><input type="number" id="f_reviews" name="reviews" min="0" step="1" value="' + esc(l.reviews) + '"></div>' +
        '<div class="adm-field"><label for="f_sort_order">Sort order</label><input type="number" id="f_sort_order" name="sort_order" step="1" value="' + esc(l.sort_order) + '"><span class="adm-hint">Lower numbers appear first.</span></div>' +
      '</div></fieldset>' +
      '<fieldset class="adm-fieldset"><legend>Image</legend><div class="adm-form-grid">' +
        '<div class="adm-field span-2"><label for="f_image_url">Listing image</label>' + uploadWidget({ name: 'image_url', value: l.image_url }) + '</div>' +
        '<div class="adm-field span-2"><label for="f_image_alt">Image alt text</label><input type="text" id="f_image_alt" name="image_alt" value="' + esc(l.image_alt) + '" placeholder="Describe the image for accessibility and SEO"><span class="adm-hint">Defaults to the business name if left blank.</span></div>' +
      '</div></fieldset>' +
      '<fieldset class="adm-fieldset"><legend>Location &amp; contact</legend><div class="adm-form-grid">' +
        '<div class="adm-field span-2"><label for="f_address">Street address</label><input type="text" id="f_address" name="address" value="' + esc(l.address) + '" placeholder="e.g. Plot 123, Industrial Road, Gaborone"></div>' +
        '<div class="adm-field"><label for="f_country">Country</label><select id="f_country" name="country">' + countryOptions(l.country) + '</select></div>' +
        '<div class="adm-field"><label for="f_city">City / place</label><input type="text" id="f_city" name="city" value="' + esc(l.city) + '" placeholder="e.g. Gaborone"><span class="adm-hint">Used by the hero location filter.</span></div>' +
        '<div class="adm-field"><label for="f_ward">Ward / area</label><input type="text" id="f_ward" name="ward" value="' + esc(l.ward) + '" placeholder="e.g. Industrial Road"></div>' +
        '<div class="adm-field"><label for="f_phone">Phone (tel: link)</label><input type="text" id="f_phone" name="phone" value="' + esc(l.phone) + '" placeholder="+267 71 234 567"></div>' +
        '<div class="adm-field"><label for="f_whatsapp">WhatsApp number</label><input type="text" id="f_whatsapp" name="whatsapp" value="' + esc(l.whatsapp) + '" placeholder="26771234567"><span class="adm-hint">Digits only with country code. Leave blank to hide the WhatsApp button.</span></div>' +
        '<div class="adm-field span-2"><label for="f_website">Website (optional)</label><input type="text" id="f_website" name="website" value="' + esc(l.website) + '" placeholder="https://example.com"><span class="adm-hint">Leave blank to hide the website button.</span></div>' +
      '</div></fieldset>' +
      '<div class="adm-field"><span class="adm-field-label">Visibility &amp; placement</span><div class="adm-checks">' +
        '<label class="adm-check"><input type="checkbox" name="published"' + (l.published !== false ? ' checked' : '') + '> Published (visible on the site)</label>' +
        '<label class="adm-check"><input type="checkbox" name="featured"' + (l.featured ? ' checked' : '') + '> Featured (shows a Featured badge)</label>' +
        '<label class="adm-check"><input type="checkbox" name="top_rated"' + (l.top_rated ? ' checked' : '') + '> Top rated (eligible for the home page grid)</label>' +
      '</div></div>';

    openModal({
      title: existing ? 'Edit listing' : 'Add business listing',
      subtitle: existing ? existing.name : 'Listings appear on the home page and on their category page.',
      size: 'wide',
      submitLabel: existing ? 'Save changes' : 'Create listing',
      note: 'Changes appear on the public site as soon as you save.',
      body: body,
      onOpen: function (form) {
        if (existing) return;
        const nameInput = form.elements.name;
        const slugInput = form.elements.slug;
        if (!nameInput || !slugInput) return;
        let slugTouched = false;
        slugInput.addEventListener('input', function () { slugTouched = true; });
        nameInput.addEventListener('input', function () {
          if (!slugTouched) slugInput.value = S.slugify(nameInput.value);
        });
      },
      onSubmit: async function (form) {
        const name = fieldValue(form, 'name');
        if (!name) throw new Error('Business name is required.');
        const slug = existing ? existing.slug : S.slugify(fieldValue(form, 'slug') || name);
        if (!slug) throw new Error('Enter a slug or a name that can be turned into one.');
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Slug can only contain lowercase letters, numbers and hyphens.');
        if (!existing && state.data.listings.some((l) => l.slug === slug)) throw new Error('A listing with that slug already exists.');
        const ratingRaw = fieldNumber(form, 'rating', 4.5);
        if (ratingRaw < 0 || ratingRaw > 5) throw new Error('Rating must be between 0 and 5.');
        const row = {
          slug: slug,
          name: name,
          category_slug: fieldValue(form, 'category_slug') || null,
          short_desc: fieldValue(form, 'short_desc'),
          badge: fieldValue(form, 'badge'),
          rating: Math.round(ratingRaw * 10) / 10,
          reviews: Math.max(0, Math.round(fieldNumber(form, 'reviews', 0))),
          tags: fieldValue(form, 'tags').split(',').map((s) => s.trim()).filter(Boolean),
          image_url: fieldValue(form, 'image_url'),
          image_alt: fieldValue(form, 'image_alt') || name,
          address: fieldValue(form, 'address'),
          country: fieldValue(form, 'country'),
          city: fieldValue(form, 'city'),
          ward: fieldValue(form, 'ward'),
          phone: fieldValue(form, 'phone'),
          whatsapp: fieldValue(form, 'whatsapp').replace(/[^\d]/g, ''),
          website: fieldValue(form, 'website'),
          featured: fieldChecked(form, 'featured'),
          top_rated: fieldChecked(form, 'top_rated'),
          published: fieldChecked(form, 'published'),
          sort_order: Math.round(fieldNumber(form, 'sort_order', 0))
        };
        if (existing) {
          await S.db.update('listings', existing.id, row);
          toast('Listing updated.');
        } else {
          row.id = S.uid();
          await S.db.create('listings', row);
          toast('Listing created.' + (row.published ? '' : ' Saved as a draft.'));
        }
        closeModal();
        await refreshAndRender();
      }
    });
  }

  async function deleteListing(id) {
    const item = state.data.listings.find((l) => String(l.id) === String(id));
    if (!item) return;
    const ok = await confirmDialog({
      title: 'Delete this listing?',
      text: '“' + item.name + '” will be permanently removed from the directory. This cannot be undone.',
      confirmLabel: 'Delete listing'
    });
    if (!ok) return;
    try {
      await S.db.remove('listings', id);
      toast('Listing deleted.');
      await refreshAndRender();
    } catch (err) {
      toast((err && err.message) || 'Could not delete the listing.', 'err');
    }
  }

  /* =========================================================================
   * MARKETPLACE ITEMS
   * ========================================================================= */
  function renderMarketplace() {
    const d = state.data;
    const f = state.filters.marketplace;
    const rows = d.marketplace_items.map((it) => {
      const search = [it.id, it.title, it.category, it.seller, it.city, it.ward, it.country, it.condition, it.badge].join(' ').toLowerCase();
      return (
        '<tr data-row-id="' + esc(it.id) + '" data-category="' + esc(it.category || '') + '" data-status="' + (it.published !== false ? 'published' : 'draft') + '" data-search="' + esc(search) + '"' + (it.published !== false ? '' : ' class="is-draft"') + '>' +
          '<td><div class="adm-cell-main">' + thumb(it.image_url) +
            '<div class="adm-cell-title"><strong>' + esc(it.title) + '</strong><span>' + esc(it.seller || 'Unknown seller') + ' · ' + esc(it.id) + '</span></div></div></td>' +
          '<td><span class="adm-pill">' + esc(it.category || 'Uncategorised') + '</span></td>' +
          '<td><span class="adm-cell-strong">' + esc(fmtPrice(it.price)) + '</span>' + (it.negotiable ? '<span class="adm-cell-sub">Negotiable</span>' : '') + '</td>' +
          '<td><span class="adm-pill ' + (it.condition === 'New' ? 'green' : '') + '">' + esc(it.condition || 'Used') + '</span>' + (it.badge ? ' <span class="adm-pill orange">' + esc(it.badge) + '</span>' : '') + '</td>' +
          '<td class="adm-hide-sm">' + esc(it.city || '—') + '<span class="adm-cell-sub">' + esc([it.ward, it.country].filter(Boolean).join(', ') || '—') + '</span></td>' +
          '<td class="adm-hide-md"><span class="adm-cell-strong" style="font-weight:600;font-size:13px;">' + esc(timeAgo(it.posted_at)) + '</span><span class="adm-cell-sub">' + esc(formatDate(it.posted_at)) + '</span></td>' +
          '<td>' + switchHtml({ table: 'marketplace_items', field: 'published', id: it.id, checked: it.published !== false, ariaLabel: 'Published: ' + it.title }) + '</td>' +
          '<td class="adm-col-actions"><div class="adm-row-actions">' +
            '<button type="button" class="adm-icon-btn orange" data-action="edit-item" data-id="' + esc(it.id) + '" title="Edit item" aria-label="Edit ' + esc(it.title) + '">' + icon('edit') + '</button>' +
            '<button type="button" class="adm-icon-btn danger" data-action="delete-item" data-id="' + esc(it.id) + '" title="Delete item" aria-label="Delete ' + esc(it.title) + '">' + icon('trash') + '</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join('');

    const catNames = d.marketplace_categories.map((c) => c.name);
    d.marketplace_items.forEach((it) => { if (it.category && catNames.indexOf(it.category) === -1) catNames.push(it.category); });
    const catFilter = '<option value="">All categories</option>' + catNames.map((n) => '<option value="' + esc(n) + '"' + (f.category === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
    const statusFilter = '<option value="">All statuses</option><option value="published"' + (f.status === 'published' ? ' selected' : '') + '>Published</option><option value="draft"' + (f.status === 'draft' ? ' selected' : '') + '>Draft</option>';

    return (
      '<div class="adm-section-head">' +
        '<div><h2>Marketplace items</h2><p>' + d.marketplace_items.length + ' item' + (d.marketplace_items.length === 1 ? '' : 's') + ' for sale. Published items appear on the Marketplace page with filters, search and the detail popup.</p></div>' +
        '<div class="adm-section-actions">' +
          '<a class="adm-btn adm-btn-ghost" href="../marketplace.html" target="_blank" rel="noopener">' + icon('external') + ' View marketplace</a>' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="add-item">' + icon('plus') + ' Add item</button>' +
        '</div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search">' + icon('search') + '<input type="search" placeholder="Search title, seller, city…" data-filter-input="marketplace.q" value="' + esc(f.q) + '" aria-label="Search marketplace items"></div>' +
          '<select data-filter-input="marketplace.category" aria-label="Filter by category">' + catFilter + '</select>' +
          '<select data-filter-input="marketplace.status" aria-label="Filter by status">' + statusFilter + '</select>' +
          '<span class="adm-toolbar-count" id="adm-marketplace-count"></span>' +
        '</div>' +
        (d.marketplace_items.length
          ? '<div class="adm-table-wrap"><table class="adm-table" id="adm-marketplace-table">' +
              '<thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Condition</th><th class="adm-hide-sm">Location</th><th class="adm-hide-md">Posted</th><th>Published</th><th class="adm-col-actions">Actions</th></tr></thead>' +
              '<tbody>' + rows +
                '<tr id="adm-marketplace-noresults" hidden><td colspan="8"><div class="adm-empty"><h4>No items match your filters</h4><p>Try a different search term or clear the filters.</p><button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-action="clear-filters" data-section="marketplace">Clear filters</button></div></td></tr>' +
              '</tbody></table></div>'
          : '<div class="adm-empty"><div class="adm-empty-icon">' + icon('tag') + '</div><h4>No marketplace items yet</h4><p>Add your first item for sale — it will appear on the Marketplace page right away.</p><button type="button" class="adm-btn adm-btn-primary" data-action="add-item">' + icon('plus') + ' Add your first item</button></div>') +
      '</div>'
    );
  }

  function openItemForm(id) {
    const existing = id ? state.data.marketplace_items.find((x) => String(x.id) === String(id)) : null;
    if (id && !existing) { toast('That marketplace item no longer exists.', 'err'); refreshAndRender(); return; }
    const cats = state.data.marketplace_categories;
    const it = existing || {
      id: '', title: '', category: cats.length ? cats[0].name : '', price: '', condition: 'Used', country: 'Botswana', city: '',
      ward: '', seller: '', badge: '', posted_at: new Date().toISOString(), negotiable: false, description: '',
      image_url: '', image_alt: '', published: true, sort_order: nextSort(state.data.marketplace_items)
    };
    const currentCat = it.category || '';
    const catNames = cats.map((c) => c.name);
    if (currentCat && catNames.indexOf(currentCat) === -1) catNames.push(currentCat);
    const catOptions = '<option value="">— No category —</option>' + catNames.map((n) => '<option value="' + esc(n) + '"' + (n === currentCat ? ' selected' : '') + '>' + esc(n) + '</option>').join('');

    const body =
      '<div class="adm-form-grid">' +
        '<div class="adm-field span-2"><label for="f_title">Item title <span class="adm-req">*</span></label><input type="text" id="f_title" name="title" value="' + esc(it.title) + '" placeholder="e.g. MacBook Air M1 13” (2020)" required></div>' +
        '<div class="adm-field"><label for="f_id">Item ID</label><input type="text" id="f_id" name="id" value="' + esc(it.id) + '"' + (existing ? ' disabled' : '') + ' placeholder="macbook-air-m1" autocomplete="off" spellcheck="false"><span class="adm-hint">' + (existing ? 'ID cannot be changed after creation.' : 'Auto-filled from the title. Lowercase letters, numbers and hyphens.') + '</span></div>' +
        '<div class="adm-field"><label for="f_category">Category</label><select id="f_category" name="category">' + catOptions + '</select><span class="adm-hint">Manage the list in Categories → Marketplace categories.</span></div>' +
        '<div class="adm-field"><label for="f_price">Price (P) <span class="adm-req">*</span></label><input type="number" id="f_price" name="price" min="0" step="1" value="' + esc(it.price) + '" placeholder="8500"><span class="adm-hint">Whole pula, no commas. Use 0 for free items.</span></div>' +
        '<div class="adm-field"><label for="f_condition">Condition</label><select id="f_condition" name="condition"><option value="Used"' + (it.condition !== 'New' ? ' selected' : '') + '>Used</option><option value="New"' + (it.condition === 'New' ? ' selected' : '') + '>New</option></select></div>' +
        '<div class="adm-field span-2"><label for="f_description">Description</label><textarea id="f_description" name="description" rows="4" placeholder="Condition details, what is included, reason for selling…">' + esc(it.description) + '</textarea></div>' +
        '<div class="adm-field"><label for="f_badge">Badge</label><input type="text" id="f_badge" name="badge" value="' + esc(it.badge) + '" placeholder="e.g. Featured" list="adm-badge-list-2"><datalist id="adm-badge-list-2"><option value="Featured"></option><option value="Hot deal"></option><option value="Negotiable"></option></datalist><span class="adm-hint">Leave blank for no badge.</span></div>' +
        '<div class="adm-field"><label for="f_posted_at">Posted date &amp; time</label><input type="datetime-local" id="f_posted_at" name="posted_at" value="' + esc(toLocalInput(it.posted_at)) + '"><span class="adm-hint">Used for the “3 hours ago” label and “Newest first” sorting.</span></div>' +
      '</div>' +
      '<fieldset class="adm-fieldset"><legend>Image</legend><div class="adm-form-grid">' +
        '<div class="adm-field span-2"><label for="f_image_url">Item photo</label>' + uploadWidget({ name: 'image_url', value: it.image_url, hint: 'Recommended 4:3 landscape image (e.g. 800×600). Uploads are stored on the server (max 5 MB) — demo mode keeps them in this browser (max 2 MB).' }) + '</div>' +
        '<div class="adm-field span-2"><label for="f_image_alt">Image alt text</label><input type="text" id="f_image_alt" name="image_alt" value="' + esc(it.image_alt) + '" placeholder="e.g. MacBook Air M1 for sale in Gaborone"><span class="adm-hint">Defaults to the title if left blank.</span></div>' +
      '</div></fieldset>' +
      '<fieldset class="adm-fieldset"><legend>Seller &amp; location</legend><div class="adm-form-grid">' +
        '<div class="adm-field"><label for="f_seller">Seller name</label><input type="text" id="f_seller" name="seller" value="' + esc(it.seller) + '" placeholder="e.g. Kefilwe Sithole"></div>' +
        '<div class="adm-field"><label for="f_country">Country</label><select id="f_country" name="country">' + countryOptions(it.country) + '</select></div>' +
        '<div class="adm-field"><label for="f_city">City / place</label><input type="text" id="f_city" name="city" value="' + esc(it.city) + '" placeholder="e.g. Gaborone"><span class="adm-hint">Used by the location filters.</span></div>' +
        '<div class="adm-field"><label for="f_ward">Ward / area</label><input type="text" id="f_ward" name="ward" value="' + esc(it.ward) + '" placeholder="e.g. Main Mall"></div>' +
      '</div></fieldset>' +
      '<div class="adm-form-grid">' +
        '<div class="adm-field"><label for="f_sort_order">Sort order</label><input type="number" id="f_sort_order" name="sort_order" step="1" value="' + esc(it.sort_order) + '"><span class="adm-hint">Lower numbers appear first in the default “Newest first” order.</span></div>' +
        '<div class="adm-field"><span class="adm-field-label">Options</span><div class="adm-checks" style="padding-top:8px;">' +
          '<label class="adm-check"><input type="checkbox" name="published"' + (it.published !== false ? ' checked' : '') + '> Published</label>' +
          '<label class="adm-check"><input type="checkbox" name="negotiable"' + (it.negotiable ? ' checked' : '') + '> Negotiable</label>' +
        '</div></div>' +
      '</div>';

    openModal({
      title: existing ? 'Edit marketplace item' : 'Add marketplace item',
      subtitle: existing ? existing.title : 'Items appear on the Marketplace page as soon as they are published.',
      size: 'wide',
      submitLabel: existing ? 'Save changes' : 'Create item',
      note: 'Changes appear on the public site as soon as you save.',
      body: body,
      onOpen: function (form) {
        if (existing) return;
        const titleInput = form.elements.title;
        const idInput = form.elements.id;
        if (!titleInput || !idInput) return;
        let idTouched = false;
        idInput.addEventListener('input', function () { idTouched = true; });
        titleInput.addEventListener('input', function () {
          if (!idTouched) idInput.value = S.slugify(titleInput.value);
        });
      },
      onSubmit: async function (form) {
        const title = fieldValue(form, 'title');
        if (!title) throw new Error('Item title is required.');
        const idVal = existing ? existing.id : (S.slugify(fieldValue(form, 'id') || title));
        if (!idVal) throw new Error('Enter an item ID or a title that can be turned into one.');
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(idVal)) throw new Error('Item ID can only contain lowercase letters, numbers and hyphens.');
        const priceRaw = fieldNumber(form, 'price', 0);
        if (priceRaw < 0) throw new Error('Price cannot be negative.');
        const city = fieldValue(form, 'city');
        const row = {
          id: idVal,
          title: title,
          category: fieldValue(form, 'category') || null,
          price: Math.round(priceRaw),
          condition: fieldValue(form, 'condition') === 'New' ? 'New' : 'Used',
          negotiable: fieldChecked(form, 'negotiable'),
          country: fieldValue(form, 'country'),
          city: city,
          ward: fieldValue(form, 'ward'),
          seller: fieldValue(form, 'seller'),
          badge: fieldValue(form, 'badge'),
          posted_at: fromLocalInput(fieldValue(form, 'posted_at')),
          description: fieldValue(form, 'description'),
          image_url: fieldValue(form, 'image_url'),
          image_alt: fieldValue(form, 'image_alt') || title + (city ? ' for sale in ' + city : ''),
          published: fieldChecked(form, 'published'),
          sort_order: Math.round(fieldNumber(form, 'sort_order', 0))
        };
        if (existing) {
          await S.db.update('marketplace_items', existing.id, row);
          toast('Marketplace item updated.');
        } else {
          await S.db.create('marketplace_items', row);
          toast('Marketplace item created.' + (row.published ? '' : ' Saved as a draft.'));
        }
        closeModal();
        await refreshAndRender();
      }
    });
  }

  async function deleteItem(id) {
    const item = state.data.marketplace_items.find((x) => String(x.id) === String(id));
    if (!item) return;
    const ok = await confirmDialog({
      title: 'Delete this marketplace item?',
      text: '“' + item.title + '” will be permanently removed from the Marketplace. This cannot be undone.',
      confirmLabel: 'Delete item'
    });
    if (!ok) return;
    try {
      await S.db.remove('marketplace_items', id);
      toast('Marketplace item deleted.');
      await refreshAndRender();
    } catch (err) {
      toast((err && err.message) || 'Could not delete the item.', 'err');
    }
  }

  /* =========================================================================
   * CATEGORIES (business categories + marketplace categories)
   * ========================================================================= */
  // Categories that have a hand-built page in /categories. Anything added later
  // is served by the generic /category.html?slug=<slug> page.
  const BUILTIN_CATEGORY_SLUGS = [
    'transport-logistics', 'food-restaurants', 'car-dealerships', 'building-hardware',
    'entertainment', 'tourism-hospitality', 'medical-pharmacies', 'professional-services',
    'home-services', 'retail-shopping', 'education-training', 'health-beauty'
  ];
  function categoryPageHref(slug) {
    return BUILTIN_CATEGORY_SLUGS.indexOf(slug) !== -1
      ? '../categories/' + slug + '.html'
      : '../category.html?slug=' + encodeURIComponent(slug);
  }

  function renderCategories() {
    const d = state.data;
    const catRows = d.categories.map((c) => {
      const count = d.listings.filter((l) => l.category_slug === c.slug).length;
      return (
        '<tr data-row-id="' + esc(c.slug) + '"' + (c.published === false ? ' class="is-draft"' : '') + '>' +
          '<td><div class="adm-cell-main">' +
            '<span class="adm-thumb adm-cat-icon" aria-hidden="true">' + (c.icon_svg || icon('layers')) + '</span>' +
            '<div class="adm-cell-title"><strong>' + esc(c.name) + '</strong><span>' + esc(c.slug) + '</span></div>' +
          '</div></td>' +
          '<td class="adm-hide-sm"><span class="adm-cell-sub" style="margin-top:0;max-width:230px;color:var(--ink-2);">' + esc(c.card_desc || '—') + '</span></td>' +
          '<td class="adm-hide-sm"><span class="adm-pill">' + esc(c.count_label || '—') + '</span></td>' +
          '<td class="adm-hide-md"><strong>' + count + '</strong> <span class="adm-hint">listing' + (count === 1 ? '' : 's') + '</span></td>' +
          '<td class="adm-hide-md"><a class="adm-pill blue" href="' + esc(categoryPageHref(c.slug)) + '" target="_blank" rel="noopener" title="Open category page">' + icon('external') + ' Page</a></td>' +
          '<td>' + switchHtml({ table: 'categories', field: 'published', id: c.slug, checked: c.published !== false, ariaLabel: 'Published: ' + c.name }) + '</td>' +
          '<td class="adm-col-actions"><div class="adm-row-actions">' +
            '<button type="button" class="adm-icon-btn orange" data-action="edit-category" data-id="' + esc(c.slug) + '" title="Edit category" aria-label="Edit ' + esc(c.name) + '">' + icon('edit') + '</button>' +
            '<button type="button" class="adm-icon-btn danger" data-action="delete-category" data-id="' + esc(c.slug) + '" title="Delete category" aria-label="Delete ' + esc(c.name) + '">' + icon('trash') + '</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join('');

    const mkCats = d.marketplace_categories.map((c) => {
      const count = d.marketplace_items.filter((it) => it.category === c.name).length;
      return (
        '<tr data-row-id="' + esc(c.name) + '">' +
          '<td><div class="adm-cell-title"><strong>' + esc(c.name) + '</strong><span>sort order ' + esc(c.sort_order || 0) + '</span></div></td>' +
          '<td><strong>' + count + '</strong> <span class="adm-hint">item' + (count === 1 ? '' : 's') + '</span></td>' +
          '<td class="adm-col-actions"><div class="adm-row-actions">' +
            '<button type="button" class="adm-icon-btn orange" data-action="edit-mkcat" data-id="' + esc(c.name) + '" title="Rename category" aria-label="Rename ' + esc(c.name) + '">' + icon('edit') + '</button>' +
            '<button type="button" class="adm-icon-btn danger" data-action="delete-mkcat" data-id="' + esc(c.name) + '" title="Delete category" aria-label="Delete ' + esc(c.name) + '">' + icon('trash') + '</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join('');

    const mkCatOptions = d.marketplace_categories.map((c) => '<option value="' + esc(c.name) + '"></option>').join('');

    return (
      '<div class="adm-section-head">' +
        '<div><h2>Categories</h2><p>Business categories power the home page grid and the 12 dedicated category pages. Marketplace categories power the filter chips on the Marketplace page.</p></div>' +
        '<div class="adm-section-actions">' +
          '<button type="button" class="adm-btn adm-btn-ghost" data-action="add-mkcat">' + icon('plus') + ' Marketplace category</button>' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="add-category">' + icon('plus') + ' Add business category</button>' +
        '</div>' +
      '</div>' +

      '<div class="adm-card" style="margin-bottom:22px;">' +
        '<div class="adm-card-head"><div><h3>Business categories</h3><p>' + d.categories.length + ' categor' + (d.categories.length === 1 ? 'y' : 'ies') + ' — the 12 built-in categories have dedicated pages under <code>categories/</code>; new categories get an automatic page at <code>category.html?slug=&lt;slug&gt;</code>.</p></div>' +
          '<span class="adm-pill">' + d.categories.filter((c) => c.published !== false).length + ' published</span></div>' +
        (d.categories.length
          ? '<div class="adm-table-wrap"><table class="adm-table" id="adm-categories-table">' +
              '<thead><tr><th>Category</th><th class="adm-hide-sm">Card description</th><th class="adm-hide-sm">Count label</th><th class="adm-hide-md">Listings</th><th class="adm-hide-md">Page</th><th>Published</th><th class="adm-col-actions">Actions</th></tr></thead>' +
              '<tbody>' + catRows + '</tbody></table></div>'
          : '<div class="adm-empty"><div class="adm-empty-icon">' + icon('layers') + '</div><h4>No business categories yet</h4><p>Add a category to group listings and create its dedicated page.</p><button type="button" class="adm-btn adm-btn-primary" data-action="add-category">' + icon('plus') + ' Add category</button></div>') +
      '</div>' +

      '<div class="adm-card">' +
        '<div class="adm-card-head"><div><h3>Marketplace categories</h3><p>Category chips shown at the top of the Marketplace page. Renaming a category updates its items automatically.</p></div>' +
          '<button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-action="add-mkcat">' + icon('plus') + ' Add category</button></div>' +
        (d.marketplace_categories.length
          ? '<div class="adm-table-wrap"><table class="adm-table" id="adm-mkcats-table" style="min-width:520px;">' +
              '<thead><tr><th>Category</th><th>Items</th><th class="adm-col-actions">Actions</th></tr></thead>' +
              '<tbody>' + mkCats + '</tbody></table></div>'
          : '<div class="adm-empty"><div class="adm-empty-icon">' + icon('tag') + '</div><h4>No marketplace categories yet</h4><p>Add categories like “Electronics &amp; Tech” or “Vehicles &amp; Parts”.</p><button type="button" class="adm-btn adm-btn-primary" data-action="add-mkcat">' + icon('plus') + ' Add category</button></div>') +
      '</div>' +
      '<datalist id="adm-mkcat-list">' + mkCatOptions + '</datalist>'
    );
  }

  function openCategoryForm(slug) {
    const existing = slug ? state.data.categories.find((c) => c.slug === slug) : null;
    if (slug && !existing) { toast('That category no longer exists.', 'err'); refreshAndRender(); return; }
    const c = existing || {
      slug: '', name: '', card_desc: '', count_label: '', icon_svg: '', hero_title: '', hero_sub: '', hero_image: '',
      sort_order: nextSort(state.data.categories), published: true
    };
    const listingCount = existing ? state.data.listings.filter((l) => l.category_slug === existing.slug).length : 0;

    const body =
      '<div class="adm-form-grid">' +
        '<div class="adm-field"><label for="f_name">Category name <span class="adm-req">*</span></label><input type="text" id="f_name" name="name" value="' + esc(c.name) + '" placeholder="e.g. Home &amp; Garden" required></div>' +
        '<div class="adm-field"><label for="f_slug">Slug (page URL)</label><input type="text" id="f_slug" name="slug" value="' + esc(c.slug) + '"' + (existing ? ' disabled' : '') + ' placeholder="home-garden" autocomplete="off" spellcheck="false"><span class="adm-hint">' + (existing ? 'Changing the slug would break the existing category page link.' : 'Auto-filled from the name. New categories get an automatic page at category.html?slug=&lt;slug&gt;.') + '</span></div>' +
        '<div class="adm-field span-2"><label for="f_card_desc">Card description</label><input type="text" id="f_card_desc" name="card_desc" value="' + esc(c.card_desc) + '" placeholder="Short line shown on the category card"><span class="adm-hint">Shown on the home page and “All Categories” cards.</span></div>' +
        '<div class="adm-field"><label for="f_count_label">Count label</label><input type="text" id="f_count_label" name="count_label" value="' + esc(c.count_label) + '" placeholder="e.g. 245 listings"><span class="adm-hint">The small pill on the category card.</span></div>' +
        '<div class="adm-field"><label for="f_sort_order">Sort order</label><input type="number" id="f_sort_order" name="sort_order" step="1" value="' + esc(c.sort_order) + '"><span class="adm-hint">Lower numbers appear first.</span></div>' +
      '</div>' +
      '<fieldset class="adm-fieldset"><legend>Category page hero</legend><div class="adm-form-grid">' +
        '<div class="adm-field span-2"><label for="f_hero_title">Hero headline</label><input type="text" id="f_hero_title" name="hero_title" value="' + esc(c.hero_title) + '" placeholder="Move With &lt;span class=&quot;accent&quot;&gt;Confidence&lt;/span&gt;"><span class="adm-hint">HTML is allowed — wrap words to highlight in <code>&lt;span class="accent"&gt;…&lt;/span&gt;</code>.</span></div>' +
        '<div class="adm-field span-2"><label for="f_hero_sub">Hero subtext</label><textarea id="f_hero_sub" name="hero_sub" rows="2" placeholder="One or two sentences under the headline">' + esc(c.hero_sub) + '</textarea></div>' +
        '<div class="adm-field span-2"><label for="f_hero_image">Hero image</label>' + uploadWidget({ name: 'hero_image', value: c.hero_image, hint: 'Wide landscape image (e.g. 1920×1080). Uploads are stored on the server (max 5 MB) — demo mode keeps them in this browser (max 2 MB).' }) + '</div>' +
      '</div></fieldset>' +
      '<fieldset class="adm-fieldset"><legend>Icon</legend>' +
        '<div class="adm-field"><label for="f_icon_svg">Icon SVG markup</label><textarea id="f_icon_svg" name="icon_svg" class="adm-code" rows="4" placeholder="&lt;svg viewBox=&quot;0 0 24 24&quot; …&gt;…&lt;/svg&gt;">' + esc(c.icon_svg) + '</textarea><span class="adm-hint">Inline SVG from the site icon set. Leave untouched to keep the current icon.</span></div>' +
      '</fieldset>' +
      '<div class="adm-field"><span class="adm-field-label">Visibility</span><div class="adm-checks">' +
        '<label class="adm-check"><input type="checkbox" name="published"' + (c.published !== false ? ' checked' : '') + '> Published (visible on the home page, All Categories and category nav)</label>' +
      '</div></div>';

    openModal({
      title: existing ? 'Edit category' : 'Add business category',
      subtitle: existing ? existing.name + (listingCount ? ' · ' + listingCount + ' listing' + (listingCount === 1 ? '' : 's') : '') : 'Group listings and give them a dedicated page.',
      size: 'wide',
      submitLabel: existing ? 'Save changes' : 'Create category',
      note: 'Changes appear on the public site as soon as you save.',
      body: body,
      onOpen: function (form) {
        if (existing) return;
        const nameInput = form.elements.name;
        const slugInput = form.elements.slug;
        if (!nameInput || !slugInput) return;
        let touched = false;
        slugInput.addEventListener('input', function () { touched = true; });
        nameInput.addEventListener('input', function () {
          if (!touched) slugInput.value = S.slugify(nameInput.value);
        });
      },
      onSubmit: async function (form) {
        const name = fieldValue(form, 'name');
        if (!name) throw new Error('Category name is required.');
        const newSlug = existing ? existing.slug : S.slugify(fieldValue(form, 'slug') || name);
        if (!newSlug) throw new Error('Enter a slug or a name that can be turned into one.');
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(newSlug)) throw new Error('Slug can only contain lowercase letters, numbers and hyphens.');
        if (!existing && state.data.categories.some((x) => x.slug === newSlug)) throw new Error('A category with that slug already exists.');
        const row = {
          slug: newSlug,
          name: name,
          card_desc: fieldValue(form, 'card_desc'),
          count_label: fieldValue(form, 'count_label'),
          icon_svg: form.elements.icon_svg ? String(form.elements.icon_svg.value || '').trim() : '',
          hero_title: fieldValue(form, 'hero_title'),
          hero_sub: fieldValue(form, 'hero_sub'),
          hero_image: fieldValue(form, 'hero_image'),
          sort_order: Math.round(fieldNumber(form, 'sort_order', 0)),
          published: fieldChecked(form, 'published')
        };
        if (existing) {
          await S.db.update('categories', existing.slug, row);
          toast('Category updated.');
        } else {
          await S.db.create('categories', row);
          toast('Category created.');
        }
        closeModal();
        await refreshAndRender();
      }
    });
  }

  async function deleteCategory(slug) {
    const cat = state.data.categories.find((c) => c.slug === slug);
    if (!cat) return;
    const count = state.data.listings.filter((l) => l.category_slug === slug).length;
    const ok = await confirmDialog({
      title: 'Delete this category?',
      text: '“' + cat.name + '” will be removed from the category grid' +
        (count ? '. Its ' + count + ' listing' + (count === 1 ? '' : 's') + ' will be kept but moved to “No category” (you can reassign them first).' : '.') +
        (BUILTIN_CATEGORY_SLUGS.indexOf(cat.slug) !== -1
          ? ' The static page file categories/' + cat.slug + '.html is not deleted from the site files.'
          : ' Its generated page (category.html?slug=' + cat.slug + ') will show “Category not found”.'),
      confirmLabel: 'Delete category'
    });
    if (!ok) return;
    try {
      if (S.adminMode !== 'api' && count) {
        const affected = state.data.listings.filter((l) => l.category_slug === slug);
        for (const l of affected) {
          await S.db.update('listings', l.id, { category_slug: null });
        }
      }
      await S.db.remove('categories', slug);
      toast('Category deleted.' + (count ? ' ' + count + ' listing' + (count === 1 ? '' : 's') + ' moved to “No category”.' : ''));
      await refreshAndRender();
    } catch (err) {
      toast((err && err.message) || 'Could not delete the category.', 'err');
    }
  }

  function openMarketplaceCategoryForm(name) {
    const existing = name ? state.data.marketplace_categories.find((c) => c.name === name) : null;
    if (name && !existing) { toast('That marketplace category no longer exists.', 'err'); refreshAndRender(); return; }
    const count = existing ? state.data.marketplace_items.filter((it) => it.category === existing.name).length : 0;

    const body =
      '<div class="adm-field">' +
        '<label for="f_mkcat_name">Category name <span class="adm-req">*</span></label>' +
        '<input type="text" id="f_mkcat_name" name="name" value="' + esc(existing ? existing.name : '') + '" placeholder="e.g. Sports &amp; Outdoors" list="adm-mkcat-list" autocomplete="off" required>' +
        '<span class="adm-hint">' + (existing
          ? 'Renaming updates ' + count + ' item' + (count === 1 ? '' : 's') + ' assigned to this category.'
          : 'Shown as a filter chip on the Marketplace page, in sort order.') + '</span>' +
      '</div>' +
      (!existing
        ? '<div class="adm-field"><label for="f_mkcat_order">Sort order</label><input type="number" id="f_mkcat_order" name="sort_order" step="1" value="' + nextSort(state.data.marketplace_categories) + '"><span class="adm-hint">Lower numbers appear first in the chip row.</span></div>'
        : '');

    openModal({
      title: existing ? 'Rename marketplace category' : 'Add marketplace category',
      subtitle: existing ? existing.name : 'Create a new category chip for Marketplace items.',
      size: 'narrow',
      submitLabel: existing ? 'Rename category' : 'Add category',
      body: body,
      onSubmit: async function (form) {
        const value = fieldValue(form, 'name');
        if (!value) throw new Error('Category name is required.');
        if (existing) {
          if (value === existing.name) { closeModal(); return; }
          if (state.data.marketplace_categories.some((c) => c.name === value)) throw new Error('A category called “' + value + '” already exists.');
          await S.db.renameMarketplaceCategory(existing.name, value);
          toast('Category renamed. Items were updated automatically.');
        } else {
          if (state.data.marketplace_categories.some((c) => c.name === value)) throw new Error('A category called “' + value + '” already exists.');
          await S.db.create('marketplace_categories', { name: value, sort_order: Math.round(fieldNumber(form, 'sort_order', 0)) });
          toast('Marketplace category added.');
        }
        closeModal();
        await refreshAndRender();
      }
    });
  }

  async function deleteMarketplaceCategory(name) {
    const cat = state.data.marketplace_categories.find((c) => c.name === name);
    if (!cat) return;
    const count = state.data.marketplace_items.filter((it) => it.category === name).length;
    const ok = await confirmDialog({
      title: 'Delete this marketplace category?',
      text: '“' + cat.name + '” will be removed from the Marketplace filter chips' +
        (count ? '. Its ' + count + ' item' + (count === 1 ? '' : 's') + ' will be kept but left uncategorised.' : '.'),
      confirmLabel: 'Delete category'
    });
    if (!ok) return;
    try {
      await S.db.deleteMarketplaceCategory(name);
      toast('Marketplace category deleted.' + (count ? ' ' + count + ' item' + (count === 1 ? '' : 's') + ' are now uncategorised.' : ''));
      await refreshAndRender();
    } catch (err) {
      toast((err && err.message) || 'Could not delete the category.', 'err');
    }
  }

  /* =========================================================================
   * PRICING PLANS
   * ========================================================================= */
  function renderPricing() {
    const plans = state.data.pricing_plans;
    const rows = plans.map((p) => (
      '<tr data-row-id="' + esc(p.id) + '"' + (p.active === false ? ' class="is-draft"' : '') + '>' +
        '<td><div class="adm-cell-title"><strong>' + esc(p.name) + '</strong><span>ID: ' + esc(p.id) + ' · order ' + esc(p.sort_order || 0) + '</span></div></td>' +
        '<td class="adm-hide-sm"><span class="adm-cell-sub" style="margin-top:0;max-width:250px;color:var(--ink-2);">' + esc(p.description || '—') + '</span></td>' +
        '<td><span class="adm-cell-strong">' + esc(fmtPrice(p.monthly_price)) + '</span><span class="adm-cell-sub">per month</span></td>' +
        '<td><span class="adm-cell-strong">' + esc(fmtPrice(p.annual_price)) + '</span><span class="adm-cell-sub">per year</span></td>' +
        '<td class="adm-hide-md"><span class="adm-pill">' + ((p.features || []).length) + ' feature' + (((p.features || []).length) === 1 ? '' : 's') + '</span>' + (p.popular ? ' <span class="adm-pill orange"><i></i>Popular</span>' : '') + '</td>' +
        '<td>' + switchHtml({ table: 'pricing_plans', field: 'active', id: p.id, checked: p.active !== false, onLabel: 'Active', offLabel: 'Hidden', ariaLabel: 'Active: ' + p.name }) + '</td>' +
        '<td class="adm-col-actions"><div class="adm-row-actions">' +
          '<button type="button" class="adm-icon-btn orange" data-action="edit-plan" data-id="' + esc(p.id) + '" title="Edit plan" aria-label="Edit ' + esc(p.name) + '">' + icon('edit') + '</button>' +
          '<button type="button" class="adm-icon-btn danger" data-action="delete-plan" data-id="' + esc(p.id) + '" title="Delete plan" aria-label="Delete ' + esc(p.name) + '">' + icon('trash') + '</button>' +
        '</div></td>' +
      '</tr>'
    )).join('');

    return (
      '<div class="adm-section-head">' +
        '<div><h2>Pricing plans</h2><p>' + plans.length + ' plan' + (plans.length === 1 ? '' : 's') + ' on the home page pricing section. Prices are in Botswana pula (P) and the monthly/annual toggle reads both columns.</p></div>' +
        '<div class="adm-section-actions">' +
          '<a class="adm-btn adm-btn-ghost" href="../home.html#pricing" target="_blank" rel="noopener">' + icon('external') + ' View pricing section</a>' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="add-plan">' + icon('plus') + ' Add plan</button>' +
        '</div>' +
      '</div>' +
      '<div class="adm-card">' +
        (plans.length
          ? '<div class="adm-table-wrap"><table class="adm-table" id="adm-plans-table">' +
              '<thead><tr><th>Plan</th><th class="adm-hide-sm">Description</th><th>Monthly</th><th>Annual</th><th class="adm-hide-md">Features</th><th>Visible</th><th class="adm-col-actions">Actions</th></tr></thead>' +
              '<tbody>' + rows + '</tbody></table></div>'
          : '<div class="adm-empty"><div class="adm-empty-icon">' + icon('card') + '</div><h4>No pricing plans yet</h4><p>Add a plan to show it in the pricing grid on the home page.</p><button type="button" class="adm-btn adm-btn-primary" data-action="add-plan">' + icon('plus') + ' Add plan</button></div>') +
      '</div>' +
      '<div class="adm-notice info" style="margin-top:20px;">' + icon('info') +
        '<div class="adm-notice-content"><strong>Tip:</strong> The annual toggle note (“1 month free”) is editable under <a href="#content" style="text-decoration:underline;font-weight:600;">Site Content → Home → Annual billing note</a>.</div>' +
      '</div>'
    );
  }

  function openPlanForm(id) {
    const existing = id ? state.data.pricing_plans.find((p) => p.id === id) : null;
    if (id && !existing) { toast('That pricing plan no longer exists.', 'err'); refreshAndRender(); return; }
    const p = existing || {
      id: '', name: '', description: '', monthly_price: '', annual_price: '', features: [], popular: false,
      cta_label: 'Get Started', cta_whatsapp_text: '', active: true, sort_order: nextSort(state.data.pricing_plans)
    };

    const body =
      '<div class="adm-form-grid">' +
        '<div class="adm-field"><label for="f_name">Plan name <span class="adm-req">*</span></label><input type="text" id="f_name" name="name" value="' + esc(p.name) + '" placeholder="e.g. Professional" required></div>' +
        '<div class="adm-field"><label for="f_id">Plan ID</label><input type="text" id="f_id" name="id" value="' + esc(p.id) + '"' + (existing ? ' disabled' : '') + ' placeholder="professional" autocomplete="off" spellcheck="false"><span class="adm-hint">' + (existing ? 'ID cannot be changed after creation.' : 'Auto-filled from the name. Lowercase letters, numbers and hyphens.') + '</span></div>' +
        '<div class="adm-field span-2"><label for="f_description">Short description</label><textarea id="f_description" name="description" rows="2" placeholder="One line under the plan name">' + esc(p.description) + '</textarea></div>' +
        '<div class="adm-field"><label for="f_monthly_price">Monthly price (P) <span class="adm-req">*</span></label><input type="number" id="f_monthly_price" name="monthly_price" min="0" step="1" value="' + esc(p.monthly_price) + '" placeholder="799"><span class="adm-hint">Whole pula per month. Shown as P799 with a “/month” suffix.</span></div>' +
        '<div class="adm-field"><label for="f_annual_price">Annual price (P) <span class="adm-req">*</span></label><input type="number" id="f_annual_price" name="annual_price" min="0" step="1" value="' + esc(p.annual_price) + '" placeholder="8789"><span class="adm-hint">Whole pula charged once per year. Shown when the Annual toggle is on.</span></div>' +
        '<div class="adm-field span-2"><label for="f_features">Features (one per line)</label><textarea id="f_features" name="features" rows="6" placeholder="Premium business listing&#10;Priority placement in search results&#10;Unlimited photos">' + esc((p.features || []).join('\n')) + '</textarea><span class="adm-hint">Each line becomes a tick item in the plan card.</span></div>' +
      '</div>' +
      '<fieldset class="adm-fieldset"><legend>Call to action</legend><div class="adm-form-grid">' +
        '<div class="adm-field"><label for="f_cta_label">Button label</label><input type="text" id="f_cta_label" name="cta_label" value="' + esc(p.cta_label) + '" placeholder="Get Started"></div>' +
        '<div class="adm-field"><label for="f_sort_order">Sort order</label><input type="number" id="f_sort_order" name="sort_order" step="1" value="' + esc(p.sort_order) + '"><span class="adm-hint">Lower numbers appear first (left).</span></div>' +
        '<div class="adm-field span-2"><label for="f_cta_whatsapp_text">WhatsApp enquiry message</label><textarea id="f_cta_whatsapp_text" name="cta_whatsapp_text" rows="2" placeholder="Hi, I&rsquo;d like to enquire about the Professional package (P799/month) on Streets Billboard.">' + esc(p.cta_whatsapp_text) + '</textarea><span class="adm-hint">Pre-filled message used when the plan button opens WhatsApp (+267 76500720).</span></div>' +
      '</div></fieldset>' +
      '<div class="adm-field"><span class="adm-field-label">Options</span><div class="adm-checks">' +
        '<label class="adm-check"><input type="checkbox" name="active"' + (p.active !== false ? ' checked' : '') + '> Visible on the pricing section</label>' +
        '<label class="adm-check"><input type="checkbox" name="popular"' + (p.popular ? ' checked' : '') + '> Mark as “Most Popular”</label>' +
      '</div></div>';

    openModal({
      title: existing ? 'Edit pricing plan' : 'Add pricing plan',
      subtitle: existing ? existing.name + ' — ' + fmtPrice(existing.monthly_price) + '/month' : 'Plans appear in the home page pricing grid.',
      size: 'wide',
      submitLabel: existing ? 'Save changes' : 'Create plan',
      note: 'Changes appear on the public site as soon as you save.',
      body: body,
      onOpen: function (form) {
        if (existing) return;
        const nameInput = form.elements.name;
        const idInput = form.elements.id;
        if (!nameInput || !idInput) return;
        let touched = false;
        idInput.addEventListener('input', function () { touched = true; });
        nameInput.addEventListener('input', function () {
          if (!touched) idInput.value = S.slugify(nameInput.value);
        });
      },
      onSubmit: async function (form) {
        const name = fieldValue(form, 'name');
        if (!name) throw new Error('Plan name is required.');
        const newId = existing ? existing.id : S.slugify(fieldValue(form, 'id') || name);
        if (!newId) throw new Error('Enter a plan ID or a name that can be turned into one.');
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(newId)) throw new Error('Plan ID can only contain lowercase letters, numbers and hyphens.');
        if (!existing && state.data.pricing_plans.some((x) => x.id === newId)) throw new Error('A plan with that ID already exists.');
        const monthly = fieldNumber(form, 'monthly_price', 0);
        const annual = fieldNumber(form, 'annual_price', 0);
        if (monthly < 0 || annual < 0) throw new Error('Prices cannot be negative.');
        const features = form.elements.features ? String(form.elements.features.value || '').split('\n').map((s) => s.trim()).filter(Boolean) : [];
        const row = {
          id: newId,
          name: name,
          description: fieldValue(form, 'description'),
          monthly_price: Math.round(monthly),
          annual_price: Math.round(annual),
          features: features,
          popular: fieldChecked(form, 'popular'),
          cta_label: fieldValue(form, 'cta_label') || 'Get Started',
          cta_whatsapp_text: fieldValue(form, 'cta_whatsapp_text'),
          active: fieldChecked(form, 'active'),
          sort_order: Math.round(fieldNumber(form, 'sort_order', 0))
        };
        if (existing) {
          await S.db.update('pricing_plans', existing.id, row);
          toast('Pricing plan updated.');
        } else {
          await S.db.create('pricing_plans', row);
          toast('Pricing plan created.');
        }
        closeModal();
        await refreshAndRender();
      }
    });
  }

  async function deletePlan(id) {
    const plan = state.data.pricing_plans.find((p) => p.id === id);
    if (!plan) return;
    const ok = await confirmDialog({
      title: 'Delete this pricing plan?',
      text: '“' + plan.name + '” will be removed from the pricing section on the home page. This cannot be undone.',
      confirmLabel: 'Delete plan'
    });
    if (!ok) return;
    try {
      await S.db.remove('pricing_plans', id);
      toast('Pricing plan deleted.');
      await refreshAndRender();
    } catch (err) {
      toast((err && err.message) || 'Could not delete the plan.', 'err');
    }
  }

  /* =========================================================================
   * SITE CONTENT
   * ========================================================================= */
  const GROUP_META = {
    Home: { desc: 'Hero headline, section labels and headings, pricing toggle note and the home CTA.', href: '../home.html' },
    Marketplace: { desc: 'Hero and sell band copy on the Marketplace page.', href: '../marketplace.html' },
    'How It Works': { desc: 'Intro copy on the How It Works page.', href: '../how-it-works.html' }
  };

  function contentFieldHtml(s) {
    const key = s.key;
    const label = s.label || key;
    const type = s.field_type || 'text';
    const value = String(s.value == null ? '' : s.value);
    const isWide = type === 'textarea' || type === 'html';
    let control;
    if (type === 'textarea' || type === 'html') {
      control = '<textarea id="s_' + esc(key) + '" data-setting-key="' + esc(key) + '" rows="' + (type === 'html' ? 3 : 2) + '"' + (type === 'html' ? ' class="adm-code"' : '') + '>' + esc(value) + '</textarea>';
    } else {
      control = '<input type="' + (type === 'url' ? 'url' : 'text') + '" id="s_' + esc(key) + '" data-setting-key="' + esc(key) + '" value="' + esc(value) + '" autocomplete="off">';
    }
    return (
      '<div class="adm-field' + (isWide ? ' span-2' : '') + '">' +
        '<label for="s_' + esc(key) + '">' + esc(label) + ' <span class="adm-content-key">' + esc(key) + '</span></label>' +
        control +
        (type === 'html' ? '<span class="adm-hint">HTML allowed — e.g. &lt;span class="accent"&gt;…&lt;/span&gt; or &lt;br&gt;.</span>' : '') +
      '</div>'
    );
  }

  function renderContent() {
    const rows = state.data.site_settings.slice();
    const groups = [];
    const map = new Map();
    rows.forEach((s) => {
      const name = s.group_name || 'General';
      if (!map.has(name)) { const g = { name: name, items: [] }; map.set(name, g); groups.push(g); }
      map.get(name).items.push(s);
    });

    const cards = groups.map((g) => {
      const meta = GROUP_META[g.name] || { desc: 'Text fields used on the public site.' };
      const fields = g.items.map(contentFieldHtml).join('');
      const wide = g.items.some((s) => { const t = s.field_type || 'text'; return t === 'textarea' || t === 'html'; });
      return (
        '<form class="adm-card adm-content-group" data-content-form="' + esc(g.name) + '">' +
          '<div class="adm-card-head">' +
            '<div><h3>' + esc(g.name) + '</h3><p>' + esc(meta.desc) + '</p></div>' +
            (meta.href ? '<a class="adm-btn adm-btn-ghost adm-btn-sm" href="' + esc(meta.href) + '" target="_blank" rel="noopener">' + icon('external') + ' Open page</a>' : '') +
          '</div>' +
          '<div class="adm-card-body"><div class="adm-form-grid' + (wide ? ' has-wide' : '') + '">' + fields + '</div></div>' +
          '<div class="adm-content-save">' +
            '<span>' + g.items.length + ' field' + (g.items.length === 1 ? '' : 's') + ' · leave a field empty to hide that text where supported</span>' +
            '<button type="submit" class="adm-btn adm-btn-primary">' + icon('check') + ' Save ' + esc(g.name) + ' content</button>' +
          '</div>' +
        '</form>'
      );
    }).join('');

    return (
      '<div class="adm-section-head">' +
        '<div><h2>Site content</h2><p>Edit the words on the public pages without touching code. Save a group and the matching page shows the new copy on the next load.</p></div>' +
        '<div class="adm-section-actions">' +
          '<a class="adm-btn adm-btn-ghost" href="../home.html" target="_blank" rel="noopener">' + icon('external') + ' View home page</a>' +
        '</div>' +
      '</div>' +
      (groups.length
        ? cards
        : '<div class="adm-card"><div class="adm-empty"><div class="adm-empty-icon">' + icon('file') + '</div><h4>No editable content yet</h4><p>Run <code>npm run seed</code> on the server to load the default page content, or reset the demo data from the Overview.</p></div></div>') +
      (S.adminMode !== 'api'
        ? '<div class="adm-notice" style="margin-top:4px;">' + icon('alert') +
            '<div class="adm-notice-content"><strong>Previewing content changes:</strong> in demo mode, add <code>?cms=demo</code> to any public page URL (e.g. <code>home.html?cms=demo</code>) to see your edits. Once the backend is connected, changes appear for every visitor automatically.</div>' +
          '</div>'
        : '')
    );
  }

  async function saveContentGroup(form) {
    const groupName = form.dataset.contentForm;
    const inputs = $$('[data-setting-key]', form);
    const changed = [];
    inputs.forEach((input) => {
      const key = input.dataset.settingKey;
      const row = state.data.site_settings.find((s) => s.key === key);
      if (!row) return;
      const nextValue = String(input.value);
      if (String(row.value == null ? '' : row.value) !== nextValue) changed.push({ key: key, row: row, value: nextValue });
    });
    if (!changed.length) {
      toast('No changes to save in ' + groupName + '.');
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    try {
      for (const ch of changed) {
        await S.db.update('site_settings', ch.key, { value: ch.value });
        ch.row.value = ch.value;
        S['public'].clearCache();
      }
      toast(changed.length + ' change' + (changed.length === 1 ? '' : 's') + ' saved to ' + groupName + ' content.');
    } catch (err) {
      toast((err && err.message) || 'Could not save the content.', 'err');
    } finally {
      if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = original; }
    }
  }

  /* =========================================================================
   * MEDIA LIBRARY
   * ========================================================================= */
  function fmtBytes(n) {
    const v = Number(n);
    if (!v || !isFinite(v)) return '';
    if (v < 1024) return v + ' B';
    if (v < 1024 * 1024) return (v / 1024).toFixed(v < 10240 ? 1 : 0) + ' KB';
    return (v / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function renderMedia() {
    const isDemo = S.adminMode !== 'api';
    const items = state.media || [];
    const grid = items.length
      ? '<div class="adm-media-grid">' + items.map((m) => {
          const metaBits = [fmtBytes(m.size), formatDate(m.created_at)].filter(Boolean).join(' · ');
          return (
            '<div class="adm-media-item">' +
              '<div class="adm-media-thumb"><img src="' + esc(m.url) + '" alt="' + esc(m.name) + '" loading="lazy" onerror="this.style.display=\'none\'"></div>' +
              '<div class="adm-media-meta">' +
                '<strong title="' + esc(m.name) + '">' + esc(m.name) + '</strong>' +
                '<span>' + esc(metaBits || 'Image') + '</span>' +
                '<div class="adm-media-actions">' +
                  '<button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-action="copy-url" data-url="' + esc(m.url) + '" title="Copy image URL">' + icon('copy') + ' Copy URL</button>' +
                  '<button type="button" class="adm-btn adm-btn-danger-soft adm-btn-sm" data-action="delete-media" data-name="' + esc(m.name) + '" title="Delete image" aria-label="Delete ' + esc(m.name) + '">' + icon('trash') + '</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') + '</div>'
      : '<div class="adm-empty"><div class="adm-empty-icon">' + icon('image') + '</div><h4>No images uploaded yet</h4><p>' +
          (state.mediaError ? esc(state.mediaError) : 'Upload photos for listings, marketplace items, categories and hero banners. You can then paste or copy their URLs from here.') +
        '</p><button type="button" class="adm-btn adm-btn-primary" data-action="upload-media">' + icon('upload') + ' Upload your first image</button></div>';

    contentEl.innerHTML =
      '<div class="adm-section-head">' +
        '<div><h2>Media library</h2><p>' + items.length + ' image' + (items.length === 1 ? '' : 's') + (isDemo ? ' saved in this browser (demo mode).' : ' uploaded to the server media library.') + ' Uploads from any form also land here.</p></div>' +
        '<div class="adm-section-actions">' +
          '<input type="file" id="adm-media-file" class="adm-file-input" accept="image/*" aria-label="Choose image to upload">' +
          '<button type="button" class="adm-btn adm-btn-primary" data-action="upload-media">' + icon('upload') + ' Upload image</button>' +
        '</div>' +
      '</div>' +
      (isDemo
        ? '<div class="adm-notice">' + icon('alert') +
            '<div class="adm-notice-content"><strong>Demo storage:</strong> images uploaded in demo mode are stored in this browser as data URLs (max 2 MB each) and count toward your localStorage limit. Connect the backend for real uploads up to 5 MB.</div>' +
          '</div>'
        : '') +
      (state.mediaError
        ? '<div class="adm-notice">' + icon('alert') + '<div class="adm-notice-content"><strong>Could not load the media list:</strong> ' + esc(state.mediaError) + '</div></div>'
        : '') +
      '<div class="adm-card">' + grid + '</div>';
  }

  async function handleMediaUpload(fileInput) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const btn = $('[data-action="upload-media"]');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Uploading…'; }
    try {
      const url = await S.storage.upload(file, 'uploads');
      await loadMedia();
      renderSection();
      toast('Image uploaded to the media library.' + (url && url.indexOf('data:') === 0 ? ' Copy its URL from the card below.' : ''));
    } catch (err) {
      toast((err && err.message) || 'Upload failed.', 'err');
      if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = original; }
    } finally {
      fileInput.value = '';
    }
  }

  async function copyText(text) {
    text = String(text || '');
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fall through to the legacy path */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  async function deleteMedia(name) {
    const item = state.media.find((m) => m.name === name);
    if (!item) return;
    const ok = await confirmDialog({
      title: 'Delete this image?',
      text: '“' + name + '” will be permanently removed from storage. Pages or listings already using its URL will show a broken image.',
      confirmLabel: 'Delete image'
    });
    if (!ok) return;
    try {
      await S.storage.removeMedia(item);
      await loadMedia();
      renderSection();
      toast('Image deleted.');
    } catch (err) {
      toast((err && err.message) || 'Could not delete the image.', 'err');
    }
  }

  async function resetDemoData() {
    const ok = await confirmDialog({
      title: 'Reset demo data?',
      text: 'All listings, marketplace items, categories, pricing plans and page content in this browser will be restored to the original sample content. Uploaded demo images will be deleted. This cannot be undone.',
      confirmLabel: 'Reset everything'
    });
    if (!ok) return;
    try {
      await S.db.resetDemo();
      state.loaded = false;
      state.mediaLoaded = false;
      state.lastRendered = null;
      state.filters.listings = { q: '', category: '', status: '' };
      state.filters.marketplace = { q: '', category: '', status: '' };
      S['public'].clearCache();
      await showApp();
      toast('Demo data reset to the original sample content.');
    } catch (err) {
      toast((err && err.message) || 'Could not reset the demo data.', 'err');
    }
  }

  async function handleRefreshClick() {
    const btn = $('#adm-refresh-btn');
    if (btn) btn.disabled = true;
    try {
      await Promise.all([loadAll(), loadMedia()]);
      S['public'].clearCache();
      renderSection();
      toast('Data refreshed.');
    } catch (err) {
      toast((err && err.message) || 'Could not refresh data.', 'err');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* =========================================================================
   * EVENT WIRING
   * ========================================================================= */
  const ACTIONS = {
    'add-listing': () => openListingForm(null),
    'edit-listing': (el) => openListingForm(el.dataset.id),
    'delete-listing': (el) => deleteListing(el.dataset.id),
    'add-item': () => openItemForm(null),
    'edit-item': (el) => openItemForm(el.dataset.id),
    'delete-item': (el) => deleteItem(el.dataset.id),
    'add-category': () => openCategoryForm(null),
    'edit-category': (el) => openCategoryForm(el.dataset.id),
    'delete-category': (el) => deleteCategory(el.dataset.id),
    'add-mkcat': () => openMarketplaceCategoryForm(null),
    'edit-mkcat': (el) => openMarketplaceCategoryForm(el.dataset.id),
    'delete-mkcat': (el) => deleteMarketplaceCategory(el.dataset.id),
    'add-plan': () => openPlanForm(null),
    'edit-plan': (el) => openPlanForm(el.dataset.id),
    'delete-plan': (el) => deletePlan(el.dataset.id),
    'clear-filters': (el) => clearSectionFilters(el.dataset.section),
    'reload': async () => { state.loaded = false; await showApp(); },
    'reset-demo': () => resetDemoData(),
    'upload-media': () => {
      const input = $('#adm-media-file');
      if (input) input.click();
    },
    'copy-url': async (el) => {
      const ok = await copyText(el.dataset.url || '');
      if (ok) toast('Image URL copied to clipboard.');
      else toast('Could not copy automatically — open the image in a new tab to copy its URL.', 'err');
    },
    'delete-media': (el) => deleteMedia(el.dataset.name)
  };

  if (contentEl) {
    contentEl.addEventListener('click', (e) => {
      const el = e.target.closest ? e.target.closest('[data-action]') : null;
      if (!el || !contentEl.contains(el)) return;
      const action = el.dataset.action;
      const fn = ACTIONS[action];
      if (!fn) return;
      // Let links/buttons behave normally when they are anchors.
      if (el.tagName === 'A' && el.getAttribute('href')) return;
      e.preventDefault();
      try { fn(el); } catch (err) { toast((err && err.message) || 'Something went wrong.', 'err'); }
    });

    contentEl.addEventListener('change', (e) => {
      const target = e.target;
      if (target && target.matches && target.matches('[data-toggle]')) { handleToggle(target); return; }
      if (target && target.id === 'adm-media-file') { handleMediaUpload(target); return; }
      if (target && target.matches && target.matches('select[data-filter-input]')) onFilterEvent(e);
    });

    contentEl.addEventListener('input', (e) => {
      const target = e.target;
      if (target && target.matches && target.matches('input[data-filter-input], textarea[data-filter-input]')) onFilterEvent(e);
    });

    contentEl.addEventListener('submit', (e) => {
      const form = e.target.closest ? e.target.closest('form[data-content-form]') : null;
      if (!form) return;
      e.preventDefault();
      saveContentGroup(form);
    });
  }

  /* ---------------------------------------------------------- static wiring */
  const loginForm = $('#adm-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = ($('#adm-login-email') || {}).value || '';
      const password = ($('#adm-login-password') || {}).value || '';
      doLogin(email.trim(), password);
    });
  }

  const pwToggle = $('#adm-pw-toggle');
  if (pwToggle) {
    pwToggle.addEventListener('click', () => {
      const input = $('#adm-login-password');
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      pwToggle.setAttribute('aria-pressed', String(show));
      pwToggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      pwToggle.innerHTML = icon(show ? 'eyeOff' : 'eye');
    });
  }

  const demoBtn = $('#adm-demo-btn');
  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      const demo = S.demoAccount || {};
      const demoEmail = demo.email || 'streetsbillboardbw@gmail.com';
      const demoPassword = demo.password || '';
      const email = $('#adm-login-email');
      const password = $('#adm-login-password');
      if (email) email.value = demoEmail;
      if (password) password.value = demoPassword;
      doLogin(demoEmail, demoPassword);
    });
  }

  const signOutBtn = $('#adm-signout');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', async () => {
      try { await S.auth.signOut(); } catch (e) { /* ignore */ }
      showLogin();
      toast('Signed out.');
    });
  }

  const menuBtn = $('#adm-menu-btn');
  const sidebarBackdrop = $('#adm-backdrop');
  function closeMobileNav() {
    if (appEl) appEl.classList.remove('nav-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = appEl.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }
  if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeMobileNav);
  $$('.adm-nav a').forEach((a) => a.addEventListener('click', closeMobileNav));
  $$('.adm-side-links a, .adm-side-brand').forEach((a) => a.addEventListener('click', closeMobileNav));

  const refreshBtn = $('#adm-refresh-btn');
  if (refreshBtn) refreshBtn.addEventListener('click', handleRefreshClick);

  window.addEventListener('hashchange', () => {
    if (appEl && !appEl.hidden) renderSection();
  });

  S.auth.onChange((user) => {
    if (!user && appEl && !appEl.hidden) showLogin();
  });

  /* ------------------------------------------------------------------ boot */
  function boot() {
    setupLoginUI();
    const user = S.auth.getUser();
    if (user) showApp();
    else showLogin();
  }
  boot();
})();
