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

  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem('og-lead') || '{}'); } catch { /* ignore */ }
  const token = q.get('t') || saved.token || '';
  const lead = { name: saved.token === token ? saved.name : '', email: saved.token === token ? saved.email : '' };

  const wa = $('tyWa');
  wa.href = `https://wa.me/971545313135?text=${encodeURIComponent(t('wa.done'))}`;
  const message = (key) => { $('tyMsgText').textContent = t(key); $('tyMsg').hidden = false; };

  // the welcome video: the same 30-second video everywhere, silent with captions
  if (C.videoUrl) {
    const v = $('tyVideoEl');
    v.src = C.videoUrl;
    const vtt = C.videoCaptions?.[lang];
    if (vtt) v.innerHTML = `<track kind="captions" srclang="${lang}" src="${vtt}" default>`;
    $('tyVideo').hidden = false;
  }

  // no booking link yet: say what happens next and offer WhatsApp
  if (!C.calendlyUrl) {
    $('tyH').textContent = t('ty.hNoBook');
    message('ty.noCal');
    return;
  }

  // the booking calendar inside the page, name and email already filled in from the form
  // (opened later or in another tab: the system gives them back for this request's token)
  async function calendar() {
    if (token && !lead.email) {
      const b = await fetch(`${C.api}/lead/${encodeURIComponent(token)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (b?.booked) { message('ty.booked'); return; }
      if (b) { lead.name = b.firstName; lead.email = b.email; }
    }
    const src = window.OG_SOURCE();
    const url = new URL(C.calendlyUrl);
    if (lead.name) url.searchParams.set('name', lead.name);
    if (lead.email) url.searchParams.set('email', lead.email);
    url.searchParams.set('hide_gdpr_banner', '1');
    if (src.utmSource) url.searchParams.set('utm_source', src.utmSource);
    if (src.utmCampaign) url.searchParams.set('utm_campaign', src.utmCampaign);
    if (token) url.searchParams.set('utm_content', token.slice(0, 40)); // links the booking back to this lead
    const cal = $('tyCal');
    cal.className = 'ty-cal calendly-inline-widget';
    cal.dataset.url = url.toString();
    $('tyBook').hidden = false;
    const s = document.createElement('script');
    s.src = 'https://assets.calendly.com/assets/external/widget.js';
    s.async = true;
    document.body.appendChild(s);
  }
  calendar();

  // Calendly tells the page when a meeting is booked: the system moves the lead to "booked" and the Pixel counts it
  window.addEventListener('message', (e) => {
    if (e.origin !== 'https://calendly.com' || e.data?.event !== 'calendly.event_scheduled') return;
    const ref = e.data.payload?.event?.uri || e.data.payload?.invitee?.uri || '';
    if (token) fetch(`${C.api}/lead/${encodeURIComponent(token)}/booked`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref }) }).catch(() => {});
    window.OG_TRACK('Schedule', {}, token ? `${token}-booked` : undefined);
    $('tyLater').hidden = true;
  });

  $('tyLater').addEventListener('click', () => { $('tyBook').hidden = true; message('ty.laterDone'); });
})();
