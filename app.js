(() => {
  const I18N = window.OG_I18N;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API = local ? 'http://localhost:4000/api/public/website-request' : 'https://system.ogoperation.com/api/public/website-request';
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

  // ── request form ──
  const form = document.getElementById('requestForm');
  const done = document.getElementById('done');
  const status = document.getElementById('formStatus');
  const submit = document.getElementById('submitBtn');
  const opened = Date.now();
  const emailOk = (v) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
  const phoneOk = (v) => v.replace(/\D/g, '').length >= 6;

  const fieldOf = (name) => form.elements[name].closest('.field');
  function check() {
    const v = (n) => form.elements[n].value.trim();
    const bad = {
      name: v('name').length < 2,
      email: !emailOk(v('email')),
      phone: !phoneOk(v('phone')),
      message: v('message').length < 5,
    };
    Object.entries(bad).forEach(([n, isBad]) => fieldOf(n).classList.toggle('invalid', isBad));
    return !Object.values(bad).some(Boolean);
  }
  form.addEventListener('input', (e) => { const f = e.target.closest('.field'); if (f?.classList.contains('invalid')) check(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    if (!check()) { form.querySelector('.invalid input, .invalid textarea')?.focus(); return; }
    const v = (n) => form.elements[n].value.trim();
    const label = submit.querySelector('[data-i18n]');
    submit.disabled = true;
    label.textContent = t('f.sending');
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: v('name'), company: v('company'), email: v('email'),
          phone: `${form.elements.cc.value} ${v('phone')}`.trim(),
          service: v('service'), budget: v('budget'), message: v('message'),
          locale: lang, website: v('website'), elapsedMs: Date.now() - opened,
        }),
      });
      if (res.ok) {
        form.hidden = true;
        done.hidden = false;
        done.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (res.status === 400 && body?.error?.fields) {
        Object.keys(body.error.fields).forEach((n) => form.elements[n] && fieldOf(n)?.classList.add('invalid'));
      } else {
        status.textContent = res.status === 429 ? t('e.limit') : t('e.generic');
      }
    } catch {
      status.textContent = t('e.generic');
    } finally {
      submit.disabled = false;
      label.textContent = t('f.submit');
    }
  });
})();
