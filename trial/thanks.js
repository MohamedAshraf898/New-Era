// The thank-you page: the welcome video and the booking calendar, right after the form, while the person is still warm.
(() => {
  const C = window.OG_CONFIG;
  const I18N = window.OG_I18N;
  const q = new URLSearchParams(location.search);
  const lang = ['en', 'ar'].includes(q.get('lang')) ? q.get('lang') : (() => { try { return localStorage.getItem('og-lang') || 'ar'; } catch { return 'ar'; } })();
  const t = (k) => I18N[lang][k] ?? I18N.en[k] ?? k;
  const $ = (id) => document.getElementById(id);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('ty.title');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });

  // a service order: only the first line changes, the booking below stays as an option
  if (q.get('for') === 'order') document.querySelector('.ty-ok [data-i18n="ty.ok"]').textContent = t('o.thanks');
  // English lives at /en/
  if (lang === 'en') document.querySelectorAll('a[href="./"]').forEach((a) => { a.href = 'en/'; });

  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem('og-lead') || '{}'); } catch { /* ignore */ }
  const token = q.get('t') || saved.token || '';
  const mine = saved.token === token;
  const lead = { name: mine ? saved.name : '', email: mine ? saved.email : '', phone: mine ? saved.phone || '' : '' };

  const message = (key) => { $('tyMsgText').textContent = t(key); $('tyMsg').hidden = false; };

  // the welcome video: the same 30-second video everywhere, silent with captions
  if (C.videoUrl) {
    const v = $('tyVideoEl');
    v.src = C.videoUrl;
    const vtt = C.videoCaptions?.[lang];
    if (vtt) v.innerHTML = `<track kind="captions" srclang="${lang}" src="${vtt}" default>`;
    $('tyVideo').hidden = false;
  }

  // the Lead for Meta, once: the system said this one counts (app.js keeps the answer)
  if (mine && saved.meta) {
    window.OG_TRACK('Lead', { content_name: 'website form' }, token);
    saved.meta = false;
    try { sessionStorage.setItem('og-lead', JSON.stringify(saved)); } catch { /* ignore */ }
  }
  const order = q.get('for') === 'order';
  // not ready to start: their answers are saved, and there is no calendar
  const notReady = () => { document.querySelector('.ty-ok').hidden = true; $('tyVideo').hidden = true; $('tyH').textContent = t('ty.hNotReady'); message('ty.notReady'); };
  const sub = (store) => { if (!order) { $('tySub').textContent = t(store ? 'ty.sub.store' : 'ty.sub.other'); $('tySub').hidden = false; } };
  if (mine && saved.ready === false) { notReady(); return; }

  // no booking link yet: say what happens next
  if (!C.bookingUrl) {
    $('tyH').textContent = t('ty.hNoBook');
    message('ty.noCal');
    return;
  }

  // the Zoho Bookings calendar inside the page, name, email and phone already filled in from the form
  // (opened later or in another tab: the system gives them back for this request's token). Zoho tells the system
  // about the booking itself (a Custom Function on "Booked"), matched to this lead by email or phone.
  async function calendar() {
    if (token && !lead.email) {
      const b = await fetch(`${C.api}/lead/${encodeURIComponent(token)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (b?.booked) { message('ty.booked'); return; }
      if (b?.ready === false) { notReady(); return; }
      saved.store = b?.store;
      if (b) { lead.name = b.name || b.firstName; lead.email = b.email; lead.phone = b.phone; }
    }
    sub(saved.store);
    const p = new URLSearchParams();
    if (lead.name) p.set('Name', lead.name);
    if (lead.email) p.set('Email', lead.email);
    if (lead.phone) p.set('Contact Number', lead.phone.replace(/[^\d+]/g, ''));
    p.set('timezone', 'Asia/Dubai');
    // the prefill lives after the # (Zoho's page reads it there); URLSearchParams writes spaces as +, Zoho wants %20
    const src = `${C.bookingUrl}${C.bookingUrl.includes('?') ? '&' : '?'}${p.toString().replace(/\+/g, '%20')}`;
    const f = document.createElement('iframe');
    f.src = src;
    f.title = t('ty.bookTitle');
    f.loading = 'eager';
    f.style.cssText = 'width:100%;height:100%;border:0';
    $('tyCal').replaceChildren(f);
    $('tyBook').hidden = false;
  }
  calendar();

  $('tyLater').addEventListener('click', () => { $('tyBook').hidden = true; message('ty.laterDone'); });
})();
