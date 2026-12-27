(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Glass header on scroll ---------- */
  const header = document.getElementById('site-header');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Categories dropdown (desktop + mobile) ---------- */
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

  /* ---------- Locations dataset ---------- */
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

  const searchInput = document.getElementById('hero-search');
  const serviceSelect = document.getElementById('hero-service');
  const locationSelect = document.getElementById('hero-location');
  const citySelect = document.getElementById('hero-city');
  const wardSelect = document.getElementById('hero-ward');
  const filterStatus = document.getElementById('filter-status');
  const filterStatusText = document.getElementById('filter-status-text');
  const listingsEmpty = document.getElementById('listings-empty');
  const emptyLocation = document.getElementById('empty-location');
  const allCards = Array.from(document.querySelectorAll('.listing-card'));

  const escHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
    if (preferred && items.includes(preferred)) select.value = preferred;
  }

  function populateCities(preferred) {
    const country = locationSelect?.value || '';
    const cities = country
      ? Object.keys(LOCATION_DATA[country] || {})
      : [...new Set(Object.values(LOCATION_DATA).flatMap(c => Object.keys(c)))].sort();
    fillSelect(citySelect, cities, 'All Cities & Places', preferred);
  }

  function populateWards(preferred) {
    const country = locationSelect?.value || '';
    const city = citySelect?.value || '';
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

  function applyFilters(scrollToListings) {
    const term = (searchInput?.value || '').trim().toLowerCase();
    const country = locationSelect?.value || '';
    const city = citySelect?.value || '';
    const ward = wardSelect?.value || '';
    let matches = 0;

    allCards.forEach(card => {
      const countryMatch = !country || (card.dataset.country || '').toLowerCase() === country.toLowerCase();
      const cityMatch = !city || (card.dataset.city || '').toLowerCase() === city.toLowerCase();
      const wardMatch = !ward || (card.dataset.ward || '').toLowerCase() === ward.toLowerCase();
      const termMatch = !term || card.textContent.toLowerCase().includes(term);
      const visible = countryMatch && cityMatch && wardMatch && termMatch;
      card.style.display = visible ? '' : 'none';
      if (visible) matches++;
    });

    const hasFilter = Boolean(term || country || city || ward);
    const parts = [city, ward, country].filter(Boolean);
    const locationLabel = parts.length ? parts.join(' · ') : 'All Locations';
    if (filterStatus && filterStatusText) {
      filterStatus.classList.toggle('visible', hasFilter);
      filterStatusText.innerHTML = 'Showing <strong>' + matches + '</strong> ' + (matches === 1 ? 'business' : 'businesses') + ' in <strong>' + escHtml(locationLabel) + '</strong>' + (term ? ' for &ldquo;' + escHtml(term) + '&rdquo;' : '');
    }
    if (listingsEmpty && emptyLocation) {
      listingsEmpty.classList.toggle('visible', hasFilter && matches === 0);
      emptyLocation.textContent = locationLabel;
    }
    if (scrollToListings) {
      document.getElementById('listings')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  populateCities();
  populateWards();

  serviceSelect?.addEventListener('change', (e) => {
    if (e.target.value) window.location.href = e.target.value;
  });
  document.getElementById('hero-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    applyFilters(true);
  });
  locationSelect?.addEventListener('change', () => {
    populateCities();
    populateWards();
    applyFilters(false);
  });
  citySelect?.addEventListener('change', () => {
    populateWards();
    applyFilters(false);
  });
  wardSelect?.addEventListener('change', () => applyFilters(false));
  document.getElementById('filter-clear')?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (locationSelect) locationSelect.value = '';
    populateCities();
    populateWards();
    applyFilters(false);
  });
  document.querySelectorAll('.tag-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      if (searchInput) searchInput.value = pill.dataset.search || pill.textContent.trim();
      document.getElementById('hero-search-form')?.requestSubmit();
    });
  });
})();
