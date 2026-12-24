# OG Performance — website

Static, bilingual (Arabic / English) website for OG Performance in red, white and black.

- `templates/home.html` and `templates/home-texts.json`: the home page and its texts in Arabic and English
- `build.js`: writes `index.html` (Arabic) and `en/index.html` (English). Run `node build.js` after every change to the
  template or texts, and `node build.js --check` before publishing: it compares the prices with the system's menu
- `home.css`, `app.js`: the home page's design, services and form
- `thanks.html`, `thanks.js`, `i18n.js`, `styles.css`: the thank-you and booking page
- `site.js`: settings, visitor source and the Meta Pixel (both pages)

The request form posts to `https://system.ogoperation.com/api/public/lead`, which creates the
visitor as a lead client and a new request in the OG system. The system only accepts the form from
`https://ogoperation.com` and `https://www.ogoperation.com` (add more origins with the `WEBSITE_ORIGINS` setting).

Serve the folder as-is (GitHub Pages, Cloudflare Pages, any static host).
