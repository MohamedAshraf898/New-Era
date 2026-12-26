// The thank-you page: shows the right message, fills the booking page in, and reports Meta's Lead once.
(() => {
  const q = new URLSearchParams(location.search);
  // an older link asks for English on the Arabic address
  if (q.get('lang') === 'en' && document.documentElement.lang === 'ar') { location.replace(`en/thanks.html${location.search}`); return; }
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem('og-lead') || '{}'); } catch { /* private mode */ }
  const token = q.get('t') || saved.token || '', mine = saved.token === token;
  if (!mine) saved = {};
  const order = q.get('for') === 'order';
  const show = (kind) => document.querySelectorAll('[data-for]').forEach((s) => { s.hidden = s.dataset.for !== kind; });
  const fill = ({ name, email, phone }) => {
    const p = Object.entries({ Name: name, Email: email, 'Contact Number': phone && phone.replace(/[^\d+]/g, ''), timezone: 'Asia/Dubai' }).filter(([, v]) => v);
    // after the #, where Zoho's page reads it; it never reaches a server log
    document.querySelectorAll('a[href*="zohobookings.com"]').forEach((a) => { a.href = `${a.href.split('?')[0]}?${p.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')}`; });
  };
  show(order ? 'order' : saved.ready === false ? 'later' : 'diagnose');
  fill(saved);
  // the Lead for Meta, once: the system said this one counts (app.js keeps the answer)
  if (saved.meta) {
    window.OG_TRACK('Lead', { content_name: 'website form' }, token);
    saved.meta = false;
    try { sessionStorage.setItem('og-lead', JSON.stringify(saved)); } catch { /* private mode */ }
  }
  // opened later or in another tab: the system gives the details back for this request
  if (token && !saved.email) {
    fetch(`${window.OG_CONFIG.api}/lead/${encodeURIComponent(token)}`).then((r) => (r.ok ? r.json() : null)).then((b) => {
      if (!b) return;
      if (!order && b.ready === false) show('later');
      fill({ name: b.name || b.firstName, email: b.email, phone: b.phone });
    }).catch(() => {});
  }
})();
