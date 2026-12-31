# Saugeen Sites demo

This is a static website mockup with example prices and placeholder branding.
The landing page uses scroll-driven animation. `/dashboard/` contains a mock client portal, and `/sample-client-site/` is a sample website for a fictional café.

Sign-in, editing, and payments are demonstrations only; no real accounts or transactions are created.
All fonts and assets are bundled locally. Serve this directory with any static web server; no build step is required.
Unknown paths should return `404.html`. When the site is hosted, a root `404.html` disables the default SPA fallback so missing routes respond with HTTP 404.

`README.md` and `ASSET_VERSION` stay in the repo for developers. The hosted site returns HTTP 404 for those paths so internal notes are not public.

## Cache-busting

The hosted site serves JavaScript and CSS with a long browser cache by default. After a change to any script or stylesheet:

1. Increment the number in `ASSET_VERSION`.
2. Update every `?v=` query on script and stylesheet tags in the HTML files to that same number (`brand.js`, `styles.css`, `scroll-landing.css`, `scroll-landing.js`, `dashboard/script.js`, `dashboard/tour.js`, `sample-client-site/styles.css`, and `sample-client-site/script.js`).
3. Keep `_headers` in the site root. It sets `Cache-Control: no-cache` on HTML, JS, and CSS so browsers revalidate those files. Fonts and images keep the default cache.

The current asset version is `7`.

Live demo: https://demo.georgecap.net
