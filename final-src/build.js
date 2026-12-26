// node final-src/build.js <output folder> <address of that folder> [--live]
// The approved site (Omar's final page, 26 Dec 2026), made ready to serve. pages/ and static/ are his files as delivered;
// everything we add on top is in this file and in add/. Without --live every page is noindex.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const OUT = path.resolve(process.argv[2]), BASE = process.argv[3].replace(/\/?$/, '/'), LIVE = process.argv.includes('--live');
const at = (...p) => path.join(__dirname, ...p), read = (...p) => fs.readFileSync(at(...p), 'utf8');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : path.join(d, e.name)));
// a replacement that must find its text: a new delivery that changes it stops the build instead of quietly losing the change
const english = require('./en/en.js'), facts = require('./add/facts.js');
const swap = (s, from, to, name) => { if (!(from instanceof RegExp ? from.test(s) : s.includes(from))) throw new Error(`not found: ${name}`); return s.replace(from, to); };

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(at('static'), OUT, { recursive: true, filter: (f) => !path.basename(f).startsWith('.') });
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); };

// ── scripts and styles ──
// ?d=2: browsers that kept the font from the old address would refuse it on the domain
// the font: Thmanyah from the system's server (its files are not ours to publish in a public repository)
let css = read('static', 'styles.css');
for (const w of ['Regular', 'Medium', 'Bold', 'Black']) css = swap(css, new RegExp(`src: local\\("thmanyahsans-${w}"\\)[^;]*;`), `src: url('https://system.ogoperation.com/fonts/thmanyahsans-${w}.woff2?d=2') format('woff2');`, `font ${w}`);
put('styles.css', css);
put('v3.css', `${read('static', 'v3.css')}\n${read('add', 'add.css')}`);
// videos play inside the page from Vimeo; the draft played copies because its host blocks Vimeo
put('work.js', swap(read('static', 'work.js'), /  const COPIES = [\s\S]*?\n  const player = [\s\S]*?\n  };\n/, `  const player = (key, title) => Object.assign(document.createElement('iframe'), { src: window.OG_VIMEO(ids[key]), allow: 'autoplay; fullscreen; picture-in-picture', title });\n`, 'player'));
fs.copyFileSync(at('add', 'og-share-en.jpg'), path.join(OUT, 'og-share-en.jpg'));
put('thanks.js', read('add', 'thanks.js'));

const VER = walk(OUT).filter((f) => /\.(css|js)$/.test(f)).sort().reduce((h, f) => h.update(fs.readFileSync(f)), crypto.createHash('sha1')).digest('hex').slice(0, 8);

