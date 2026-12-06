# OG Performance — website

Static, bilingual (Arabic / English) website for OG Performance in red, white and black.

- `index.html` — the page
- `styles.css` — design (RTL-aware)
- `i18n.js` — every text in English and Arabic
- `app.js` — language switch, mobile menu, request form

The request form posts to `https://system.ogoperation.com/api/public/website-request`, which creates the
visitor as a lead client and a new request in the OG system. The system only accepts the form from
`https://ogoperation.com` and `https://www.ogoperation.com` (add more origins with the `WEBSITE_ORIGINS` setting).

No build step: serve the folder as-is (GitHub Pages, Cloudflare Pages, any static host).
