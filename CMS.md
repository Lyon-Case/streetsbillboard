# Streets Billboard CMS

A lightweight content management system for the Streets Billboard site. It manages **business listings, marketplace items and categories, business categories, pricing plans, page copy and images** from one unlisted admin app at **`/StreetsAdmin`**.

The backend is a **custom Node.js + SQLite server** in [`server/`](server/) with **zero npm dependencies** (Node's built-in `node:sqlite`). The same server also serves the static website, so one deployment runs the public site, the API and the admin app.

Public pages stay plain static HTML. When the backend is connected they fetch live content from `/api/public` and re-render themselves; when it is disabled or unreachable they keep the hand-built static content.

---

## Modes

| Mode | When | What happens |
| --- | --- | --- |
| **Live (API)** | `assets/cms-config.js` has `enabled: true` (default) and the Node server is running | Public pages fetch published content from `/api/public`. `/StreetsAdmin` signs in against the server and saves to SQLite. Uploads go to `DATA_DIR/uploads`. |
| **Demo** | `/StreetsAdmin` or any public page with `?cms=demo`, or `enabled: false` in `assets/cms-config.js` | Everything is stored in this browser's `localStorage` (seeded from `assets/cms-seed.js`; uploads as data URLs, max 2 MB). Nothing is shared with visitors. |
| **Static** | `enabled: false` and no `?cms=demo` | Public pages keep their built-in HTML content. `/StreetsAdmin` runs in demo mode. |

> While the backend is unreachable, public pages simply keep their static content. If the site is being hosted frontend-only (e.g. GitHub Pages) with no backend, set `enabled: false` in `assets/cms-config.js`.

---

## Quick start (local)

Requirements: **Node.js 22.5 or newer** (uses the built-in `node:sqlite` module; no `npm install` needed).

```bash
npm start
```

Open **http://localhost:3000** for the site and **http://localhost:3000/StreetsAdmin** for the admin app.

On first start the server automatically:

1. Creates `server/data/streetsbillboard.db` (SQLite) and seeds it from `assets/cms-seed.json` if empty.
2. Creates the first administrator account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`, defaulting to:

| | |
| --- | --- |
| **URL** | `/StreetsAdmin` |
| **E-mail** | `streetsbillboardbw@gmail.com` |
| **Password** | `StreetsBillboard2026!` |

**Change this password before going live** — set `ADMIN_PASSWORD` in the environment before the first start (or run `npm run set-admin -- <email> <new-password>` at any time; it updates the existing account). The default password is only used when the `admins` table is empty.

### Demo mode

Append `?cms=demo` to the admin URL (`/StreetsAdmin/?cms=demo`) or to any public page (`/home.html?cms=demo`). Demo mode works even without the backend (e.g. opening files via a static server). In demo mode:

- Admin login uses the same demo account: `streetsbillboardbw@gmail.com` / `StreetsBillboard2026!` (or click **One-click demo login**).
- Changes are stored in this browser only under `sb-cms-demo-db-v1` (content), `sb-cms-demo-media-v1` (uploads) and `sb-cms-demo-user-v1` (session).
- **Reset demo data** in the admin Overview restores the sample content.

---

## Configuration — `assets/cms-config.js`

```js
window.SB_CMS_CONFIG = {
  enabled: true,   // false = static site + demo admin (no network calls)
  apiBase: '',     // '' = same origin, or 'https://your-backend.example.com'
  timeoutMs: 15000
};
```

- **Same-origin deployment (recommended):** the Node server serves both the site and `/api`, so leave `apiBase: ''`.
- **Separate frontend and backend:** host the static files elsewhere (e.g. GitHub Pages) and set `apiBase` to the backend's public HTTPS URL (no trailing slash). Then set `CORS_ORIGIN` on the server to the frontend origin(s) and restart. Uploaded image URLs are generated as absolute URLs from the request host (or `PUBLIC_BASE_URL`).
- **Static-only hosting:** set `enabled: false` so public pages don't attempt API calls and the admin stays in demo mode.

The service worker never caches `cms-config.js` or `/api/*` responses.

---

## Server environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port (hosts usually set this automatically). |
| `HOST` | `0.0.0.0` | Interface to bind. |
| `DATA_DIR` | `server/data` | Folder for `streetsbillboard.db` and `uploads/`. Point this at a persistent disk in production. |
| `ADMIN_EMAIL` | `streetsbillboardbw@gmail.com` | E-mail used only when creating the very first admin (empty `admins` table). |
| `ADMIN_PASSWORD` | `StreetsBillboard2026!` | Password used only when creating the very first admin. **Set this in production.** |
| `PUBLIC_BASE_URL` | derived from request | Public origin used when building uploaded image URLs, e.g. `https://streets-billboard.onrender.com`. Set it if the server sits behind a proxy that does not forward the public host/proto. |
| `CORS_ORIGIN` | _(none)_ | Comma-separated allowed frontend origins for cross-origin API use, e.g. `https://lyon-case.github.io,https://streetsbillboard.com` (or `*` for any — not recommended with token auth). Not needed for same-origin deployments. |
| `LOG_REQUESTS` | `1` | Set to `0` to silence API request logs. |

You can keep these in a `.env` file locally (see `.env.example`) and run `node --env-file=.env server/index.js`, or set them in your host's dashboard.

---

## Deploying to a cloud host

The server is a standard Node process with **no build step and no npm dependencies**, so it runs on Render, Railway, Fly.io, a VPS, or Docker. The only hard requirement is **persistent storage for `DATA_DIR`** — SQLite and uploaded images live there. Without a persistent disk, data resets whenever the instance restarts/redeploys.

### Render (Web Service)

1. Push this repository to GitHub, then in Render choose **New → Web Service** and connect it.
2. Runtime: **Node** (set `NODE_VERSION=22.18.0` or newer 22.x), Build Command: `npm install` (no-op) or leave empty, Start Command: `npm start`.
3. Add a **Disk** (e.g. name `streets-data`, mount path `/var/data`, 1 GB). Free instances cannot attach disks — use a paid instance or a VPS/Railway volume.
4. Environment variables:
   - `DATA_DIR=/var/data`
   - `ADMIN_EMAIL=streetsbillboardbw@gmail.com`
   - `ADMIN_PASSWORD=<a strong password you choose>`
   - `PUBLIC_BASE_URL=https://<your-service>.onrender.com` (optional if Render forwards the host correctly)
5. Health check path: `/api/health`.
6. Deploy, open `https://<your-service>.onrender.com/StreetsAdmin`, and sign in.

### Railway / VPS / Docker

A `Dockerfile` is included:

```bash
docker build -t streets-billboard .
docker run -d --name streets -p 3000:3000 \
  -v streets-data:/data \
  -e DATA_DIR=/data \
  -e ADMIN_EMAIL=streetsbillboardbw@gmail.com \
  -e ADMIN_PASSWORD='choose-a-strong-password' \
  streets-billboard
```

- **Railway:** deploy the repo (Dockerfile is detected), attach a **Volume** mounted at `/data`, set `DATA_DIR=/data` plus the admin variables. The mount path and `DATA_DIR` must be identical. The Dockerfile intentionally has no `VOLUME` instruction because Railway rejects it during Dockerfile validation; persistence is provided by the Railway Volume.
- **VPS:** run the container above behind Nginx/Caddy with HTTPS, or run `npm start` under `systemd`/`pm2` and set a reverse proxy to port `3000`. Make sure the process has write access to `DATA_DIR`.
- **SQLite note:** run a **single** app instance. Do not enable multi-instance horizontal scaling against the same SQLite file.

### Backups

Everything that changes is inside `DATA_DIR`:

- `streetsbillboard.db` (plus `-wal` / `-shm` while running) — all content and admin accounts.
- `uploads/` — uploaded images.

Stop the server (or use `sqlite3 .backup`) and copy `DATA_DIR` to back it up. To restore, put the files back and start the server.

---

## Admin accounts

- `npm run set-admin -- <email> <password>` creates the account or updates its password (password must be at least 6 characters). Run it where the database lives (set `DATA_DIR` first if using a custom path).
- `node server/cli.js list-admins` lists admin accounts.
- There is no public sign-up. Sessions are random 256-bit tokens, stored hashed in SQLite, valid for 30 days; sign out revokes the token. Sign-in attempts are rate-limited (20 failures per 15 minutes per IP).
- `/StreetsAdmin` is unlisted (no links on the public site), has `noindex, nofollow`, `X-Robots-Tag: noindex, nofollow`, and `robots.txt` disallows `/StreetsAdmin`. It requires valid credentials to read or change anything.
- Forgot password: run `npm run set-admin -- streetsbillboardbw@gmail.com 'new-password'`.

---

## Managing content

The admin app (`/StreetsAdmin`) has these sections:

| Section | What you can manage |
| --- | --- |
| **Overview** | Content counts, quick shortcuts, demo reset. |
| **Business Listings** | Create/edit/delete listings, publish/unpublish, slug, category, description, rating/reviews, tags, location, phone/WhatsApp/website, featured/top-rated flags, image upload. |
| **Marketplace Items** | Create/edit/delete items, category, price, condition (New/Used), location, seller, negotiable, badge, published, image upload. |
| **Categories** | Business categories (slug, name, card copy, icon, hero title/sub/image, order, published) and Marketplace categories (add/rename/delete). Deleting a business category keeps its listings and moves them to “No category” (reassign them first if you prefer). |
| **Pricing Plans** | Plan name, description, monthly/annual price, features, popular badge, CTA label/WhatsApp text, active toggle, order. |
| **Site Content** | Editable text settings (home hero copy, section headings, stats, footer, contact details, page copy…). |
| **Media Library** | View uploaded images, copy URLs, upload new images, delete images. |

New business categories automatically get a public page at `category.html?slug=<slug>`. The 12 categories that ship with hand-built pages (`categories/<slug>.html`) continue to use those. Marketplace items and listings without a dedicated built-in page work as before.

Images: JPG, PNG, WebP, GIF, SVG, AVIF, max 5 MB (live) / 2 MB (demo). Files are stored in `DATA_DIR/uploads/` with randomized names and served at `/uploads/<file>`. SVGs are served with a restrictive sandbox CSP.

### Public hydration

`assets/cms-public.js` loads content on these pages:

- `index.html` / `home.html` — categories, top-rated listings, pricing plans, stats, hero copy
- `categories/<slug>.html` and `category.html?slug=<slug>` — category hero, listings, other categories, not-found state
- `all-categories.html` — category grid
- `marketplace.html` — categories/chips, items, hero & sell copy
- `how-it-works.html` — intro copy
- `contact.html` is intentionally header/footer only (contact details come from static markup; footer e-mail is `streetsbillboardbw@gmail.com`)

`assets/category.js` and `assets/marketplace.js` handle delegated interactions and expose `window.SBCMS_PAGE.refresh()` so the admin's content changes re-render without a reload.

Note: `index.html` and `home.html` are the same page — keep them byte-identical when editing either.

---

## API reference

All API responses are JSON. Admin endpoints require `Authorization: Bearer <token>` from `POST /api/auth/login`.

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Service health/version. |
| `POST /api/auth/login` | Public | `{ email, password }` → `{ token, user }`. |
| `POST /api/auth/logout` | Bearer | Revoke the current token. |
| `GET /api/auth/me` | Bearer | Current admin `{ user }`. |
| `GET /api/public` | Public | All **published/active** rows for the six content tables. |
| `GET /api/db/:table` | Bearer | All rows (including drafts) for `categories`, `listings`, `marketplace_categories`, `marketplace_items`, `pricing_plans`, `site_settings`. |
| `POST /api/db/:table` | Bearer | Create a row (returns the saved row; `409` on duplicate slug/ID/name). |
| `PATCH /api/db/:table/:id` | Bearer | Update a row by primary key (`slug` for categories, `id` for listings/items/plans, `name` for marketplace categories, `key` for settings). Renaming a marketplace category updates its items. |
| `DELETE /api/db/:table/:id` | Bearer | Delete a row. |
| `GET /api/media` | Bearer | List uploaded images `{ name, url, created_at, size }`. |
| `POST /api/media?name=<filename>` | Bearer | Raw image body with `Content-Type: image/...` (max 5 MB) → saved upload. |
| `DELETE /api/media?name=<name>` | Bearer | Delete an uploaded image. |
| `GET /uploads/<file>` | Public | Serve an uploaded image (CSP-sandboxed, immutable cache). |

Errors use `{ "error": "message" }` with appropriate status codes (`400`, `401`, `404`, `409`, `413`, `415`, `429`, `500`).

---

## Server layout

```
package.json          scripts: start, dev, seed, set-admin
Dockerfile            container image for Railway / VPS / Fly.io
.env.example          environment template
server/
  index.js            HTTP server: static files, /api routes, uploads, CORS, auth
  db.js               SQLite schema, validation, CRUD, seeding, password hashing
  cli.js              seed / set-admin / list-admins commands
  data/               runtime data (gitignored): SQLite DB + uploads
assets/
  cms-config.js       frontend configuration (apiBase / enabled)
  cms-store.js        client adapter: live API backend + localStorage demo backend
  cms-public.js       public page hydration
  admin.js / admin.css  admin app (built from parts — see note below)
  cms-seed.js / .json seed content used by server and demo mode
StreetsAdmin/
  index.html          admin app shell (served at /StreetsAdmin)
category.html         generic page for CMS-created business categories
```

`assets/admin.js` is assembled from source parts in `C:\tmp\opencode\admin_parts\*.js` with `python C:\tmp\opencode\concat_admin.py`. If those temp parts aren't available, edit `assets/admin.js` directly (it is plain, unminified JS) and re-run `node --check assets/admin.js`.

---

## Maintenance commands

```bash
npm start                                         # run API + static site
npm run dev                                       # same with node --watch
npm run seed                                      # upsert assets/cms-seed.json into the DB
npm run set-admin -- streetsbillboardbw@gmail.com 'new-password'
node server/cli.js list-admins
```

`npm run seed` is safe to re-run: it upserts the shipped categories, listings, marketplace categories/items, pricing plans and site settings by their primary keys (it does not delete records you added, but it overwrites matching seed rows). Run it after changing `assets/cms-seed.json` or when starting from an existing database that is missing content.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Public pages show old/static content | Confirm the server is running and `assets/cms-config.js` has `enabled: true` (and `apiBase` correct if the frontend is hosted separately). Hard-refresh or clear the service worker cache after upgrading. |
| Admin says “Network error — could not reach the CMS server” | The backend isn't running at the configured `apiBase` (or the site is opened from a static-only server). Run `npm start`, or use `/StreetsAdmin/?cms=demo` for local preview. |
| Admin login says “Incorrect e-mail or password” (live) | Check the account with `node server/cli.js list-admins`; reset with `npm run set-admin -- <email> <password>`. In demo mode use `streetsbillboardbw@gmail.com` / `StreetsBillboard2026!`. |
| Login says “Failed to fetch” from a separately hosted frontend | Add the frontend origin (scheme + host + port, no trailing slash) to `CORS_ORIGIN` on the server and restart it. |
| Uploaded image URL points at localhost in production | Set `PUBLIC_BASE_URL` to the public backend origin and restart. |
| Data disappears after redeploy (Render/Railway) | `DATA_DIR` is not on a persistent disk/volume. Attach a disk, mount it (e.g. `/var/data`), set `DATA_DIR` to that path, redeploy. |
| “Too many sign-in attempts” | Wait 15 minutes, or restart the server to clear the in-memory rate-limit table. |
| Port already in use locally | `PORT=3100 npm start` (PowerShell: `$env:PORT=3100; npm start`). |

---

## Go-live checklist

1. Deploy the server to your host with a persistent disk mounted and `DATA_DIR` set.
2. Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` **before first boot**, or run `npm run set-admin -- …` after.
3. If the frontend is hosted separately, set `apiBase` in `assets/cms-config.js` and `CORS_ORIGIN` on the server.
4. Visit `/StreetsAdmin`, sign in, change any content, and confirm it appears on the public pages.
5. Confirm `/api/health` returns `{ "ok": true }` and robots/noindex rules are active (`/robots.txt`).
6. Back up `DATA_DIR` regularly.