// ── pages ──
const urls = [];
for (const file of walk(at('pages'))) {
  const rel = path.relative(at('pages'), file).split(path.sep).join('/');
  let h = fs.readFileSync(file, 'utf8');
  h = swap(h, 'window.OG_DEMO=true;', '', `${rel}: demo switch`);
  h = swap(h, /<script src="[^"]*preview\.js"><\/script>/, '', `${rel}: preview tool`);
  if (rel === 'index.html') {
    // the client logos move: the carousel in ui.js needs a second, hidden set to loop without a gap
    h = swap(h, /<ul class="logo-wall" aria-label="([^"]*)">([\s\S]*?)<\/ul><\/div><\/section>/, (_, label, items) => {
      const lazyOff = items.replaceAll(' loading="lazy"', '');
      const copy = lazyOff.replaceAll('<li>', '<li aria-hidden="true">').replace(/alt="[^"]*"/g, 'alt=""');
      return `</div><div class="logos-marquee" dir="ltr" tabindex="0" role="group" aria-label="${label}"><ul class="logos">${lazyOff}${copy}</ul></div></section>`;
    }, 'client logos');
  }
  if (rel === 'index.html') {
    // his page shows 160 and 250 as the prices after the offer, but the form's list did not know them and would go back to 80 and 150
    h = swap(h, '"price": 80, "each": true, "ask": "تصميم 80، كاروسيل 200"', '"price": 80, "was": 160, "each": true, "ask": "تصميم 80، كاروسيل 200"', 'design price');
    h = swap(h, /("key": "design"[^}]*"askWas": )""/, '$1"تصميم 160، كاروسيل 200"', 'design price after');
    h = swap(h, '"price": 150, "each": true', '"price": 150, "was": 250, "each": true', 'editing price');
  }
  if (rel === 'thanks.html') h = swap(h, /<script>\{const q=new URLSearchParams[\s\S]*?<\/script>/, '<script src="thanks.js"></script>', 'thank-you script');
  // the guide on choosing an agency, linked from every footer
  h = swap(h, /(<a href="([^"]*)market\/index\.html">سوق الإمارات بالأرقام<\/a>)/, '$1<a href="$2choose-agency/index.html">كيف تختار شركة تسويق؟</a>', `${rel}: footer`);
  // the welcome email often lands under Promotions in Gmail
  if (rel === 'thanks.html') {
    const parts = h.split('اختر الموعد</a></div>');
    if (parts.length !== 3) throw new Error('not found: thank-you buttons');
    h = parts.join('اختر الموعد</a></div><p class="hero-sub mail-note">أرسلنا لك رابط الحجز بالإيميل أيضًا. إذا لم تجده، ابحث عنه في قسم العروض (Promotions) أو الرسائل غير المرغوبة.</p>');
  }
  // clean addresses: work/index.html -> work/
  h = h.replace(/href="((?:[\w.-]+\/)*)index\.html(#[^"]*)?"/g, (_, dir, hash = '') => `href="${dir || './'}${hash}"`);
  h = h.replace(/((?:src|href)="[^":]+\.(?:css|js))"/g, `$1?v=${VER}"`);
  h = swap(h, '<link rel="stylesheet"', ['Regular', 'Black'].map((w) => `<link rel="preload" href="https://system.ogoperation.com/fonts/thmanyahsans-${w}.woff2?d=2" as="font" type="font/woff2" crossorigin>`).join('') + '<link rel="stylesheet"', `${rel}: styles`);
  // the icon in every size: Google and older browsers ask for the .ico, phones for the apple one. Raise ?i= when it changes.
  h = swap(h, /<link rel="icon" href="([^"]*)favicon\.svg" type="image\/svg\+xml">/, '<link rel="icon" href="$1favicon.ico?i=2" sizes="32x32"><link rel="icon" href="$1favicon.svg?i=2" type="image/svg+xml"><link rel="icon" href="$1favicon-96.png?i=2" type="image/png" sizes="96x96"><link rel="apple-touch-icon" href="$1apple-touch-icon.png?i=2">', `icon in ${rel}`);
  const page = rel.replace(/index\.html$/, ''), up = '../'.repeat(rel.split('/').length - 1);
  const versions = { ar: h, en: english(h, rel) };
  for (const [lang, html] of Object.entries(versions)) {
    const folder = lang === 'en' ? 'en/' : '', url = BASE + folder + page;
    // the language button, on every page, opens the same page in the other language
    const other = lang === 'en' ? { href: `../${up}${page}`, code: 'ar', name: 'العربية' } : { href: `${up}en/${page}`, code: 'en', name: 'English' };
    let o = swap(html, '<div class="nav-actions">', `<div class="nav-actions"><a class="lang" href="${other.href}" lang="${other.code}" hreflang="${other.code}">${other.name}</a>`, `${rel}: header`);
    if (rel !== 'thanks.html') {
      const title = o.match(/<title>([^<]*)/)[1], desc = o.match(/name="description" content="([^"]*)"/)?.[1] ?? '';
      urls.push(url);
      const alt = [['ar', page], ['en', `en/${page}`], ['x-default', page]].map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${BASE}${u}">`).join('');
      o = swap(o, '</title>', `</title><link rel="canonical" href="${url}">${alt}<meta property="og:type" content="website"><meta property="og:locale" content="${lang}_AE"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}og-share-${lang}.jpg"><meta name="twitter:card" content="summary_large_image">${facts({ BASE, url, page, lang, title, desc })}`, `${rel}: title`);
      if (LIVE) o = swap(o, '<meta name="robots" content="noindex, nofollow">', '', `${rel}: robots`);
    }
    put(folder + rel, o);
  }
}
if (LIVE) {
  put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.sort().map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
}
console.log(`${urls.length + 2} pages, version ${VER}${LIVE ? ', live' : ', noindex'} -> ${OUT}`);
