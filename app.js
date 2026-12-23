(() => {
  const I18N = window.OG_I18N;
  const API = window.OG_CONFIG.api;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

  // ── language ──
  const fromUrl = new URLSearchParams(location.search).get('lang');
  let lang = ['en', 'ar'].includes(fromUrl) ? fromUrl : store.get('og-lang') || ((navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en');
  const t = (k) => I18N[lang][k] ?? I18N.en[k] ?? k;

  function applyLang() {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('meta.title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    window.OG_RENDER_NEEDS?.();
    document.getElementById('langBtn').textContent = t('switchTo');
    const items = t('ticker');
    const row = items.map((s) => `<span>${s}</span>`).join('');
    document.getElementById('ticker').innerHTML = row + row; // twice for a seamless loop
    // WhatsApp links open with a ready message in the page's language
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach((el) => {
      const msg = t(el.dataset.wa === 'done' ? 'wa.done' : 'wa.msg');
      el.href = `https://wa.me/971545313135?text=${encodeURIComponent(msg)}`;
    });
    document.dispatchEvent(new CustomEvent('og:lang'));
  }
  document.getElementById('langBtn').addEventListener('click', () => {
    lang = lang === 'ar' ? 'en' : 'ar';
    store.set('og-lang', lang);
    applyLang();
  });
  applyLang();

  // ── mobile menu ──
  const burger = document.getElementById('burger');
  const menu = document.getElementById('mobileMenu');
  const setMenu = (open) => { burger.setAttribute('aria-expanded', String(open)); menu.hidden = !open; };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

  document.getElementById('year').textContent = new Date().getFullYear();

  // ── client logos: scroll on their own, and can be dragged, swiped or scrolled by hand ──
  (() => {
    const box = document.querySelector('.logos-marquee');
    if (!box) return;
    const list = box.querySelector('.logos');
    const first = list.querySelector('li');
    const firstCopy = list.querySelector('li[aria-hidden]');
    const period = () => firstCopy.offsetLeft - first.offsetLeft; // width of one full set of logos
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speed = () => (innerWidth < 640 ? 65 : 80); // px per second
    let pos = 0; let last = 0; let pausedUntil = 0; let hovering = false; let drag = null;
    const wrap = () => { const p = period(); if (p <= 0) return; if (pos >= p) pos -= p; if (pos < 0) pos += p; };
    const hold = (ms = 1500) => { pausedUntil = performance.now() + ms; };
    // Arabic moves the other way, so the strip starts one set in
    if (document.documentElement.dir === 'rtl') pos = period();
    box.scrollLeft = pos;
    function tick(now) {
      const dt = last ? Math.min(now - last, 64) / 1000 : 0; last = now;
      if (!still && !drag && !hovering && now > pausedUntil) {
        pos += (document.documentElement.dir === 'rtl' ? -1 : 1) * speed() * dt;
        wrap(); box.scrollLeft = pos;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    // the person scrolled it (touch swipe, trackpad, keyboard): follow them, loop, and wait before moving again
    box.addEventListener('scroll', () => {
      if (Math.abs(box.scrollLeft - pos) < 2) return;
      pos = box.scrollLeft; const before = pos; wrap(); if (pos !== before) box.scrollLeft = pos; hold();
    }, { passive: true });
    box.addEventListener('mouseenter', () => { hovering = true; });
    box.addEventListener('mouseleave', () => { hovering = false; hold(600); });
    box.addEventListener('touchstart', () => hold(2500), { passive: true });
    // mouse drag on desktop
    box.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, start: box.scrollLeft, moved: false };
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 3) { drag.moved = true; box.classList.add('dragging'); }
      pos = drag.start - dx; wrap(); box.scrollLeft = pos;
    });
    const end = () => { if (!drag) return; drag = null; box.classList.remove('dragging'); hold(); };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    document.addEventListener('og:lang', () => { pos = document.documentElement.dir === 'rtl' ? period() : 0; box.scrollLeft = pos; });
  })();

  // ── reveal on scroll ──
  const targets = document.querySelectorAll('.section-head, .card, .step, .why-list li, .contact-item, .why-copy, .request-copy, .stats li, .logos-marquee, .quote, .pain, .pain-turn, .faq-list details, .pf');
  const animated = window.gsap && window.ScrollTrigger && document.documentElement.classList.contains('anim');
  if (!animated && 'IntersectionObserver' in window) {
    targets.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    targets.forEach((el) => io.observe(el));
  }

  // ── lead form: screen 1 (required) → screen 2 (optional) → thank-you page ──
  const step1 = document.getElementById('leadStep1');
  const step2 = document.getElementById('leadStep2');
  const needsList = document.getElementById('needsList');
  const opened = Date.now();
  const emailOk = (v) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
  const fullPhone = () => `${step1.elements.cc.value} ${val(step1, 'phone')}`.trim();
  const phoneOk = (v) => v.replace(/\D/g, '').length >= 6;
  // the system's service menu as of 21 Dec 2026: shown at once, then refreshed from the system,
  // so the list is never empty on a slow network, an in-app browser or a blocked request
  let services = [{"id": "svc2c4eaa528805512d5f4693", "name": "Photo shoot", "nameAr": "جلسة تصوير", "price": 750, "priceType": "FIXED", "minSpend": null}, {"id": "svc10bbeeaffddc1cc33adc66", "name": "Shopify store", "nameAr": "متجر Shopify", "price": 1000, "priceType": "FIXED", "minSpend": null}, {"id": "svc32bac4eb910bb6838efc33", "name": "Ads management", "nameAr": "إدارة إعلانات", "price": 20, "priceType": "PERCENT_OF_SPEND", "minSpend": 3000}, {"id": "svc86dc2e3d73038667b0202e", "name": "Monthly social media management", "nameAr": "إدارة سوشيال ميديا شهرية", "price": 2000, "priceType": "MONTHLY", "minSpend": null}];
  let token = '';

  // the services and prices come from the system's own menu, so the form and the invoice always agree
  const money = (n) => Number(n).toLocaleString(lang === 'ar' ? 'ar-AE' : 'en-US');
  const priceText = (s) => (s.priceType === 'PERCENT_OF_SPEND' ? t('l.pct').replace('{n}', money(s.price))
    : `${money(s.price)} ${t('l.aed')}${s.priceType === 'MONTHLY' ? ` ${t('l.monthly')}` : ''}`);
  function renderNeeds() {
    if (!needsList) return;
    const picked = new Set([...needsList.querySelectorAll('input:checked')].map((i) => i.value));
    needsList.querySelectorAll('.need:not(.need-diag)').forEach((el) => el.remove());
    const diag = needsList.querySelector('.need-diag');
    services.forEach((s) => {
      const el = document.createElement('label');
      el.className = 'need';
      el.innerHTML = '<input type="checkbox" name="needs" /><span class="need-name"></span><span class="need-price"></span>';
      el.querySelector('input').value = s.id;
      el.querySelector('input').checked = picked.has(s.id);
      el.querySelector('.need-name').textContent = (lang === 'ar' && s.nameAr) || s.name;
      el.querySelector('.need-price').textContent = priceText(s);
      needsList.insertBefore(el, diag);
    });
  }
  window.OG_RENDER_NEEDS = renderNeeds;
  const loadServices = (tries) => fetch(`${API}/services`)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((b) => { if (b.items?.length) { services = b.items; renderNeeds(); } })
    .catch(() => { if (tries > 1) setTimeout(() => loadServices(tries - 1), 2000); });
  renderNeeds();
  loadServices(3);
  // "diagnose me" and a service exclude each other
  needsList?.addEventListener('change', (e) => {
    if (!e.target.checked) return;
    const diag = e.target.value === 'DIAGNOSE';
    needsList.querySelectorAll('input').forEach((i) => { if (i !== e.target && (diag || i.value === 'DIAGNOSE')) i.checked = false; });
  });

  const field = (form, name) => form.querySelector(`[name="${name}"]`)?.closest('.field');
  const val = (form, name) => (form.elements[name]?.value ?? '').trim();
  const picked = (form, name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].map((i) => i.value);
  function check1() {
    const bad = {
      name: val(step1, 'name').length < 2,
      phone: !phoneOk(val(step1, 'phone')),
      email: !emailOk(val(step1, 'email')),
      brand: !val(step1, 'brand'),
      industry: !picked(step1, 'industry').length,
      needs: !picked(step1, 'needs').length,
    };
    Object.entries(bad).forEach(([n, isBad]) => field(step1, n)?.classList.toggle('invalid', isBad));
    return !Object.values(bad).some(Boolean);
  }
  step1.addEventListener('input', (e) => { if (e.target.closest('.field')?.classList.contains('invalid')) check1(); });
  step1.addEventListener('change', (e) => { if (e.target.closest('.field')?.classList.contains('invalid')) check1(); });

  async function send(url, body, btn, statusEl) {
    const label = btn.querySelector('[data-i18n]') || btn;
    btn.disabled = true;
    label.textContent = t('f.sending');
    statusEl.textContent = '';
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      if (res.status === 400 && data?.error?.fields) Object.keys(data.error.fields).forEach((n) => field(step1, n)?.classList.add('invalid'));
      else statusEl.textContent = res.status === 429 ? t('e.limit') : t('e.generic');
    } catch {
      statusEl.textContent = t('e.generic');
    } finally {
      btn.disabled = false;
      label.textContent = t(label.dataset.i18n);
    }
    return null;
  }

  step1.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!check1()) { step1.querySelector('.invalid input')?.focus(); return; }
    const name = val(step1, 'name');
    const email = val(step1, 'email');
    const data = await send(`${API}/lead`, {
      name, email, brand: val(step1, 'brand'),
      phone: fullPhone(),
      industry: picked(step1, 'industry')[0], needs: picked(step1, 'needs'),
      locale: lang, website: val(step1, 'website'), elapsedMs: Date.now() - opened, source: window.OG_SOURCE(),
    }, document.getElementById('next1'), document.getElementById('status1'));
    if (!data?.token) return;
    const phone = fullPhone();
    token = data.token;
    try { sessionStorage.setItem('og-lead', JSON.stringify({ token, name, email, phone })); } catch { /* private mode */ }
    window.OG_TRACK('Lead', { content_name: 'website form' }, token);
    step1.hidden = true;
    step2.hidden = false;
    document.getElementById('stepBar2').classList.add('on');
    step2.closest('.lead-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const thanks = () => { location.href = `thanks.html?t=${encodeURIComponent(token)}&lang=${lang}`; };
  document.getElementById('skip2').addEventListener('click', thanks);
  step2.addEventListener('submit', async (e) => {
    e.preventDefault();
    const one = (n) => picked(step2, n)[0] || null;
    const body = { link: val(step2, 'link'), sales: one('sales'), adSpend: one('adSpend'), problem: picked(step2, 'problem'), startWhen: one('startWhen'), message: val(step2, 'message') };
    const ok = await send(`${API}/lead/${encodeURIComponent(token)}/details`, body, document.getElementById('send2'), document.getElementById('status2'));
    if (ok) thanks();
  });
})();
