// Motion layer (GSAP + ScrollTrigger). Runs only when motion is allowed and GSAP loaded; otherwise the
// page stays fully usable and app.js's simple fade-in takes over.
(() => {
  const html = document.documentElement;
  const loader = document.getElementById('loader');
  if (!window.gsap || !window.ScrollTrigger || !html.classList.contains('anim')) {
    html.classList.remove('anim', 'loading');
    loader?.remove();
    return;
  }
  if (loader) loader.style.animation = 'none';
  // the intro plays from the top (unless a section link was opened)
  if (loader && !location.hash) { try { history.scrollRestoration = 'manual'; } catch { /* old browsers */ } scrollTo(0, 0); }
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rtl = () => html.dir === 'rtl';
  const dir = () => (rtl() ? -1 : 1);
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) html.classList.add('fine');
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ── word splitting (whole words only, so Arabic letters stay joined) ──
  function split(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="w"><span class="wi">${esc(w)}</span></span>`).join(' ');
    return $$('.wi', el);
  }
  const heroParts = $$('.hero-title[data-split], .hero-title [data-split]');
  const heads = $$('h2[data-split]');
  gsap.config({ nullTargetWarn: false });
  const has = (s) => !!$(s);
  document.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 480), true);
  heroParts.forEach(split);
  heads.forEach(split);
  const heroWords = () => heroParts.flatMap((p) => $$('.wi', p));

  // ── scramble numbers ("01" → random digits → "01") ──
  function scramble(el, final, duration = 0.9) {
    const o = { p: 0 };
    return gsap.to(o, {
      p: 1, duration, ease: 'none',
      onUpdate: () => { el.textContent = o.p >= 1 ? final : final.replace(/\d/g, () => Math.floor(Math.random() * 10)); },
    });
  }

  // ── extra decor built in JS (no HTML noise) ──
  $$('.card').forEach((c) => {
    if (!$('.card-num', c)) return;
    const big = document.createElement('span');
    big.className = 'card-big';
    big.setAttribute('aria-hidden', 'true');
    big.textContent = $('.card-num', c).textContent;
    c.prepend(big);
  });

  // ══════════════ LOADER → INTRO ══════════════
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  intro
    .from('.nav .nav-row > *', { y: -110, autoAlpha: 0, duration: 1.1, stagger: 0.1 })
    .from('.eyebrow', { y: 30, autoAlpha: 0, scale: 0.9, duration: 0.9 }, '<.1')
    .fromTo(heroWords(), { yPercent: 120, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.09 }, '<.1')
    .to('.hero-title em', { '--u': 1, duration: 1, ease: 'expo.inOut' }, '-=.7')
    .from('.hero-sub', { y: 40, autoAlpha: 0, duration: 1 }, '-=.9')
    .from('.hero .c-back, .hero .who, .hero .c-big, .hero .c-tags, .deal', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, '-=.8')
    .from('.c-cover img', { y: 80, rotate: () => 4 * dir(), autoAlpha: 0, duration: 1.3 }, 0.3)
    .from('.hero .stats li, .c-stage, .hero .w-tabs', { y: 60, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.7)
    .from('.hero .hero-ctas .btn', { y: 50, scale: 0.7, autoAlpha: 0, duration: 0.9, ease: 'back.out(2.2)', stagger: 0.12 }, '-=.8')
    .from('.hero-points li', { x: () => -40 * dir(), autoAlpha: 0, duration: 0.7, stagger: 0.1 }, '-=.6')
    .from('.ticker', { yPercent: 100, autoAlpha: 0, duration: 0.9 }, '-=.6')
    .from('.wa-float', { scale: 0, rotate: -200, duration: 1, ease: 'back.out(2)' }, '-=.5');

  const dash = $('.dash');
  if (dash && getComputedStyle(dash).display !== 'none') {
    const line = $('.dash-line');
    const len = line.getTotalLength();
    gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
    intro
      .from(dash, { y: 90, rotateY: -28 * dir(), rotateX: 16, autoAlpha: 0, transformPerspective: 1000, duration: 1.6 }, 0.35)
      .to(line, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, 0.8)
      .from('.dash-area', { autoAlpha: 0, duration: 1.2 }, 1.4)
      .from('.dash-row b i', { scaleX: 0, duration: 1.2, stagger: 0.15, ease: 'expo.out' }, 1.2)
      .from('.dash-toast', { y: 30, scale: 0.6, autoAlpha: 0, duration: 0.8, ease: 'back.out(2.4)' }, 2);
    intro.add(liveDash, '+=0.2');
  }

  if (!loader) intro.play();
  else {
    const seen = (() => { try { return sessionStorage.getItem('og-seen'); } catch { return null; } })();
    try { sessionStorage.setItem('og-seen', '1'); } catch { /* private mode */ }
    const speed = seen ? 0.45 : 1;
    const counter = { v: 0 };
    const num = $('#loaderNum');
    gsap.timeline({ onComplete: () => loader.remove() })
      // identity 2027: the icon turns like a gear, a quarter at a time, then opens onto the name
      .from('.loader-ico', { scale: 0.7, autoAlpha: 0, duration: 0.35 * speed, ease: 'power2.out' }, 0)
      .to('.loader-ico', { rotation: 90, duration: 0.35 * speed, ease: 'power3.inOut' }, 0)
      .to('.loader-ico', { rotation: 180, duration: 0.35 * speed, ease: 'power3.inOut' }, 0.35 * speed)
      .to('.loader-ico', { rotation: 270, duration: 0.35 * speed, ease: 'power3.inOut' }, 0.7 * speed)
      .to('.loader-ico', { rotation: 360, duration: 0.35 * speed, ease: 'power3.inOut' }, 1.05 * speed)
      .from('.loader-mark', { y: 12, autoAlpha: 0, duration: 0.6 * speed, ease: 'power2.out' }, 0.75 * speed)
      .to(counter, { v: 100, duration: 1.4 * speed, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(counter.v); } }, 0)
      .to('.loader-bar i', { scaleX: 1, duration: 1.4 * speed, ease: 'power2.inOut' }, 0)
      .to('.loader-inner', { scale: 0.85, autoAlpha: 0, duration: 0.45, ease: 'power3.in' })
      .to('.lp-black', { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=.1')
      .to('.lp-red', { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=.75')
      .add(() => { html.classList.remove('loading'); intro.play(); ScrollTrigger.refresh(); }, '-=.75');
  }

  // ══════════════ LIVE DASHBOARD LOOP ══════════════
  function liveDash() {
    const line = $('.dash-line');
    const area = $('.dash-area');
    if (!line) return;
    const xs = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300];
    const ys = { ...[100, 92, 96, 78, 82, 60, 64, 42, 46, 22, 10] };
    const draw = () => {
      const pts = xs.map((x, i) => `${x},${ys[i].toFixed(1)}`);
      line.setAttribute('d', `M${pts.join(' L')}`);
      area.setAttribute('d', `M${pts.join(' L')} L300,120 L0,120 Z`);
    };
    gsap.set(line, { strokeDasharray: 'none' });
    const next = () => {
      const target = {};
      let y = 104;
      xs.forEach((_, i) => { y = Math.max(8, Math.min(108, y - gsap.utils.random(0, 17) + (i % 2 ? 7 : 0))); target[i] = i === 0 ? gsap.utils.random(90, 108) : y; });
      gsap.to(ys, { ...target, duration: 1.6, ease: 'power3.inOut', onUpdate: draw });
      $$('.dash-row b i').forEach((b) => gsap.to(b, { '--w': gsap.utils.random(0.35, 0.98), duration: 1.4, ease: 'expo.inOut' }));
    };
    gsap.delayedCall(0.5, function loop() { next(); gsap.delayedCall(2.6, loop); });
    gsap.timeline({ repeat: -1, repeatDelay: 2.2, delay: 1.5 })
      .to('.dash-toast', { y: 20, scale: 0.8, autoAlpha: 0, duration: 0.35, ease: 'power2.in' })
      .to('.dash-toast', { y: 0, scale: 1, autoAlpha: 1, duration: 0.7, ease: 'back.out(2.6)' }, '+=0.8')
      .from('.dash-check', { rotate: -180, scale: 0, duration: 0.6, ease: 'back.out(3)' }, '<.15');
  }

  // ══════════════ GLOBAL: progress, nav, cursor ══════════════
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  const nav = $('.nav');
  let navHidden = false;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const hide = self.direction === 1 && self.scroll() > 140 && $('#burger').getAttribute('aria-expanded') !== 'true';
      if (hide === navHidden) return;
      navHidden = hide;
      gsap.to(nav, { yPercent: hide ? -180 : 0, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
    },
  });

  if (fine) {
    const dot = Object.assign(document.createElement('div'), { className: 'cursor-dot' });
    const ring = Object.assign(document.createElement('div'), { className: 'cursor-ring' });
    document.body.append(dot, ring);
    gsap.set([dot, ring], { autoAlpha: 0 });
    const dx = gsap.quickTo(dot, 'x', { duration: 0.1 }), dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', (e) => { gsap.to([dot, ring], { autoAlpha: 1, duration: 0.3, overwrite: 'auto' }); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    document.addEventListener('pointerleave', () => gsap.to([dot, ring], { autoAlpha: 0, duration: 0.3 }));
    document.addEventListener('pointerover', (e) => {
      const hot = e.target.closest('a, button, select, input, textarea, label, summary, .card, .why-list li');
      gsap.to(ring, { scale: hot ? 1.9 : 1, duration: 0.35, ease: 'power3.out' });
      gsap.to(dot, { scale: hot ? 0 : 1, duration: 0.25 });
    });
    addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.7, duration: 0.15 }));
    addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.4, ease: 'elastic.out(1,.4)' }));

    // magnetic buttons
    $$('.btn:not(.btn-block):not(.add), .wa-float, .lang, .nav .brand').forEach((el) => {
      const s = el.classList.contains('wa-float') ? 0.45 : 0.3;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * s, y: (e.clientY - r.top - r.height / 2) * s, duration: 0.4, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.35)' }));
    });

    // hero parallax with the mouse
    const hero = $('.hero');
    const layers = [['.hero-grid', 18], ['.orb1', -50], ['.orb2', 40], ['.dash', -22]].map(([s, k]) => [$(s), k]).filter(([el]) => el);
    const movers = layers.map(([el, k]) => ({ k, x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }) }));
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      movers.forEach((m) => { m.x(px * m.k); m.y(py * m.k); });
      if (dash && !intro.isActive()) gsap.to(dash, { rotateY: px * 18, rotateX: -py * 14, transformPerspective: 1000, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
    });

    // 3D tilt + spotlight on cards
    $$('.card').forEach((c) => {
      const k = c.matches('.svc') ? 0.35 : 1; // the service cards hold a button and a list: a lighter tilt
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', `${px * 100}%`);
        c.style.setProperty('--my', `${py * 100}%`);
        gsap.to(c, { rotateY: (px - 0.5) * 16 * k, rotateX: -(py - 0.5) * 14 * k, z: 30 * k, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      });
      c.addEventListener('pointerleave', () => gsap.to(c, { rotateY: 0, rotateX: 0, z: 0, duration: 0.9, ease: 'elastic.out(1,.5)', overwrite: 'auto' }));
    });
  }

  // ══════════════ HERO ON SCROLL ══════════════
  if (has('.home-hero')) gsap.to('.home-hero .hero-inner', { yPercent: innerWidth < 900 ? 0 : 28, autoAlpha: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  if (dash) gsap.to(dash, { yPercent: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // ticker: scroll speed skews it and speeds it up
  const track = $('#ticker');
  if (track) {
  const tickerAnim = () => track.getAnimations?.()[0];
  let skew = 0;
  ScrollTrigger.create({
    onUpdate: (self) => {
      const v = gsap.utils.clamp(-1, 1, self.getVelocity() / 2500);
      const a = tickerAnim();
      if (a) a.playbackRate = 1 + Math.abs(v) * 5;
      skew = v * -14;
    },
  });
  gsap.ticker.add(() => {
    skew *= 0.9;
    gsap.set('#ticker span', { skewX: skew });
    const a = tickerAnim();
    if (a && a.playbackRate > 1) a.playbackRate = Math.max(1, a.playbackRate * 0.96);
  });
  }

  // ══════════════ SECTION HEADINGS ══════════════
  const revealHead = (h, quick) => gsap.fromTo($$('.wi', h), { yPercent: 115, rotate: 5 }, { yPercent: 0, rotate: 0, duration: quick ? 0.8 : 1.2, ease: 'expo.out', stagger: quick ? 0.03 : 0.07 });
  heads.forEach((h) => {
    gsap.set($$('.wi', h), { yPercent: 115 });
    ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true, onEnter: () => { h.dataset.in = '1'; revealHead(h); } });
  });
  $$('.kicker').forEach((k) => {
    gsap.fromTo(k, { '--k': 0, autoAlpha: 0, x: -30 * dir() }, { '--k': 1, autoAlpha: 1, x: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: k, start: 'top 90%', once: true } });
  });
  $$('.section .lead').forEach((l) => {
    gsap.from(l, { y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: l, start: 'top 90%', once: true } });
  });

  // ══════════════ PROOF + TESTIMONIALS ══════════════
  $$('.stats strong').forEach((el) => {
    // "+331", "AED 25M+", "2,000+", "42.2 مليار": the number counts up, the rest stays
    el = $('bdi', el) || el;
    if (el.children.length) return;
    const m = el.textContent.match(/^(\D*)([\d,]+)(?![.\d])(.*)$/s);
    if (!m || +m[2].replace(/,/g, '') < 9) return;
    const end = +m[2].replace(/,/g, ''); const o = { v: 0 };
    const put = (v) => { el.textContent = m[1] + (m[2].includes(',') ? Math.round(v).toLocaleString('en-US') : Math.round(v)) + m[3]; };
    put(0);
    gsap.to(o, { v: end, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => put(o.v), onComplete: () => put(end) });
  });
  [['main > section:not(.hero) .stats li', 0.08], ['.roas', 0], ['.logos-marquee', 0], ['.show-card', 0], ['.offer', 0], ['.w-card', 0.1], ['.row', 0.06], ['.brand-c', 0.08], ['.case', 0.1], ['.duo > article', 0.12], ['.tools li', 0.03], ['.logo-wall li', 0.02], ['.pics figure', 0.06], ['.incl li', 0.05], ['.w-wall figure', 0.05], ['.w-pair', 0.08], ['.w-store', 0.1], ['.w-more li', 0.06], ['.w-proof .card', 0.1], ['.c-box', 0.12], ['.c-quote', 0], ['.c-step', 0], ['.terms li', 0.05], ['.shot', 0], ['.phones', 0], ['.pain-turn', 0], ['.faq-list details', 0.06], ['.pf', 0.08]].forEach(([sel, st]) => {
    if (!has(sel)) return;
    gsap.set(sel, { y: 50, autoAlpha: 0 });
    ScrollTrigger.batch(sel, { start: 'top 94%', once: true, onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: st }) });
  });

  // ══════════════ SERVICES ══════════════
  if (has('.svc')) gsap.set('.svc', { y: 120, rotateX: -30, autoAlpha: 0, transformPerspective: 1000, transformOrigin: '50% 100%' });
  if (has('.svc')) ScrollTrigger.batch('.svc', {
    start: 'top 92%', once: true,
    onEnter: (batch) => {
      gsap.to(batch, { y: 0, rotateX: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out', stagger: 0.12 });
      batch.forEach((c, i) => gsap.delayedCall(0.15 + i * 0.12, () => scramble($('.card-num', c), $('.card-num', c).textContent)));
      gsap.from(batch.map((c) => $('.card-big', c)), { scale: 0.4, autoAlpha: 0, rotate: -15 * dir(), duration: 1.4, ease: 'expo.out', stagger: 0.12 });
    },
  });

  // mega marquee moves with the scroll
  if (has('.mega')) {
  gsap.fromTo('.mega-track', { xPercent: 0 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: '.mega', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  gsap.from('.mega-track .star', { rotate: -360, ease: 'none', scrollTrigger: { trigger: '.mega', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  }

  // ══════════════ PROCESS ══════════════
  $$('ol.steps').forEach((list) => {
    const steps = $$('.step', list);
    const sweep = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 80%', end: 'bottom 45%', scrub: 0.8 } });
    steps.forEach((s, i) => {
      sweep.to(s, { '--s': 1, ease: 'none', duration: 1, onStart: () => s.classList.add('lit'), onReverseComplete: () => s.classList.remove('lit') }, i);
    });
    gsap.set(steps, { y: 70, autoAlpha: 0 });
    ScrollTrigger.batch(steps, {
      start: 'top 90%', once: true,
      onEnter: (batch) => {
        gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.15 });
        batch.forEach((s, i) => { const n = $('.step-n', s); gsap.delayedCall(i * 0.15, () => scramble(n, n.textContent, 1.1)); });
      },
    });
  });

  // ══════════════ WHY ══════════════
  if (has('.why-copy .btn')) gsap.from('.why-copy .btn', { y: 40, scale: 0.8, autoAlpha: 0, duration: 1, ease: 'back.out(2)', scrollTrigger: { trigger: '.why-copy .btn', start: 'top 92%', once: true } });
  const whyItems = $$('.why-list li');
  if (whyItems.length) gsap.set(whyItems, { x: () => 90 * dir(), autoAlpha: 0, rotate: () => 3 * dir() });
  if (whyItems.length) ScrollTrigger.batch(whyItems, {
    start: 'top 92%', once: true,
    onEnter: (batch) => {
      gsap.to(batch, { x: 0, rotate: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.12 });
      gsap.fromTo(batch.map((li) => $('.why-ico', li)), { rotate: -540, scale: 0 }, { rotate: 0, scale: 1, duration: 1.4, ease: 'expo.out', stagger: 0.12 });
    },
  });
  whyItems.forEach((li) => li.addEventListener('pointerenter', () => gsap.fromTo($('.why-ico', li), { rotate: 0 }, { rotate: 360, scale: 1.4, duration: 0.7, ease: 'back.out(2)', onComplete: () => gsap.to($('.why-ico', li), { scale: 1, duration: 0.3 }) })));

  // ══════════════ REQUEST ══════════════
  if (has('.lead-card')) {
  gsap.fromTo('#ask', { clipPath: 'inset(6% 5% 6% 5% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '#ask', start: 'top bottom', end: 'top 25%', scrub: true } });
  gsap.from('.lead-card', { y: 140, rotate: () => 5 * dir(), autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.lead-card', start: 'top 92%', once: true } });
  gsap.from('#leadStep1 [data-step] > *', { y: 24, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.04, scrollTrigger: { trigger: '.lead-card', start: 'top 80%', once: true } });
  gsap.from('.request-points li', { x: () => -50 * dir(), autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.request-points', start: 'top 92%', once: true } });

  }

  // ══════════════ FOOTER ══════════════
  gsap.set('.contact-item', { y: 60, scale: 0.88, autoAlpha: 0 });
  ScrollTrigger.batch('.contact-item', { start: 'top 94%', once: true, onEnter: (b) => gsap.to(b, { y: 0, scale: 1, autoAlpha: 1, duration: 1, ease: 'back.out(1.6)', stagger: 0.08 }) });
  gsap.from('.footer-row > *', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.footer', start: 'top 98%', once: true } });

  // WhatsApp button wiggle every few seconds
  gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 6 })
    .to('.wa-float svg', { rotate: 14, duration: 0.07, repeat: 7, yoyo: true, ease: 'none' })
    .to('.wa-float svg', { rotate: 0, duration: 0.2 });

  // screen 2 of the form slides in
  const step2 = $('#leadStep2');
  if (step2)   new MutationObserver(() => {
    if (step2.hidden) return;
    gsap.from('#leadStep2 > *', { x: () => -30 * dir(), autoAlpha: 0, duration: 0.6, ease: 'power3.out', stagger: 0.04 });
  }).observe(step2, { attributes: true, attributeFilter: ['hidden'] });

  // smooth scrolling for in-page links (CSS smooth scrolling is off while animating)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    const target = a && a.getAttribute('href').length > 1 && document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
