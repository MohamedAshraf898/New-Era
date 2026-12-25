// Writes the home page from templates/home.html and templates/home-texts.json: Arabic at /, English at /en/.
//   node build.js          write index.html and en/index.html
//   node build.js --check  compare the prices with the system's menu (run it before publishing: they must match)
const fs = require('fs');
const path = require('path');

const SITE = process.env.SITE || 'https://mohamedashraf898.github.io/New-Era'; // the final domain goes here
const NOINDEX = true; // false once the final domain is live
const WORK = false; // true once /work/ and its pages exist: until then their links go to sections of this page
const V = 41; // raise after every change to a css or js file

const texts = JSON.parse(fs.readFileSync(path.join(__dirname, 'templates/home-texts.json'), 'utf8'));
const template = fs.readFileSync(path.join(__dirname, 'templates/home.html'), 'utf8');

// The seven services. id: the system's menu item. A service the menu does not have yet (id null) is found by its name
// when someone adds it there. price is the fallback shown at once; the page then reads the system's own prices.
const SERVICES = [
  { key: 'shoot', id: 'svc2c4eaa528805512d5f4693', price: 750 },
  { key: 'store', id: 'svc10bbeeaffddc1cc33adc66', price: 999 },
  { key: 'ads', id: 'svc32bac4eb910bb6838efc33', price: 1000, monthly: true },
  { key: 'social', id: 'svc86dc2e3d73038667b0202e', price: 1500, monthly: true },
  { key: 'design', id: null, price: 80, each: true },
  { key: 'edit', id: null, price: 150, each: true },
  { key: 'brand', id: null, price: 2500 },
];
const LOGOS = [['maz', 'MAZ', 'MAZ', 253, 160], ['cloud-home', 'كلاود هوم', 'Cloud Home', 185, 160], ['baynounah', 'تمور بينونة', 'Baynounah Dates', 194, 63], ['mazzah', 'مزة', 'Mazzah', 234, 160], ['dropgear', 'دروب جير', 'Dropgear', 632, 160], ['najd-mill', 'مطحنة نجد', 'Najd Mill', 225, 160], ['limoona', 'ليمونة', 'Limoona', 813, 160], ['jukhat-aloud', 'جخة العود', 'Jukhat Aloud', 129, 160]];
// texts the page needs that are not in home-texts.json: labels for screen readers, and the form's error messages
const EXTRA = {
  ar: { 'x.home': 'أوبريشن جين، الرئيسية', 'x.nav': 'الرئيسية', 'x.cloud': 'كلاود هوم', 'x.bay': 'تمور بينونة', 'x.mock': 'شكل توضيحي لحساب العميل', 'x.mode': 'نوع الطلب', 'x.cc': 'مفتاح الدولة', 'f.sending': 'جاري الإرسال…', 'e.generic': 'حدثت مشكلة. حاول مرة أخرى، أو راسلنا على team@ogoperation.com.', 'e.limit': 'لقد أرسلت أكثر من طلب بالفعل، سنتواصل معك قريبًا.' },
  en: { 'x.home': 'Operation-Gen, home', 'x.nav': 'Main', 'x.cloud': 'Cloud Home', 'x.bay': 'Baynounah Dates', 'x.mock': 'Illustration of a client account', 'x.mode': 'Request type', 'x.cc': 'Country code', 'f.sending': 'Sending…', 'e.generic': 'Something went wrong. Please try again, or email team@ogoperation.com.', 'e.limit': 'You have sent several requests already. We will contact you soon.' },
};
const META = {
  ar: { title: 'أوبريشن جين | وكالة تسويق ونمو المتاجر الإلكترونية في أبوظبي', desc: 'شركة تسويق إلكتروني في أبوظبي متخصصة في نمو المتاجر، وتخدم كل الإمارات: تحليل، وتصوير منتجات، وتصميم متجر إلكتروني، وإدارة إعلانات وسوشيال ميديا.' },
  en: { title: 'Operation-Gen | E-commerce growth and digital marketing agency in Abu Dhabi', desc: 'E-commerce growth and digital marketing agency in Abu Dhabi, serving all of the UAE: analysis, product photography, online stores, ads and social media.' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function page(lang) {
  const T = { ...texts[lang], ...EXTRA[lang] };
  const t = (k) => { if (T[k] === undefined) throw new Error(`No text for "${k}" (${lang})`); return T[k]; };
  const part = (k, n) => t(k).split('|').map((x) => x.trim())[n];
  const ar = lang === 'ar';
  const base = ar ? '' : '../';
  const aed = (n) => (ar ? `${n.toLocaleString('en-US')} درهم` : `AED ${n.toLocaleString('en-US')}`);
  const url = (l) => `${SITE}/${l === 'ar' ? '' : 'en/'}`;

  // ── questions: the same text on the page and in the FAQPage data ──
  const lead = (s) => { const i = s.indexOf(':'); return `<b>${esc(s.slice(0, i + 1))}</b>${esc(s.slice(i + 1))}`; };
  const cut = (s, marker) => { const i = s.indexOf(marker); if (i < 0) throw new Error(`"${marker}" is not in the answer (${lang})`); return [s.slice(0, i).trim(), s.slice(i)]; };
  const shape = {
    f1: (a) => cut(a, ar ? 'واسمنا يشرح' : 'Our name').map((p) => `<p>${esc(p)}</p>`).join(''),
    f2: (a) => `<ul>${a.split(/(?<=\.) /).map((s) => `<li>${lead(s)}</li>`).join('')}</ul>`,
    f5: (a) => cut(a, ar ? 'في طلب الخدمة:' : 'For a service order:').map((p) => `<p>${lead(p)}</p>`).join(''),
  };
  const F = [1, 2, 3, 4, 5, 6, 7].map((n) => `f${n}`);
  const faq = F.map((f) => `    <details name="faq"><summary>${esc(t(`${f}.q`))}</summary>${(shape[f] || ((a) => `<p>${esc(a)}</p>`))(t(`${f}.a`))}</details>`).join('\n');

  const org = {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', name: ar ? 'أوبريشن جين' : 'Operation-Gen', url: url(lang), image: `${SITE}/share.jpg`, logo: `${SITE}/icon.webp`,
    description: META[lang].desc, email: 'team@ogoperation.com', areaServed: 'AE',
    address: { '@type': 'PostalAddress', addressLocality: ar ? 'أبوظبي' : 'Abu Dhabi', addressCountry: 'AE' },
    sameAs: ['https://www.instagram.com/ogoperation', 'https://www.tiktok.com/@ogoperation'],
  };
  const questions = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: F.map((f) => ({ '@type': 'Question', name: t(`${f}.q`), acceptedAnswer: { '@type': 'Answer', text: t(`${f}.a`) } })) };
  const head = [
    // old links chose the language with ?lang=
    ar ? "<script>if(new URLSearchParams(location.search).get('lang')==='en')location.replace('en/'+location.search.replace(/([?&])lang=en&?/,'$1').replace(/[?&]$/,'')+location.hash)</script>" : '',
    NOINDEX ? '<meta name="robots" content="noindex">' : '',
    `<title>${esc(META[lang].title)}</title>`, `<meta name="description" content="${esc(META[lang].desc)}">`, '<meta name="theme-color" content="#faf7f4">',
    `<link rel="canonical" href="${url(lang)}">`, `<link rel="alternate" hreflang="ar" href="${url('ar')}">`, `<link rel="alternate" hreflang="en" href="${url('en')}">`, `<link rel="alternate" hreflang="x-default" href="${url('ar')}">`,
    `<meta property="og:type" content="website">`, `<meta property="og:url" content="${url(lang)}">`, `<meta property="og:title" content="${esc(META[lang].title)}">`, `<meta property="og:description" content="${esc(META[lang].desc)}">`,
    `<meta property="og:image" content="${SITE}/share.jpg">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">${inJson(org)}</script>`, `<script type="application/ld+json">${inJson(questions)}</script>`,
  ].filter(Boolean).join('\n');

  const city = t('ft.city');
  const work = WORK ? `${base}work/` : '#work';
  const slugs = ['shoots', 'stores', 'ads', 'social', 'branding'];
  const data = {
    lang, base,
    services: SERVICES.map((s) => ({ ...s, name: t(`s.${s.key}`), names: [texts.ar[`s.${s.key}`], texts.en[`s.${s.key}`]], unit: s.each ? t(`s.${s.key}.each`) : '', ask: s.key === 'design' ? t('s.design.form') : s.price === null ? t('o.ask') : '' })),
    t: Object.fromEntries(['cta.order', 'dock.count', 's.month', 's.once', 's.rest', 's.agree', 'r.step', 'r.s1', 'r.s2', 'r.s3', 'r.next', 'r.send', 'r.a1', 'r.a2', 'r.miss', 'r.fill', 'r.moved', 'r.e.link', 'r.e.phone', 'r.e.email', 'o.send', 'o.after', 'f.sending', 'e.generic', 'e.limit'].map((k) => [k, t(k)])),
  };
  const vars = {
    lang, dir: ar ? 'rtl' : 'ltr', base, v: V, year: 2026, head, faq, work,
    h1: esc(t('h1.title')).replace(city, `<em>${city}</em>`),
    'other.href': ar ? 'en/' : '../', 'other.lang': ar ? 'en' : 'ar', 'other.name': ar ? 'English' : 'العربية',
    logos: LOGOS.map(([f, a, e, w, h]) => `<img src="${base}clients/${f}.webp" alt="${ar ? a : e}" width="${w}" height="${h}" loading="lazy">`).join(''),
    allwork: WORK ? `<a class="more" href="${work}">${esc(t('u.all'))}</a>` : '',
    'ft.services': slugs.map((s, n) => `<a href="${WORK ? `${work}${s}/` : '#prices'}">${esc(part('ft.s1', n))}</a>`).join(''),
    privacy: esc(t('r.privacy')).replace(/\{(.+)\}/, `<a href="${base}privacy/${ar ? '' : '?lang=en'}" target="_blank" rel="noopener">$1</a>`),
    data: inJson(data),
  };
  for (const s of SERVICES) {
    vars[`price.${s.key}`] = s.price === null ? esc(t('o.ask')) : aed(s.price);
    vars[`add.${s.key}`] = esc(t('s.add.label').replace('{service}', t(`s.${s.key}`)));
  }
  return template
    .replace(/ data-i18n="([^"]+)"([^>]*)></g, (_, k, rest) => `${rest}>${esc(t(k))}<`)
    .replace(/\{\{([^}]+)\}\}/g, (_, k) => {
      if (vars[k] !== undefined) return vars[k];
      const [key, n] = k.split(':');
      return esc(n === undefined ? t(key) : part(key, Number(n)));
    });
}

async function check() {
  const { items } = await (await fetch('https://system.ogoperation.com/api/public/services')).json();
  let bad = 0;
  for (const s of SERVICES) {
    const names = [texts.ar[`s.${s.key}`], texts.en[`s.${s.key}`]];
    const it = items.find((x) => x.id === s.id) || items.find((x) => names.includes(x.nameAr) || names.includes(x.name));
    const want = s.price === null ? 'no fixed price' : `${s.price} ${s.monthly ? 'MONTHLY' : 'FIXED'}`;
    const got = it ? `${it.price} ${it.priceType}` : 'not in the menu';
    const ok = s.price === null || want === got;
    if (!ok) bad += 1;
    console.log(`${ok ? 'ok ' : 'BAD'} ${s.key}: page ${want}, system ${got}`);
  }
  if (bad) { console.error(`${bad} prices differ: do not publish the prices section yet.`); process.exitCode = 1; }
}

if (process.argv.includes('--check')) check();
else {
  fs.mkdirSync(path.join(__dirname, 'en'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'index.html'), page('ar'));
  fs.writeFileSync(path.join(__dirname, 'en/index.html'), page('en'));
  console.log('Wrote index.html and en/index.html');
}
