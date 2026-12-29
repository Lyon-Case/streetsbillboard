(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Glass header on scroll ---------- */
  const header = document.getElementById('site-header');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Categories dropdown (desktop) ---------- */
  const dropdown = document.getElementById('categories-dropdown');
  const dropdownTrigger = document.getElementById('categories-trigger');
  dropdownTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dropdown.classList.toggle('open');
    dropdownTrigger.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (dropdown && !dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
      dropdownTrigger?.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- Mobile navigation ---------- */
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobile-nav');
  hamburger?.addEventListener('click', () => {
    const open = mobileNav.classList.toggle('open');
    hamburger.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  document.querySelectorAll('.mobile-nav-link').forEach(link => link.addEventListener('click', () => {
    mobileNav?.classList.remove('open');
    hamburger?.classList.remove('active');
    hamburger?.setAttribute('aria-expanded', 'false');
  }));
  const mobileCatTrigger = document.getElementById('mobile-cat-trigger');
  const mobileSubmenu = document.getElementById('mobile-submenu');
  mobileCatTrigger?.addEventListener('click', () => {
    const open = mobileSubmenu.classList.toggle('open');
    mobileCatTrigger.setAttribute('aria-expanded', String(open));
  });

  /* =========================================================
     MARKETPLACE
     ========================================================= */
  const WA_NUMBER = '26776500720';
  const PHONE_HREF = 'tel:+26776500720';
  const SAVED_KEY = 'sb-marketplace-saved-v1';

  const LOCATION_DATA = {
    'Botswana': {
      'Gaborone': ['Main Mall', 'CBD', 'Broadhurst', 'Industrial Road', 'Industrial', 'Block 8', 'Phakalane', 'Fairgrounds', 'Game City', 'Riverwalk Mall', 'Tlokweng', 'Mogoditshane'],
      'Kasane': ['Chobe National Park', 'Kasane Village', 'Kazungula'],
      'Maun': ['Maun Village', 'Maun', 'Shorobe'],
      'Francistown': ['CBD', 'Gerald', 'Tati Siding', 'Number 2'],
      'Lobatse': ['CBD', 'Peleng'],
      'Palapye': ['CBD', 'Mmamabula'],
      'Molepolole': ['CBD', 'Bokaa'],
      'Kanye': ['CBD'],
      'Mochudi': ['CBD'],
      'Selebi-Phikwe': ['CBD'],
      'Ghanzi': ['CBD'],
      'Jwaneng': ['CBD'],
      'Tsabong': ['CBD']
    },
    'South Africa': {
      'Johannesburg': ['Sandton', 'Rosebank', 'Soweto', 'Midrand', 'CBD'],
      'Cape Town': ['City Bowl', 'Claremont', 'Camps Bay', 'Bellville'],
      'Pretoria': ['Hatfield', 'Brooklyn', 'Menlyn'],
      'Durban': ['Umhlanga', 'Berea', 'Westville'],
      'Bloemfontein': ['CBD'],
      'Polokwane': ['CBD']
    },
    'Zambia': {
      'Lusaka': ['CBD', 'Kabulonga', 'Roma', 'Woodlands', 'Matero', 'Kabwata'],
      'Livingstone': ['Victoria Falls', 'Mudanyama', 'CBD'],
      'Ndola': ['CBD'], 'Kitwe': ['CBD'], 'Kabwe': ['CBD'], 'Chipata': ['CBD']
    },
    'Namibia': {
      'Windhoek': ['CBD', 'Klein Windhoek', 'Katutura', 'Khomasdal', 'Ausspannplatz'],
      'Swakopmund': ['CBD', 'Vogelstrand'],
      'Walvis Bay': ['CBD'], 'Oshakati': ['CBD'], 'Rundu': ['CBD'], 'Tsumeb': ['CBD']
    },
    'Zimbabwe': {
      'Harare': ['CBD', 'Borrowdale', 'Avondale', 'Highlands', 'Mbare', 'Msasa'],
      'Bulawayo': ['CBD', 'Hillside', 'Njube'],
      'Victoria Falls': ['CBD'], 'Mutare': ['CBD'], 'Gweru': ['CBD'], 'Masvingo': ['CBD']
    }
  };

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtPrice = (n) => 'P' + (Number(n) || 0).toLocaleString('en-US');

  function postedLabel(hours) {
    const h = Math.max(0, Number(hours) || 0);
    if (h < 1) return 'Just now';
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    if (h < 48) return 'Yesterday';
    const d = Math.round(h / 24);
    if (d < 7) return d + ' days ago';
    if (d < 30) {
      const w = Math.max(1, Math.floor(d / 7));
      return w + (w === 1 ? ' week ago' : ' weeks ago');
    }
    if (d < 365) {
      const m = Math.max(1, Math.round(d / 30));
      return m + (m === 1 ? ' month ago' : ' months ago');
    }
    const y = Math.max(1, Math.round(d / 365));
    return y + (y === 1 ? ' year ago' : ' years ago');
  }

  /* ---------- Element refs ---------- */
  const grid = document.getElementById('mk-grid');
  let cards = grid ? Array.from(grid.querySelectorAll('.mk-card')) : [];
  const searchForm = document.getElementById('mk-search-form');
  const searchInput = document.getElementById('mk-search');
  const conditionSelect = document.getElementById('mk-condition');
  const countrySelect = document.getElementById('mk-country');
  const citySelect = document.getElementById('mk-city');
  const wardSelect = document.getElementById('mk-ward');
  const minInput = document.getElementById('mk-min');
  const maxInput = document.getElementById('mk-max');
  const sortSelect = document.getElementById('mk-sort');
  const resultsText = document.getElementById('mk-results-text');
  const emptyBox = document.getElementById('mk-empty');
  const emptyTitle = document.getElementById('mk-empty-title');
  const emptyText = document.getElementById('mk-empty-text');
  const emptyBtn = document.getElementById('mk-empty-clear');
  const clearInline = document.getElementById('mk-clear-inline');
  const clearBtn = document.getElementById('mk-clear-btn');
  const chipsEl = document.querySelector('.mk-chips');
  let chipButtons = Array.from(document.querySelectorAll('[data-mk-category]'));
  const getSavedChip = () => document.getElementById('mk-chip-saved');

  const state = {
    category: 'All',
    savedOnly: false,
    query: '',
    condition: '',
    country: '',
    city: '',
    ward: '',
    min: '',
    max: '',
    sort: 'newest'
  };

  /* ---------- Saved items (localStorage) ---------- */
  let saved = [];
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    if (Array.isArray(raw)) saved = raw.filter(x => typeof x === 'string');
  } catch (e) { saved = []; }
  const isSaved = (id) => saved.indexOf(id) !== -1;
  function persistSaved() {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch (e) { /* storage unavailable */ }
  }
  function syncSavedUI() {
    cards.forEach(card => {
      const btn = card.querySelector('.mk-save');
      if (!btn) return;
      const on = isSaved(card.dataset.id);
      btn.classList.toggle('saved', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + card.dataset.title + (on ? ' from saved items' : ' to saved items'));
    });
    const savedCountEl = document.getElementById('mk-saved-count');
    if (savedCountEl) savedCountEl.textContent = saved.length ? '(' + saved.length + ')' : '';
  }
  function setSaved(id, on) {
    if (on && !isSaved(id)) saved.push(id);
    if (!on) saved = saved.filter(x => x !== id);
    persistSaved();
    syncSavedUI();
  }

  /* ---------- Cascading location selects ---------- */
  function fillSelect(select, items, placeholder, preferred) {
    if (!select) return;
    select.innerHTML = '';
    const first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.appendChild(first);
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = item;
      option.textContent = item;
      select.appendChild(option);
    });
    if (preferred && items.indexOf(preferred) !== -1) select.value = preferred;
  }
  function populateCities(preferred) {
    const country = state.country;
    const cities = country
      ? Object.keys(LOCATION_DATA[country] || {})
      : [...new Set(Object.values(LOCATION_DATA).flatMap(c => Object.keys(c)))].sort();
    fillSelect(citySelect, cities, 'All Cities & Places', preferred);
  }
  function populateWards(preferred) {
    const country = state.country;
    const city = state.city;
    let wards = [];
    if (city) {
      Object.entries(LOCATION_DATA).forEach(([c, places]) => {
        if (!country || c === country) wards = wards.concat(places[city] || []);
      });
    } else if (country) {
      Object.values(LOCATION_DATA[country] || {}).forEach(list => { wards = wards.concat(list); });
    } else {
      Object.values(LOCATION_DATA).forEach(places => Object.values(places).forEach(list => { wards = wards.concat(list); }));
    }
    fillSelect(wardSelect, [...new Set(wards)].sort(), 'All Wards & Areas', preferred);
  }
  populateCities();
  populateWards();

  /* ---------- Filtering, sorting & results ---------- */
  function syncChips() {
    chipButtons.forEach(btn => {
      const active = btn.dataset.mkCategory === state.category;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const savedChip = getSavedChip();
    if (savedChip) {
      savedChip.classList.toggle('active', state.savedOnly);
      savedChip.setAttribute('aria-pressed', String(state.savedOnly));
    }
  }

  function sortCards() {
    if (!grid) return;
    const sorted = cards.slice().sort((a, b) => {
      const da = a.dataset;
      const db = b.dataset;
      if (state.sort === 'price-asc') return (Number(da.price) - Number(db.price)) || (Number(da.posted) - Number(db.posted));
      if (state.sort === 'price-desc') return (Number(db.price) - Number(da.price)) || (Number(da.posted) - Number(db.posted));
      return (Number(da.posted) - Number(db.posted)) || String(da.title).localeCompare(String(db.title));
    });
    const frag = document.createDocumentFragment();
    sorted.forEach(card => frag.appendChild(card));
    grid.appendChild(frag);
  }

  function applyFilters(scroll) {
    syncChips();
    sortCards();

    const term = state.query.trim().toLowerCase();
    const minNum = state.min === '' ? null : parseFloat(state.min);
    const maxNum = state.max === '' ? null : parseFloat(state.max);
    const min = minNum != null && !isNaN(minNum) ? minNum : null;
    const max = maxNum != null && !isNaN(maxNum) ? maxNum : null;

    let matches = 0;
    cards.forEach(card => {
      const d = card.dataset;
      const price = Number(d.price) || 0;
      const haystack = (card.textContent + ' ' + (d.description || '') + ' ' + (d.category || '') + ' ' + (d.city || '') + ' ' + (d.ward || '') + ' ' + (d.country || '') + ' ' + (d.condition || '')).toLowerCase();
      const ok =
        (state.category === 'All' || d.category === state.category) &&
        (!state.savedOnly || isSaved(d.id)) &&
        (!state.condition || d.condition === state.condition) &&
        (!state.country || d.country === state.country) &&
        (!state.city || d.city === state.city) &&
        (!state.ward || d.ward === state.ward) &&
        (min === null || price >= min) &&
        (max === null || price <= max) &&
        (!term || haystack.indexOf(term) !== -1);
      card.hidden = !ok;
      if (ok) matches++;
    });

    const total = cards.length;
    if (resultsText) {
      resultsText.innerHTML = 'Showing <strong>' + matches + '</strong> of ' + total + ' ' + (total === 1 ? 'item' : 'items');
    }

    const hasFilter = state.category !== 'All' || state.savedOnly || term !== '' || state.condition !== '' ||
      state.country !== '' || state.city !== '' || state.ward !== '' || min !== null || max !== null;
    if (clearInline) clearInline.hidden = !hasFilter;

    if (emptyBox) {
      const isEmpty = matches === 0;
      emptyBox.hidden = !isEmpty;
      if (isEmpty) {
        const noSaved = state.savedOnly && saved.length === 0;
        if (emptyTitle) emptyTitle.textContent = noSaved ? 'No saved items yet' : 'No items match your search';
        if (emptyText) {
          emptyText.textContent = noSaved
            ? 'Tap the heart on any listing to save it here for later.'
            : 'Try a different keyword, category or location — or clear the filters to see everything for sale.';
        }
        if (emptyBtn) emptyBtn.textContent = noSaved ? 'Show all items' : 'Clear all filters';
      }
    }

    if (scroll) {
      document.getElementById('mk-listings')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function clearAll() {
    state.category = 'All';
    state.savedOnly = false;
    state.query = '';
    state.condition = '';
    state.country = '';
    state.city = '';
    state.ward = '';
    state.min = '';
    state.max = '';
    state.sort = 'newest';
    if (searchInput) searchInput.value = '';
    if (conditionSelect) conditionSelect.value = '';
    if (countrySelect) countrySelect.value = '';
    if (minInput) minInput.value = '';
    if (maxInput) maxInput.value = '';
    if (sortSelect) sortSelect.value = 'newest';
    populateCities();
    populateWards();
    applyFilters(false);
  }

  /* ---------- Filter events (never auto-scroll; only Search / tags scroll) ---------- */
  // Chips are re-rendered by the CMS, so handle clicks through delegation.
  chipsEl?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-mk-category]');
    if (chip) {
      state.category = chip.dataset.mkCategory || 'All';
      applyFilters(false);
      return;
    }
    if (e.target.closest('#mk-chip-saved')) {
      state.savedOnly = !state.savedOnly;
      applyFilters(false);
    }
  });
  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = searchInput ? searchInput.value : '';
    applyFilters(true);
  });
  searchInput?.addEventListener('input', () => {
    state.query = searchInput.value;
    applyFilters(false);
  });
  document.querySelectorAll('.mk-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      if (searchInput) searchInput.value = tag.dataset.search || tag.textContent.trim();
      searchForm?.requestSubmit();
    });
  });
  conditionSelect?.addEventListener('change', () => {
    state.condition = conditionSelect.value;
    applyFilters(false);
  });
  countrySelect?.addEventListener('change', () => {
    state.country = countrySelect.value;
    state.city = '';
    state.ward = '';
    populateCities();
    populateWards();
    applyFilters(false);
  });
  citySelect?.addEventListener('change', () => {
    state.city = citySelect.value;
    state.ward = '';
    populateWards();
    applyFilters(false);
  });
  wardSelect?.addEventListener('change', () => {
    state.ward = wardSelect.value;
    applyFilters(false);
  });
  minInput?.addEventListener('input', () => {
    state.min = minInput.value.trim();
    applyFilters(false);
  });
  maxInput?.addEventListener('input', () => {
    state.max = maxInput.value.trim();
    applyFilters(false);
  });
  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    applyFilters(false);
  });
  clearBtn?.addEventListener('click', clearAll);
  clearInline?.addEventListener('click', clearAll);
  emptyBtn?.addEventListener('click', clearAll);

  /* ---------- Hero stats ---------- */
  function updateStats() {
    const statItems = document.getElementById('mk-stat-items');
    const statCats = document.getElementById('mk-stat-cats');
    const statCountries = document.getElementById('mk-stat-countries');
    if (statItems) statItems.textContent = String(cards.length);
    if (statCats) statCats.textContent = String(new Set(cards.map(c => c.dataset.category).filter(Boolean)).size);
    if (statCountries) statCountries.textContent = String(new Set(cards.map(c => c.dataset.country).filter(Boolean)).size);
  }
  updateStats();

  /* ---------- Save buttons (event delegation on the grid) ---------- */
  grid?.addEventListener('click', (e) => {
    const saveBtn = e.target.closest('.mk-save');
    if (!saveBtn) return;
    e.preventDefault();
    const card = saveBtn.closest('.mk-card');
    if (!card) return;
    setSaved(card.dataset.id, !isSaved(card.dataset.id));
    if (state.savedOnly) applyFilters(false);
  });

  /* ---------- Item detail modal ---------- */
  const HEART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  const WA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
  const PHONE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12.81 19.79 19.79 0 0 1 1.08 4.16 2 2 0 0 1 3.06 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  const SHIELD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>';
  const STAR_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 17.87 6.1 20.98l1.13-6.58L2.45 9.74l6.6-.96L12 2.8z"/></svg>';

  const modal = document.createElement('div');
  modal.className = 'mk-modal';
  modal.id = 'mk-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-hidden', 'true');
  modal.setAttribute('aria-label', 'Listing details');
  modal.innerHTML =
    '<div class="mk-modal-box" role="document">' +
      '<button type="button" class="mk-modal-close" aria-label="Close listing details"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
      '<div class="mk-modal-content" id="mk-modal-content"></div>' +
    '</div>';
  document.body.appendChild(modal);
  const modalContent = modal.querySelector('#mk-modal-content');
  const modalClose = modal.querySelector('.mk-modal-close');
  let lastFocus = null;

  function openModal(card) {
    const d = card.dataset;
    const img = card.querySelector('.mk-card-media img');
    const priceLabel = fmtPrice(d.price);
    const locationParts = [d.ward, d.city, d.country].filter(Boolean);
    const waMsg = 'Hi, I\'m interested in this listing on Streets Billboard Marketplace: ' + d.title + ' (' + priceLabel + '). Is it still available?';
    const waHref = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(waMsg).replace(/'/g, '%27');
    const savedOn = isSaved(d.id);

    let badgesHtml = '<div class="mk-badges">';
    if (d.badge) badgesHtml += '<span class="mk-badge mk-badge-featured">' + STAR_SVG + esc(d.badge) + '</span>';
    badgesHtml += '<span class="mk-badge ' + (d.condition === 'New' ? 'mk-badge-new' : 'mk-badge-used') + '">' + esc(d.condition) + '</span></div>';

    modalContent.innerHTML =
      '<div class="mk-modal-media">' +
        '<img src="' + esc(img ? img.getAttribute('src') : '') + '" alt="' + esc(img ? img.getAttribute('alt') : d.title) + '">' +
        badgesHtml +
      '</div>' +
      '<div class="mk-modal-body">' +
        '<p class="mk-modal-cat">' + esc(d.category) + '</p>' +
        '<div class="mk-modal-price-row"><p class="mk-modal-price">' + esc(priceLabel) + '</p>' +
          (d.negotiable === 'true' ? '<span class="mk-neg">Negotiable</span>' : '') +
        '</div>' +
        '<h3 class="mk-modal-title">' + esc(d.title) + '</h3>' +
        '<p class="mk-modal-desc">' + esc(d.description) + '</p>' +
        '<dl class="mk-modal-facts">' +
          '<div><dt>Condition</dt><dd>' + esc(d.condition) + '</dd></div>' +
          '<div><dt>Posted</dt><dd>' + esc(postedLabel(d.posted)) + '</dd></div>' +
          '<div><dt>Location</dt><dd>' + esc(locationParts.join(', ')) + '</dd></div>' +
          '<div><dt>Seller</dt><dd>' + esc(d.seller) + '</dd></div>' +
        '</dl>' +
        '<div class="mk-modal-actions">' +
          '<a class="btn btn-primary mk-modal-wa" href="' + esc(waHref) + '" target="_blank" rel="noopener noreferrer">' + WA_SVG + '<span>WhatsApp seller</span></a>' +
          '<a class="btn mk-modal-call" href="' + PHONE_HREF + '">' + PHONE_SVG + '<span>Call seller</span></a>' +
          '<button type="button" class="mk-modal-save' + (savedOn ? ' saved' : '') + '" id="mk-modal-save" aria-pressed="' + String(savedOn) + '">' + HEART_SVG + '<span>' + (savedOn ? 'Saved' : 'Save') + '</span></button>' +
        '</div>' +
        '<p class="mk-safety">' + SHIELD_SVG + '<span>Safety tip: meet in a public place, inspect the item before paying, and never send money upfront.</span></p>' +
      '</div>';

    lastFocus = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('mk-modal-open');
    modal.querySelector('.mk-modal-box').scrollTop = 0;
    window.setTimeout(() => modalClose.focus(), 30);

    const mSave = modalContent.querySelector('#mk-modal-save');
    mSave?.addEventListener('click', () => {
      const on = !isSaved(d.id);
      setSaved(d.id, on);
      mSave.classList.toggle('saved', on);
      mSave.setAttribute('aria-pressed', String(on));
      const label = mSave.querySelector('span');
      if (label) label.textContent = on ? 'Saved' : 'Save';
      if (state.savedOnly) applyFilters(false);
    });
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('mk-modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

  // Card clicks are delegated so cards re-rendered by the CMS keep working.
  grid?.addEventListener('click', (e) => {
    if (e.target.closest('.mk-save')) return;
    const card = e.target.closest('.mk-card');
    if (card && grid.contains(card)) openModal(card);
  });
  grid?.addEventListener('keydown', (e) => {
    if (e.target === e.currentTarget) return;
    const card = e.target.closest('.mk-card');
    if (!card || e.target !== card) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openModal(card);
    }
  });

  /* ---------- Init + CMS refresh hook ---------- */
  function refresh() {
    cards = grid ? Array.from(grid.querySelectorAll('.mk-card')) : [];
    chipButtons = Array.from(document.querySelectorAll('[data-mk-category]'));
    const validCats = new Set(chipButtons.map(b => b.dataset.mkCategory));
    if (state.category !== 'All' && !validCats.has(state.category)) state.category = 'All';
    if (state.country && !Array.from(countrySelect?.options || []).some(o => o.value === state.country)) state.country = '';
    syncSavedUI();
    updateStats();
    applyFilters(false);
  }
  window.SBCMS_PAGE = Object.assign(window.SBCMS_PAGE || {}, { refresh });
  refresh();
})();
