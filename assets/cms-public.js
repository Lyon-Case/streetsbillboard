/* ============================================================================
 * Streets Billboard CMS — public page hydration
 * ----------------------------------------------------------------------------
 * Loads live content from window.SBCMS (the Node.js + SQLite backend when
 * configured, demo mode with ?cms=demo) and re-renders the cards, grids and editable copy on the
 * public pages. If the CMS is not configured (or the request fails) the
 * hand-built static markup is left untouched.
 *
 * Page types handled:
 *   home          index.html / home.html  — categories, top-rated listings, pricing
 *   category      categories/<slug>.html  — hero, listings for the category, other categories
 *   categories    all-categories.html     — category grid
 *   marketplace   marketplace.html        — chips, item cards, hero + sell copy
 *   hiw           how-it-works.html       — intro copy
 * ========================================================================== */
(function () {
  'use strict';

  var S = window.SBCMS;
  if (!S || !S.public) return;

  // 'static' means no backend is configured: keep the hand-built markup.
  if (S.mode === 'static') return;

  /* ------------------------------------------------------------- constants */
  var WA_NUMBER = '26776500720';

  // Categories that ship with a hand-built page at categories/<slug>.html. Any
  // category added later in the CMS gets its page generated at category.html?slug=<slug>.
  var STATIC_SLUGS = [
    'transport-logistics', 'food-restaurants', 'car-dealerships', 'building-hardware',
    'entertainment', 'tourism-hospitality', 'medical-pharmacies', 'professional-services',
    'home-services', 'retail-shopping', 'education-training', 'health-beauty'
  ];

  var STAR_D = 'M12 2.8l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 17.87 6.1 20.98l1.13-6.58L2.45 9.74l6.6-.96L12 2.8z';

  var ICON = {
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12.81 19.79 19.79 0 0 1 1.08 4.16 2 2 0 0 1 3.06 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    website: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    directions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3 11 22 2 13 22 11 13 3 11"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 12-9 12S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + STAR_D + '"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
  };

  /* --------------------------------------------------------------- helpers */
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function encWa(text) {
    return encodeURIComponent(String(text == null ? '' : text)).replace(/'/g, '%27');
  }
  function waLink(text) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encWa(text);
  }
  function fmtPrice(value) {
    var n = Number(value);
    if (!isFinite(n)) n = 0;
    return 'P' + Math.round(n).toLocaleString('en-US');
  }
  function starsHtml(rating) {
    var full = Math.floor(rating);
    if (full < 0) full = 0;
    if (full > 5) full = 5;
    var html = '';
    for (var i = 0; i < 5; i++) {
      html += i < full
        ? '<svg viewBox="0 0 24 24"><path d="' + STAR_D + '"/></svg>'
        : '<svg viewBox="0 0 24 24" style="fill:#E3DAD2"><path d="' + STAR_D + '"/></svg>';
    }
    return html;
  }
  function postedLabel(hours) {
    var h = Math.max(0, Number(hours) || 0);
    if (h < 1) return 'Just now';
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    if (h < 48) return 'Yesterday';
    var d = Math.round(h / 24);
    if (d < 7) return d + ' days ago';
    if (d < 30) {
      var w = Math.max(1, Math.floor(d / 7));
      return w + (w === 1 ? ' week ago' : ' weeks ago');
    }
    if (d < 365) {
      var m = Math.max(1, Math.round(d / 30));
      return m + (m === 1 ? ' month ago' : ' months ago');
    }
    var y = Math.max(1, Math.round(d / 365));
    return y + (y === 1 ? ' year ago' : ' years ago');
  }
  function settingMap(rows) {
    var map = {};
    (rows || []).forEach(function (row) {
      if (row && row.key) map[row.key] = row.value == null ? '' : String(row.value);
    });
    return map;
  }
  function setText(el, value, hideOnEmpty) {
    if (!el || value == null) return;
    var v = String(value);
    if (!v.trim()) {
      if (hideOnEmpty) el.style.display = 'none';
      return;
    }
    el.style.display = '';
    el.textContent = v;
  }
  function setHtml(el, value) {
    if (!el || value == null) return;
    var v = String(value);
    if (!v.trim()) return;
    el.innerHTML = v;
  }

  /* --------------------------------------------------------------- page id */
  function detectPage() {
    var path = '';
    try { path = location.pathname || ''; } catch (e) { path = ''; }
    var file = (path.split('/').pop() || 'index.html').toLowerCase();
    if (!file || file === '/') file = 'index.html';
    if (/\/categories\//i.test(path)) {
      return { type: 'category', slug: file.replace(/\.html?$/i, ''), base: '../', generic: false };
    }
    if (file === 'category.html') {
      var slug = '';
      try { slug = new URLSearchParams(location.search).get('slug') || ''; } catch (e) { slug = ''; }
      return { type: 'category', slug: slug.trim().toLowerCase(), base: '', generic: true };
    }
    if (file === 'index.html' || file === 'home.html') return { type: 'home', base: '' };
    if (file === 'marketplace.html') return { type: 'marketplace', base: '' };
    if (file === 'how-it-works.html') return { type: 'hiw', base: '' };
    if (file === 'all-categories.html') return { type: 'categories', base: '' };
    return { type: 'none', base: '' };
  }
  var PAGE = detectPage();
  var BASE = PAGE.base || '';

  /* ------------------------------------------------------------- renderers */
  function categoryHref(slug, base) {
    if (STATIC_SLUGS.indexOf(slug) !== -1) return base + 'categories/' + encodeURIComponent(slug) + '.html';
    return base + 'category.html?slug=' + encodeURIComponent(slug);
  }

  function categoryCard(c, base) {
    return '<a class="category-card" href="' + categoryHref(c.slug, base) + '">' +
      '<div class="cat-icon">' + (c.icon_svg || ICON.layers) + '</div>' +
      '<h3 class="cat-name">' + esc(c.name) + '</h3>' +
      '<p class="cat-desc">' + esc(c.card_desc || '') + '</p>' +
      (c.count_label ? '<span class="cat-count">' + esc(c.count_label) + '</span>' : '') +
    '</a>';
  }

  function allCatCard(base, count) {
    return '<a class="category-card cat-all-card" href="' + base + 'all-categories.html">' +
      '<div class="cat-icon">' + ICON.grid + '</div>' +
      '<h3 class="cat-name">All ' + count + ' Categories</h3>' +
      '<p class="cat-desc">Browse every service and business on Streets Billboard</p>' +
      '<span class="cat-count">2,500+ listings</span>' +
    '</a>';
  }

  function listingCard(l, catNames) {
    var name = l.name || '';
    var rating = Number(l.rating);
    if (!isFinite(rating)) rating = 0;
    rating = Math.max(0, Math.min(5, rating));
    var reviews = Math.max(0, Math.round(Number(l.reviews) || 0));
    var tags = Array.isArray(l.tags) ? l.tags.filter(function (t) { return t != null && String(t).trim() !== ''; }) : [];
    var catName = l.category_name || (l.category_slug && catNames[l.category_slug]) || '';
    var address = String(l.address || '').trim();
    var country = String(l.country || '').trim();
    var city = String(l.city || '').trim();
    var ward = String(l.ward || '').trim();
    var phone = String(l.phone || '').trim() || ('+' + WA_NUMBER);
    var waText = "Hi, I'd like to enquire about " + name + ' on Streets Billboard.';
    var website = String(l.website || '').trim();
    var siteHref = website || '#';
    var siteAttrs = website ? ' target="_blank" rel="noopener noreferrer"' : '';
    var img = String(l.image_url || '').trim() || (BASE + 'assets/logo-icon.svg');

    var qParts = [];
    var qJoined = address.toLowerCase();
    if (address) qParts.push(address);
    if (city && qJoined.indexOf(city.toLowerCase()) === -1) { qParts.push(city); qJoined += ' ' + city.toLowerCase(); }
    if (country && qJoined.indexOf(country.toLowerCase()) === -1) qParts.push(country);
    var mapsQuery = qParts.join(' ').replace(/[,\s]+/g, ' ').trim();
    var mapsHref = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapsQuery).replace(/%20/g, '+');

    return '<article class="listing-card" data-country="' + esc(country) + '" data-city="' + esc(city) + '" data-ward="' + esc(ward) + '">' +
      '<div class="listing-media">' +
        '<img src="' + esc(img) + '" alt="' + esc(l.image_alt || name) + '" loading="lazy" decoding="async">' +
        (l.badge ? '<span class="listing-badge">' + esc(l.badge) + '</span>' : '') +
      '</div>' +
      '<div class="listing-body">' +
        '<p class="listing-cat">' + esc(catName) + '</p>' +
        '<h3 class="listing-name">' + esc(name) + '</h3>' +
        '<p class="listing-desc">' + esc(l.short_desc || '') + '</p>' +
        '<div class="listing-rating">' +
          '<div class="stars" aria-hidden="true">' + starsHtml(rating) + '</div>' +
          '<span class="rating-score">' + rating.toFixed(1) + '</span>' +
          '<span class="rating-count">(' + reviews.toLocaleString('en-US') + ' ' + (reviews === 1 ? 'review' : 'reviews') + ')</span>' +
        '</div>' +
        (tags.length ? '<div class="listing-tags">' + tags.map(function (t) { return '<span class="listing-tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        (address ? '<p class="listing-address">' + ICON.pin + '<span>' + esc(address) + '</span></p>' : '') +
        '<div class="listing-footer">' +
          '<div class="listing-actions">' +
            '<a class="action-icon" href="tel:' + esc(phone) + '" aria-label="Call ' + esc(name) + '">' + ICON.phone + '</a>' +
            '<a class="action-icon" href="' + esc(waLink(waText)) + '" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ' + esc(name) + '">' + ICON.wa + '</a>' +
            '<a class="action-icon" href="' + esc(siteHref) + '"' + siteAttrs + ' aria-label="Visit website">' + ICON.website + '</a>' +
            '<a class="action-icon" href="' + esc(mapsHref) + '" target="_blank" rel="noopener noreferrer" aria-label="Get directions">' + ICON.directions + '</a>' +
          '</div>' +
          '<a class="listing-more" href="#">Details ' + ICON.chevron + '</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function pricingCard(p) {
    var monthly = fmtPrice(p.monthly_price);
    var annual = fmtPrice(p.annual_price);
    var features = Array.isArray(p.features) ? p.features.filter(function (f) { return f != null && String(f).trim() !== ''; }) : [];
    var popular = Boolean(p.popular);
    var name = p.name || '';
    var waText = String(p.cta_whatsapp_text || '').trim() || ("Hi, I'd like to enquire about the " + name + ' package (' + monthly + '/month) on Streets Billboard.');
    return '<article class="pricing-card' + (popular ? ' popular' : '') + '">' +
      (popular ? '<span class="popular-badge">Most Popular</span>' : '') +
      '<h3 class="plan-name">' + esc(name) + '</h3>' +
      '<p class="plan-desc">' + esc(p.description || '') + '</p>' +
      '<div class="plan-price">' +
        '<span class="price-amount" data-monthly="' + esc(monthly) + '" data-annual="' + esc(annual) + '">' + esc(monthly) + '</span>' +
        '<span class="price-period" data-monthly="/month" data-annual="/year">/month</span>' +
      '</div>' +
      '<ul class="plan-features">' + features.map(function (f) {
        return '<li><span class="feature-check" aria-hidden="true">' + ICON.check + '</span>' + esc(f) + '</li>';
      }).join('') + '</ul>' +
      '<a class="btn ' + (popular ? 'btn-primary' : 'btn-outline') + '" href="' + esc(waLink(waText)) + '" target="_blank" rel="noopener noreferrer">' + esc(p.cta_label || 'Get Started') + '</a>' +
    '</article>';
  }

  function postedHours(it) {
    if (it && it.posted_at) {
      var t = Date.parse(it.posted_at);
      if (isFinite(t)) return Math.max(0, (Date.now() - t) / 3600000);
    }
    var h = Number(it && it.posted_hours);
    return (isFinite(h) && h >= 0) ? h : 1;
  }

  function mkCard(it) {
    var title = it.title || '';
    var price = Math.max(0, Math.round(Number(it.price) || 0));
    var priceLabel = fmtPrice(price);
    var posted = Math.max(0, Math.round(postedHours(it)));
    var img = String(it.image_url || '').trim() || (BASE + 'assets/logo-icon.svg');
    var cat = String(it.category || '');
    var cond = String(it.condition || 'Used');
    var condClass = cond.toLowerCase() === 'new' ? 'mk-badge-new' : 'mk-badge-used';
    var country = String(it.country || '');
    var city = String(it.city || '');
    var ward = String(it.ward || '');
    var seller = String(it.seller || '');
    var badge = String(it.badge || '');
    var negotiable = Boolean(it.negotiable);
    var desc = String(it.description || '');
    var imgAlt = String(it.image_alt || '').trim() || (title + ' for sale' + (city ? ' in ' + city : ''));
    var loc = city || ward || country;

    var badges = '';
    if (badge) badges += '<span class="mk-badge mk-badge-featured">' + ICON.star + esc(badge) + '</span>';
    badges += '<span class="mk-badge ' + condClass + '">' + esc(cond) + '</span>';

    return '<article class="mk-card" tabindex="0" role="button"' +
      ' aria-label="' + esc(title + ', ' + priceLabel + ' - view details') + '"' +
      ' data-id="' + esc(it.id) + '"' +
      ' data-title="' + esc(title) + '"' +
      ' data-price="' + price + '"' +
      ' data-category="' + esc(cat) + '"' +
      ' data-condition="' + esc(cond) + '"' +
      ' data-country="' + esc(country) + '"' +
      ' data-city="' + esc(city) + '"' +
      ' data-ward="' + esc(ward) + '"' +
      ' data-seller="' + esc(seller) + '"' +
      ' data-posted="' + posted + '"' +
      ' data-badge="' + esc(badge) + '"' +
      ' data-negotiable="' + (negotiable ? 'true' : 'false') + '"' +
      ' data-description="' + esc(desc) + '">' +
      '<div class="mk-card-media">' +
        '<img src="' + esc(img) + '" alt="' + esc(imgAlt) + '" loading="lazy" decoding="async">' +
        '<div class="mk-badges">' + badges + '</div>' +
        '<button type="button" class="mk-save" aria-label="Save ' + esc(title) + ' to saved items" aria-pressed="false">' + ICON.heart + '</button>' +
      '</div>' +
      '<div class="mk-card-body">' +
        '<div class="mk-price-row">' +
          '<p class="mk-price">' + esc(priceLabel) + '</p>' +
          (negotiable ? '<span class="mk-neg">Negotiable</span>' : '') +
        '</div>' +
        '<h3 class="mk-card-title">' + esc(title) + '</h3>' +
        '<p class="mk-card-loc">' + ICON.pin +
          '<span class="mk-loc-text">' + esc(loc) + '</span>' +
          '<span class="mk-loc-sep" aria-hidden="true">&middot;</span>' +
          '<span class="mk-card-time">' + esc(postedLabel(posted)) + '</span>' +
        '</p>' +
        '<span class="mk-card-more">Details ' + ICON.chevron + '</span>' +
      '</div>' +
    '</article>';
  }

  function chipsHtml(cats) {
    var html = '<button type="button" class="mk-chip active" data-mk-category="All" aria-pressed="true">All</button>';
    (cats || []).forEach(function (c) {
      html += '<button type="button" class="mk-chip" data-mk-category="' + esc(c.name) + '" aria-pressed="false">' + esc(c.name) + '</button>';
    });
    html += '<span class="mk-chip-divider" aria-hidden="true"></span>' +
      '<button type="button" class="mk-chip mk-chip-saved" id="mk-chip-saved" aria-pressed="false">' + ICON.heart + ' Saved <span class="mk-chip-count" id="mk-saved-count"></span></button>';
    return html;
  }

  /* -------------------------------------------------------- settings: home */
  function applyHomeSettings(s) {
    var pill = document.querySelector('.hero .badge-pill');
    if (pill && s.home_hero_badge != null) {
      var badge = String(s.home_hero_badge).trim();
      if (!badge) pill.style.display = 'none';
      else { pill.style.display = ''; pill.innerHTML = '<span class="badge-dot" aria-hidden="true"></span>' + esc(badge); }
    }
    setHtml(document.querySelector('.hero h1'), s.home_hero_title);
    setText(document.querySelector('.hero .hero-sub'), s.home_hero_sub, true);

    var catTop = document.querySelector('#categories .section-top');
    if (catTop) {
      setText(catTop.querySelector('.section-label'), s.home_categories_label, true);
      setText(catTop.querySelector('.section-heading'), s.home_categories_heading, false);
      setText(catTop.querySelector('.section-sub'), s.home_categories_sub, true);
    }
    var listTop = document.querySelector('#listings .section-top');
    if (listTop) {
      setText(listTop.querySelector('.section-label'), s.home_listings_label, true);
      setText(listTop.querySelector('.section-heading'), s.home_listings_heading, false);
      setText(listTop.querySelector('.section-sub'), s.home_listings_sub, true);
    }
    var priceTop = document.querySelector('#pricing .section-top');
    if (priceTop) {
      setText(priceTop.querySelector('.section-label'), s.home_pricing_label, true);
      setText(priceTop.querySelector('.section-heading'), s.home_pricing_heading, false);
      setText(priceTop.querySelector('.section-sub'), s.home_pricing_sub, true);
    }
    setText(document.querySelector('.toggle-note'), s.home_pricing_note, true);

    var cta = document.getElementById('how-it-works');
    if (cta) {
      setText(cta.querySelector('.section-label'), s.home_cta_label, true);
      setText(cta.querySelector('.cta-heading'), s.home_cta_heading, false);
      setText(cta.querySelector('.cta-text'), s.home_cta_text, true);
    }
  }

  /* ---------------------------------------------------- settings: marketplace */
  function applyMarketplaceSettings(s) {
    setText(document.querySelector('.mk-hero .section-label'), s.marketplace_hero_label, true);
    setHtml(document.getElementById('mk-hero-title'), s.marketplace_hero_title);
    setText(document.querySelector('.mk-hero-sub'), s.marketplace_hero_sub, true);
    setText(document.querySelector('.mk-sell .section-label'), s.marketplace_sell_label, true);
    setText(document.getElementById('mk-sell-title'), s.marketplace_sell_heading, false);
    setText(document.querySelector('.mk-sell-copy p'), s.marketplace_sell_text, true);
  }

  /* ------------------------------------------------------ settings: how it works */
  function applyHiwSettings(s) {
    var sec = document.getElementById('how-it-works');
    if (!sec) return;
    setText(sec.querySelector('.section-label'), s.hiw_label, true);
    setText(sec.querySelector('.cta-heading'), s.hiw_heading, false);
    setText(sec.querySelector('.cta-text'), s.hiw_text, true);
  }

  /* --------------------------------------------------------- hydrate: home */
  function hydrateHome(data) {
    var cats = data.categories || [];
    var catNames = {};
    cats.forEach(function (c) { catNames[c.slug] = c.name; });

    var catGrid = document.querySelector('#categories .category-grid');
    if (catGrid && cats.length) {
      catGrid.innerHTML = cats.map(function (c) { return categoryCard(c, ''); }).join('');
    }

    var listings = data.listings || [];
    var grid = document.querySelector('#listings .listings-grid');
    if (grid && data.listings && data.listings.length) {
      var top = listings.filter(function (l) { return l.top_rated === true; });
      if (!top.length) top = listings.slice(0, 12);
      grid.innerHTML = top.map(function (l) { return listingCard(l, catNames); }).join('');
    }

    var plans = data.pricing_plans || [];
    var pricingGrid = document.querySelector('#pricing .pricing-grid');
    if (pricingGrid && data.pricing_plans && plans.length) {
      pricingGrid.innerHTML = plans.map(pricingCard).join('');
    }
  }

  /* ----------------------------------------------------- hydrate: category */
  function hydrateCategory(data, slug, page) {
    var cats = data.categories || [];
    var base = page.base || '';
    var current = null;
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].slug === slug) { current = cats[i]; break; }
    }
    // Unknown or unpublished category: on a hand-built page keep it as-is, on the
    // generic category.html show a friendly not-found state.
    if (!current) {
      if (!page.generic) return;
      document.title = 'Category not found | Streets Billboard';
      var nfImg = document.querySelector('.hero-category-img');
      if (nfImg) nfImg.style.display = 'none';
      var nfH1 = document.querySelector('.hero-content h1');
      if (nfH1) nfH1.innerHTML = 'Category <span class="accent">not found</span>';
      var nfSub = document.querySelector('.hero-sub');
      if (nfSub) nfSub.textContent = 'We could not find that category. Browse all categories below or head back to the home page to explore the directory.';
      var nfSlide = document.querySelector('.slide-category span:last-child');
      if (nfSlide) nfSlide.textContent = 'All Categories';
      var nfHeading = document.querySelector('#listings .section-heading');
      if (nfHeading) nfHeading.textContent = 'Category not found';
      var nfLabel = document.querySelector('#listings .section-label');
      if (nfLabel) nfLabel.style.display = 'none';
      var nfDesc = document.querySelector('#listings .section-sub');
      if (nfDesc) nfDesc.textContent = 'The category you are looking for may have been renamed or removed.';
      var nfGrid = document.querySelector('#listings .listings-grid');
      if (nfGrid) nfGrid.innerHTML = '';
      var nfOther = document.querySelector('#categories .category-grid');
      if (nfOther) nfOther.innerHTML = cats.map(function (c) { return categoryCard(c, base); }).join('') + allCatCard(base, cats.length);
      return;
    }

    var catNames = {};
    cats.forEach(function (c) { catNames[c.slug] = c.name; });

    document.title = current.name + ' in Botswana | Streets Billboard';
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', current.name + ' — ' + (current.hero_sub || current.card_desc || 'Find trusted businesses on Streets Billboard.'));

    var heroImg = document.querySelector('.hero-category-img');
    if (heroImg) {
      if (current.hero_image) { heroImg.setAttribute('src', current.hero_image); heroImg.style.display = ''; }
      else if (page.generic) heroImg.style.display = 'none';
    }
    var h1 = document.querySelector('.hero-content h1');
    if (h1 && current.hero_title && String(current.hero_title).trim()) h1.innerHTML = current.hero_title;
    var sub = document.querySelector('.hero-sub');
    if (sub && current.hero_sub && String(current.hero_sub).trim()) sub.textContent = current.hero_sub;
    var slideCat = document.querySelector('.slide-category span:last-child');
    if (slideCat) slideCat.textContent = current.name;
    var heading = document.querySelector('#listings .section-heading');
    if (heading) heading.textContent = 'Top Rated ' + current.name;

    var listings = (data.listings || []).filter(function (l) { return l.category_slug === slug; });
    var grid = document.querySelector('#listings .listings-grid');
    if (grid && Array.isArray(data.listings)) {
      grid.innerHTML = listings.map(function (l) { return listingCard(l, catNames); }).join('');
    }

    var otherGrid = document.querySelector('#categories .category-grid');
    if (otherGrid) {
      var others = cats.filter(function (c) { return c.slug !== slug; });
      otherGrid.innerHTML = others.map(function (c) { return categoryCard(c, base); }).join('') + allCatCard(base, cats.length);
    }
  }

  /* ----------------------------------------------- hydrate: all categories */
  function hydrateAllCategories(data) {
    var cats = data.categories || [];
    if (!cats.length) return;
    var grid = document.querySelector('#categories .category-grid');
    if (grid) grid.innerHTML = cats.map(function (c) { return categoryCard(c, ''); }).join('');
  }

  /* ---------------------------------------------------- hydrate: marketplace */
  function hydrateMarketplace(data) {
    var wrap = document.querySelector('.mk-chips');
    if (wrap && Array.isArray(data.marketplace_categories)) {
      wrap.innerHTML = chipsHtml(data.marketplace_categories);
    }
    var grid = document.getElementById('mk-grid');
    if (grid && Array.isArray(data.marketplace_items)) {
      grid.innerHTML = data.marketplace_items.map(mkCard).join('');
    }
  }

  /* ------------------------------------------------------------ render pass */
  function render(data) {
    if (!data || PAGE.type === 'none') return;
    var s = settingMap(data.site_settings);
    if (PAGE.type === 'home') {
      applyHomeSettings(s);
      hydrateHome(data);
    } else if (PAGE.type === 'category') {
      hydrateCategory(data, PAGE.slug, PAGE);
    } else if (PAGE.type === 'categories') {
      hydrateAllCategories(data);
    } else if (PAGE.type === 'marketplace') {
      applyMarketplaceSettings(s);
      hydrateMarketplace(data);
    } else if (PAGE.type === 'hiw') {
      applyHiwSettings(s);
    } else {
      return;
    }
    if (window.SBCMS_PAGE && typeof window.SBCMS_PAGE.refresh === 'function') {
      try { window.SBCMS_PAGE.refresh(); } catch (e) { /* page script errors should not break hydration */ }
    }
  }

  function load(force) {
    return S.public.load(Boolean(force)).then(function (data) {
      if (data) render(data);
      return data;
    }).catch(function (err) {
      // Keep the static content when the backend is unreachable or misconfigured.
      try { console.warn('[Streets Billboard CMS] Could not load live content; showing the built-in content instead.', err); } catch (e) { /* ignore */ }
      return null;
    });
  }

  // Live refresh when the admin app (another tab) edits demo data.
  S.onExternalChange(function () {
    try { S.public.clearCache(); } catch (e) { /* ignore */ }
    load(true);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { load(false); });
  } else {
    load(false);
  }
})();
