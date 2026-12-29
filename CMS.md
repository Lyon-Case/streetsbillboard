# Streets Billboard CMS

A lightweight content management system for the Streets Billboard site. It manages **business listings, marketplace items and categories, business categories, pricing plans, page copy and images** from a single unlisted admin app (`/StreetsAdmin`) backed by [Supabase](https://supabase.com) (Postgres + Auth + Storage).

The public pages stay plain static HTML. When Supabase is configured they fetch the live content and re-render themselves; when it is not configured (or unreachable) they simply keep the hand-built static content, so the site never breaks.

---

## Modes

| Mode | When | What happens |
| --- | --- | --- |
| **Static** | `assets/cms-config.js` is empty | Public pages keep their built-in content. No network calls. |
| **Demo** | `/StreetsAdmin` with no Supabase config, or any public page with `?cms=demo` | Everything is stored in this browser's `localStorage`, seeded with the sample content. Great for trying the CMS or previewing edits without a backend. |
| **Supabase** | `assets/cms-config.js` has a Project URL + anon key | Live content from Postgres, real auth and Storage uploads. Changes appear for every visitor. |

### Try it now (demo mode)

1. Open **`/StreetsAdmin`** (`StreetsAdmin/index.html`) and sign in with the demo administrator account:
   - **E-mail:** `streetsbillboardbw@gmail.com`
   - **Password:** `StreetsBillboard2026!`
   - (Or just click **One-click demo login**, which fills these in for you.)
2. Edit anything — add a listing, change a price, rewrite the home headline.
3. Preview the public site by adding **`?cms=demo`** to any page URL, e.g. `home.html?cms=demo`, `marketplace.html?cms=demo`, `categories/food-restaurants.html?cms=demo`, `category.html?slug=<slug>&cms=demo`.
   - Open the admin and the public page in two tabs: demo edits refresh the open public page live.
4. To restore the sample content, use **Reset demo data** on the admin Overview.

Demo data lives in `localStorage` under `sb-cms-demo-db-v1` (content), `sb-cms-demo-media-v1` (uploaded images as data URLs, max 2 MB each) and `sb-cms-demo-user-v1` (session). It is per browser/device and never touches the real site.

---

## Connect Supabase (go live)

1. **Create a project** at [supabase.com](https://supabase.com) (free tier is enough to start).
2. **Create the database.** In the Supabase dashboard open **SQL Editor** and run, in order:
   1. `supabase/schema.sql` — tables, indexes, `updated_at` triggers, Row Level Security policies, the public `media` storage bucket and its policies.
   2. `supabase/seed.sql` — the current site content (36 listings, 47 marketplace items, 11 marketplace categories, 12 business categories, 4 pricing plans, 25 editable copy fields). Safe to re-run.
3. **Create the admin user.** Go to **Authentication → Users → Add user**, enter **`streetsbillboardbw@gmail.com`** and a password you choose, and enable **Auto Confirm User** (or confirm the user afterwards). Open the user and copy its **UUID**.
4. **Grant admin access.** In the SQL Editor run:

   ```sql
   insert into public.admins (user_id) values ('<paste-user-uuid-here>') on conflict do nothing;
   ```

   Only users listed in `public.admins` can write content. Everyone else can only read published rows.
5. **Point the site at the project.** Open **Project Settings → API** and copy the **Project URL** and **anon public** key into `assets/cms-config.js`:

   ```js
   window.SB_CMS_CONFIG = {
     supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
     supabaseAnonKey: 'eyJhbGciOi...',
     mediaBucket: 'media'
   };
   ```
6. **Sign in** at `/StreetsAdmin` with **`streetsbillboardbw@gmail.com`** and the password you set in Supabase. The login screen shows a green “Live · connected to Supabase” pill when the config is valid. From then on the demo password above no longer works — Supabase Auth handles sign-in.

Deploy the updated `assets/cms-config.js` together with the site. The anon key is designed to be public — Row Level Security is what protects writes.

### What the schema creates

| Table | Purpose |
| --- | --- |
| `categories` | Business categories (slug PK, card text, icon SVG, hero title/sub/image, sort order, published). |
| `listings` | Business listings (UUID PK, unique slug, category FK, description, image, badge, rating, reviews, tags, location, phone/WhatsApp/website, `featured`, `top_rated`, `published`, sort order). |
| `marketplace_categories` | Marketplace filter chips (name PK, sort order). |
| `marketplace_items` | Marketplace items (text id PK, title, price, condition, category FK, seller, location, badge, negotiable, description, image, `posted_at`, `published`, sort order). |
| `pricing_plans` | Pricing cards (text id PK, monthly/annual price, description, features, `popular`, CTA label + WhatsApp message, `active`, sort order). |
| `site_settings` | Editable page copy as `key` → `value` rows grouped by page. |
| `admins` | UUIDs of auth users allowed to write. |

A private `public.is_admin()` helper function backs the RLS policies. Storage bucket `media` is public-read, 5 MB limit, image MIME types only; uploads from the admin land in the `uploads/` folder.

---

## Using the admin

Open `/StreetsAdmin` (`StreetsAdmin/index.html`). The page is unlisted: there is no Admin link anywhere on the public site, it carries `noindex, nofollow`, and `robots.txt` disallows it. Only users signed in as an admin (listed in `public.admins`) can change content; everyone else sees only the sign-in screen.

| Section | What you can do |
| --- | --- |
| **Overview** | Counts, recent marketplace items, category bars, quick actions, demo notice / **Reset demo data**. |
| **Listings** | Create, edit, delete, search and filter business listings. Toggle **Published** inline (draft listings disappear from the public site immediately). **Top rated** listings appear in the home page “Top Rated” grid; **badge** text (e.g. “Featured”) shows on the card. Upload an image or paste a URL. |
| **Marketplace** | Create, edit, delete and publish/unpublish marketplace items. Fields include price, condition (New/Used), negotiable, category, badge, seller, location, description, image and posting date. Items are ordered newest first on the public page. |
| **Categories** | **Business categories**: edit name, card description, count label, sort order, hero headline/sub/image, icon SVG and published state; add new categories. **Marketplace categories**: add, rename (items follow automatically) and delete (items stay, uncategorised). |
| **Pricing Plans** | Edit or add plans: name, description, monthly + annual price, features (one per line), “Most Popular” flag, button label, pre-filled WhatsApp message, active toggle, sort order. The monthly/annual switch on the home page reads both price columns. |
| **Site Content** | Plain-text / HTML fields grouped by page (Home, Marketplace, How It Works). Save a group to publish. Leaving an optional field (label, subtext, note) empty hides that element on the page. HTML fields (home hero headline, marketplace hero title, category hero headline) accept markup such as `<span class="accent">…</span>` and `<br>`. |
| **Media Library** | Upload images, copy their URL, delete them. Uploads from any form also appear here. Supabase limit is 5 MB per image; demo mode stores images in the browser (max 2 MB). |

Small conveniences:

- **Search / filter** in Listings and Marketplace, plus category and status filters.
- **Publish toggles** save instantly with a toast.
- **Copy URL** on media cards.
- **View site** / **Open page** shortcuts in the header and section heads.
- **Refresh** button reloads all data from the backend.

### How categories map to pages

- The **12 built-in categories** have hand-built pages at `categories/<slug>.html` (e.g. `categories/food-restaurants.html`). Editing them in the admin updates those pages live (hero image/headline/subtext, listings, “other categories” grid, page title).
- **New categories** added in the admin get an automatic page at **`category.html?slug=<slug>`** — no code needed. Cards on the home page, All Categories page and category pages link there automatically.
- If a built-in category is unpublished or deleted, its static page falls back to its original hand-built content. A deleted or unknown slug on `category.html` shows a “Category not found” state with links to all categories.
- Deleting a business category keeps its listings (they move to “No category”). Deleting a marketplace category keeps its items (they become uncategorised).
- Without a CMS configured (static mode), `category.html` redirects built-in slugs to their `categories/<slug>.html` page and anything else to `all-categories.html`.

### Where content appears on the public site

| Admin data | Public location |
| --- | --- |
| Categories (published) | Home category grid, All Categories grid, “Explore Other Categories” on category pages, category page hero. |
| Listings with **Top rated** | Home “Top Rated” grid (if none are flagged, the first 12 published listings are used). |
| Listings by category | Their category page (`categories/<slug>.html` or `category.html?slug=<slug>`). |
| Pricing plans (active) | Home pricing grid; monthly/annual toggle uses `data-monthly` / `data-annual`. |
| Marketplace items (published) | Marketplace grid, chips, filters, search, sort, saved items and detail popup. |
| Marketplace categories | Marketplace filter chips (in sort order). |
| Site settings → Home | Hero badge/title/subtext, section labels/headings/subtexts for Categories, Listings and Pricing, annual billing note, home “Get Your Business Listed” CTA. |
| Site settings → Marketplace | Hero label/title/subtext and the “Got something to sell?” band. |
| Site settings → How It Works | “List Your Business” CTA label/heading/text on `how-it-works.html`. |

`contact.html` is not hydrated — it only carries the shared header/footer and the Admin link.

---

## How it works (for developers)

```
assets/cms-config.js   Supabase URL + anon key (edit this to go live)
assets/cms-store.js    window.SBCMS — auth, db, storage, public data loader (Supabase + demo backends)
assets/cms-public.js   Public page hydration (re-renders cards, grids, copy on load and on live updates)
assets/cms-seed.js     Sample content (window.SB_CMS_SEED) + assets/cms-seed.json (same data as JSON)
assets/admin.css/.js   Admin app (StreetsAdmin/index.html, served at /StreetsAdmin)
supabase/schema.sql    Tables, RLS, storage bucket
supabase/seed.sql      Sample content as SQL
category.html          Generic category page for categories created in the CMS
```

- **Scripts on public pages:** every public page except `contact.html` loads `cms-config.js`, `cms-store.js`, `cms-public.js` before `</body>`. Page scripts (`category.js`, `marketplace.js`, inline home script) expose `window.SBCMS_PAGE.refresh()` so card event handling, filtering and modals keep working after the CMS re-renders the DOM.
- **Static fallback:** `cms-public.js` exits immediately when `SBCMS.mode === 'static'`. In Supabase mode, failed requests log a console warning and leave the static markup in place.
- **Caching:** Supabase public data is cached in `sessionStorage` (`sb-cms-public-cache-v1`) for 30 seconds. Demo mode always reads fresh data. `SBCMS.public.clearCache()` clears it.
- **Live refresh:** in demo mode the admin broadcasts changes (BroadcastChannel `sb-cms-demo` + a `sb-cms-demo-rev-v1` storage event); open public pages clear the cache and re-hydrate. In Supabase mode, changes appear on the next page load (or after the 30 s cache expires).
- **Storage:** uploads go to the `media` bucket under `uploads/<timestamp>-<random>-<filename>`. `SBCMS.storage.listMedia()` lists that folder; `removeMedia()` deletes a file.
- **Service worker:** `sw.js` precaches the public pages, `StreetsAdmin/index.html`, `category.html` and the CMS scripts. `assets/cms-config.js` and `assets/cms-seed.*` are deliberately **not** intercepted by the service worker, so config/seed edits take effect on the next load. Bump `CACHE_NAME` in `sw.js` whenever you deploy changes to cached assets.

### Re-seeding

`supabase/seed.sql` upserts every row by primary key and does not delete anything you created afterwards — safe to re-run after pulling updates. `Reset demo data` only affects demo mode (`localStorage`).

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Admin login says invalid credentials | Check the user exists under **Authentication → Users** and is confirmed. In demo mode sign in with `streetsbillboardbw@gmail.com` / `StreetsBillboard2026!` (or use **One-click demo login**). |
| “new row violates row-level security policy” | The signed-in user's UUID is missing from `public.admins`. Run the `insert into public.admins …` statement from step 4. |
| Uploads fail with “Bucket not found” / policy error | Re-run `supabase/schema.sql` — it creates the `media` bucket and its policies. |
| Public pages still show old content | Wait 30 s or reload (session cache); confirm `assets/cms-config.js` has the right URL/key; check the browser console for `[Streets Billboard CMS]` warnings. |
| Admin changes not visible on public pages | Without Supabase configured, public pages only use demo data when opened with `?cms=demo`. With Supabase, make sure the row is **Published/Active**. |
| Demo data looks wrong after experimenting | Admin → Overview → **Reset demo data** (or clear `sb-cms-demo-*` keys in localStorage). |
| Old assets after a deploy | Bump `CACHE_NAME` in `sw.js` and redeploy; the service worker clears older caches on activate. |
