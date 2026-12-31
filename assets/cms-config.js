/* ============================================================================
 * Streets Billboard CMS — configuration
 * ----------------------------------------------------------------------------
 * The CMS backend is the Node.js + SQLite server in server/ (run `npm start`).
 *
 * 1. Same-origin deployment (recommended): deploy this whole repository to a
 *    Node host (Render, Railway, VPS…) and run `npm start`. The server serves
 *    the static site AND the API, so no change is needed below.
 * 2. Separate frontend + backend: host the static files anywhere (e.g. GitHub
 *    Pages) and set apiBase to your backend's public URL, e.g.
 *        apiBase: 'https://streets-billboard.onrender.com'
 *    Then add the frontend origin to CORS_ORIGIN on the server and restart it.
 * 3. Static-only hosting with no backend: set enabled: false to keep the public
 *    site on its built-in content and /StreetsAdmin in browser demo mode.
 *
 * The admin page is unlisted (not linked from the public site) and lives at
 * /StreetsAdmin. Administrator logins are created on the server — see CMS.md.
 * ========================================================================== */
window.SB_CMS_CONFIG = {
  enabled: true,   // false = static site + demo admin (no network calls)
  apiBase: '',     // '' = same origin as the site, or 'https://your-backend.example.com'
  timeoutMs: 15000 // API request timeout in milliseconds
};
