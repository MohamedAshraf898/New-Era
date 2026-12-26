// Turns a finished Arabic page into its English one. The wording is in texts.json (over = whole sentences with their
// tags, text = single pieces) and home.json (the form and the services). A new Arabic text without English stops the build.
const fs = require('fs'), path = require('path');
const json = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const { over, text } = json('texts.json'), home = json('home.json');
const AR = /[\u0600-\u06ff]/, sentences = Object.entries(over).sort((a, b) => b[0].length - a[0].length);
const UI = { close: 'Close', open: 'Read the story', prev: 'Previous video', next2: 'Next video' };

function say(t, where) {
  const s = t.trim(); let m;
  if (!AR.test(s) || s === 'ض') return t;
  let e = text[s];
  if (e === undefined && (m = s.match(/^([\d,]+) دره(?:م|مًا)$/))) e = `AED ${m[1]}`;
  if (e === undefined && (m = s.match(/^خصم (\d+)%$/))) e = `${m[1]}% off`;
  if (e === undefined && (m = s.match(/^قصة (.+) مع أوبريشن جين\.$/))) e = `The story of ${say(m[1], where)} with Operation-Gen.`;
  if (e === undefined && (m = s.match(/^(.+) \| أعمال أوبريشن جين$/))) e = `${say(m[1], where)} | Operation-Gen's work`;
  if (e === undefined && (m = s.match(/^([^:]+): (.+)$/))) e = `${say(m[1], where)}: ${say(m[2], where)}`;
  if (e === undefined) throw new Error(`no English for "${s}" in ${where}`);
  return t.replace(s, () => e);
}
const attr = (s) => s.replace(/"/g, '&quot;');

module.exports = (h, rel) => {
  const keep = [];
  h = h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, (s) => {
    s = s.replace(/window\.OG_UI=\{[^}]*\}/, () => `window.OG_UI=${JSON.stringify(UI)}`).replaceAll("'4,500 درهم'", "'AED 4,500'").replace('{ArrowLeft:1,ArrowRight:-1}', '{ArrowLeft:-1,ArrowRight:1}');
    s = s.replace(/window\.OG_HOME=(\{[\s\S]*\})(?=<\/script>)/, (_, j) => {
      const d = JSON.parse(j);
      d.lang = 'en'; d.t = home.t; d.services.forEach((x) => Object.assign(x, home.services[x.key]));
      return `window.OG_HOME=${JSON.stringify(d)}`;
    });
    if (AR.test(s.replace(/"names":\[[^\]]*\]/g, ''))) throw new Error(`Arabic left in a script of ${rel}`);
    return `\u0001${keep.push(s) - 1}\u0002`;
  });
  for (const [a, e] of sentences) h = h.replaceAll(a, e);
  h = h.replace(/>([^<]+)</g, (_, t) => `>${say(t, rel)}<`).replace(/(\s[\w-]+=")([^"]*)"/g, (_, k, v) => `${k}${AR.test(v) ? attr(say(v, rel)) : v}"`);
  h = h.replace(/(<bdi[^>]*>)\+(\d+)(?=<\/bdi>)/g, '$1$2+'); // +80 -> 80+
  h = h.replace(/<em>([a-z])/g, (_, c) => `<em>${c.toUpperCase()}`);
  h = h.replace(/\u0001(\d+)\u0002/g, (_, i) => keep[i]);
  // the page moves one folder down (en/): files go one step up, links between pages stay as they are
  h = h.replace(/\s(href|src|poster|srcset)="([^"]*)"/g, (all, k, v) => (/^(\w+:|#|$)/.test(v) || (k === 'href' && /(^|\/|\.html)([?#].*)?$/.test(v)) ? all : ` ${k}="../${v}"`));
  return h.replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">');
};
