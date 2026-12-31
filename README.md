# Saugeen Sites demo

This is a static website mockup with example prices and placeholder branding.
The landing page uses scroll-driven animation. `/dashboard/` contains a mock client portal, and `/sample-client-site/` is a sample website for a fictional café.

Sign-in, editing, and payments are demonstrations only; no real accounts or transactions are created.
All fonts and assets are bundled locally. Serve this directory with any static web server; no build step is required.
Unknown paths should return `404.html`. On Cloudflare Pages, a root `404.html` disables the default SPA fallback so missing routes respond with HTTP 404.

Live demo: https://demo.georgecap.net
