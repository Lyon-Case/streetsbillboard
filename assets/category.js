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
  let allCards = Array.from(document.querySelectorAll('.listing-card'));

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
      /* ---------- Card detail modal (compact cards open full info) ---------- */
      const sbModal = document.createElement('div');
      sbModal.className = 'sb-modal';
      sbModal.id = 'sb-detail-modal';
      sbModal.setAttribute('role', 'dialog');
      sbModal.setAttribute('aria-modal', 'true');
      sbModal.setAttribute('aria-hidden', 'true');
      sbModal.setAttribute('aria-label', 'Details');
      sbModal.innerHTML = '<div class="sb-modal-box" role="document">' +
        '<button type="button" class="sb-modal-close" aria-label="Close details"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
        '<div class="sb-modal-content"></div>' +
      '</div>';
      document.body.appendChild(sbModal);
      const sbModalContent = sbModal.querySelector('.sb-modal-content');
      const sbModalClose = sbModal.querySelector('.sb-modal-close');
      let sbModalLastFocus = null;

      function sbEsc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      }
      function sbOpenModal(html) {
        sbModalContent.innerHTML = html;
        sbModalLastFocus = document.activeElement;
        sbModal.classList.add('open');
        sbModal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('sb-modal-open');
        window.setTimeout(() => sbModalClose.focus(), 30);
      }
      function sbCloseModal() {
        sbModal.classList.remove('open');
        sbModal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('sb-modal-open');
        if (sbModalLastFocus && typeof sbModalLastFocus.focus === 'function') sbModalLastFocus.focus();
      }
      sbModalClose.addEventListener('click', sbCloseModal);
      sbModal.addEventListener('click', (e) => { if (e.target === sbModal) sbCloseModal(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sbModal.classList.contains('open')) sbCloseModal(); });

      function sbOpenListing(card) {
        const img = card.querySelector('.listing-media img');
        const badge = card.querySelector('.listing-badge');
        const cat = card.querySelector('.listing-cat');
        const name = card.querySelector('.listing-name');
        const desc = card.querySelector('.listing-desc');
        const rating = card.querySelector('.listing-rating');
        const tags = Array.from(card.querySelectorAll('.listing-tag'));
        const address = card.querySelector('.listing-address');
        const actions = Array.from(card.querySelectorAll('.listing-actions a'));
        let html = '';
        if (img) {
          html += '<div class="sb-modal-media"><img src="' + sbEsc(img.getAttribute('src')) + '" alt="' + sbEsc(img.getAttribute('alt') || '') + '">' +
            (badge ? '<span class="listing-badge">' + sbEsc(badge.textContent.trim()) + '</span>' : '') + '</div>';
        }
        html += '<div class="sb-modal-body">';
        if (cat) html += '<p class="listing-cat">' + sbEsc(cat.textContent.trim()) + '</p>';
        if (name) html += '<h3 class="sb-modal-title">' + sbEsc(name.textContent.trim()) + '</h3>';
        if (desc) html += '<p class="sb-modal-desc">' + sbEsc(desc.textContent.trim()) + '</p>';
        if (rating) html += '<div class="listing-rating">' + rating.innerHTML + '</div>';
        if (tags.length) html += '<div class="sb-modal-tags">' + tags.map(t => '<span class="listing-tag">' + sbEsc(t.textContent.trim()) + '</span>').join('') + '</div>';
        if (address) html += '<p class="sb-modal-address">' + address.innerHTML + '</p>';
        if (actions.length) {
          html += '<div class="sb-modal-actions">';
          actions.forEach(a => {
            const href = a.getAttribute('href') || '#';
            let label = 'Website';
            let primary = false;
            if (href.indexOf('tel:') === 0) label = 'Call';
            else if (href.indexOf('wa.me') !== -1) { label = 'WhatsApp'; primary = true; }
            else if (href.indexOf('google.com/maps') !== -1) label = 'Directions';
            const icon = a.querySelector('svg');
            html += '<a class="sb-modal-action' + (primary ? ' primary' : '') + '" href="' + sbEsc(href) + '"' + (a.getAttribute('target') ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
              (icon ? icon.outerHTML : '') + '<span>' + label + '</span></a>';
          });
          html += '</div>';
        }
        html += '</div>';
        sbOpenModal(html);
      }

      function sbOpenPricing(card) {
        const name = card.querySelector('.plan-name');
        const desc = card.querySelector('.plan-desc');
        const amount = card.querySelector('.price-amount');
        const period = card.querySelector('.price-period');
        const features = card.querySelector('.plan-features');
        const btn = card.querySelector('.btn');
        let html = '<div class="sb-modal-body sb-modal-pricing">';
        if (name) html += '<h3 class="sb-modal-title">' + sbEsc(name.textContent.trim()) + '</h3>';
        if (desc) html += '<p class="sb-modal-desc">' + sbEsc(desc.textContent.trim()) + '</p>';
        if (amount) html += '<div class="plan-price"><span class="price-amount">' + sbEsc(amount.textContent.trim()) + '</span><span class="price-period">' + sbEsc(period ? period.textContent.trim() : '') + '</span></div>';
        if (features) html += features.outerHTML;
        if (btn) html += '<a class="btn btn-primary sb-modal-cta" href="' + sbEsc(btn.getAttribute('href') || '#') + '" target="_blank" rel="noopener noreferrer">' + sbEsc(btn.textContent.trim()) + '</a>';
        html += '</div>';
        sbOpenModal(html);
      }

      function enhanceCards() {
        document.querySelectorAll('.listing-card').forEach(card => {
          if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');
          card.setAttribute('role', 'button');
          const nm = card.querySelector('.listing-name');
          card.setAttribute('aria-label', (nm ? nm.textContent.trim() : 'Business') + ' - view details');
        });
        document.querySelectorAll('.pricing-card').forEach(card => {
          if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');
          card.setAttribute('role', 'button');
          const nm = card.querySelector('.plan-name');
          card.setAttribute('aria-label', (nm ? nm.textContent.trim() : 'Plan') + ' - view plan details');
          if (!card.querySelector('.card-more')) {
            const more = document.createElement('span');
            more.className = 'card-more';
            more.innerHTML = 'View details <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
            card.appendChild(more);
          }
        });
      }
      enhanceCards();

      // Delegated so cards re-rendered by the CMS keep opening the detail modal.
      document.addEventListener('click', (e) => {
        const listing = e.target.closest('.listing-card');
        if (listing) {
          const link = e.target.closest('a');
          if (link) {
            if (link.classList.contains('listing-more')) { e.preventDefault(); sbOpenListing(listing); }
            return;
          }
          sbOpenListing(listing);
          return;
        }
        const pricing = e.target.closest('.pricing-card');
        if (pricing && !e.target.closest('a')) sbOpenPricing(pricing);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target;
        if (!el || !el.classList) return;
        if (el.classList.contains('listing-card')) { e.preventDefault(); sbOpenListing(el); }
        else if (el.classList.contains('pricing-card')) { e.preventDefault(); sbOpenPricing(el); }
      });

      window.SBCMS_PAGE = Object.assign(window.SBCMS_PAGE || {}, {
        refresh: function () {
          allCards = Array.from(document.querySelectorAll('.listing-card'));
          enhanceCards();
          applyFilters(false);
        }
      });
})();
