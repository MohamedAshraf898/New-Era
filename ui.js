// On every page: the menu, the moving client logos, the WhatsApp button and the bottom bar, and the intro video when it has an id.
(() => {
  const $ = (id) => document.getElementById(id);
  const burger = $('burger'), menu = $('mobileMenu');
  const setMenu = (open) => { burger.setAttribute('aria-expanded', String(open)); menu.hidden = !open; };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
  // the other language keeps the chosen services and the section
  $('langBtn')?.addEventListener('click', (e) => { const a = e.currentTarget; a.href = a.href.split(/[?#]/)[0] + location.search + location.hash; });
  // the bottom bar leaves when the form shows, so it never covers the send button
  const dock = $('dock'), ask = $('ask');
  if (dock && ask) new IntersectionObserver(([x]) => document.body.classList.toggle('at-form', x.isIntersecting), { rootMargin: '0px 0px -35% 0px' }).observe(ask);
  // the WhatsApp button steps aside while the form or the open services list is on screen, so it never covers a field or a button
  const list = $('prices');
  if (ask) new IntersectionObserver(([x]) => document.body.classList.toggle('in-form', x.isIntersecting), { rootMargin: '-20% 0px -20% 0px' }).observe(ask);
  if (list) new IntersectionObserver(([x]) => document.body.classList.toggle('in-list', x.isIntersecting), { rootMargin: '-30% 0px -30% 0px' }).observe(list);
  document.querySelector('[data-film]')?.addEventListener('click', (e) => {
    const [id, h] = e.currentTarget.dataset.film.split('/'), d = document.createElement('dialog');
    d.className = 'w-box'; d.innerHTML = `<button type="button" class="x">✕</button><iframe src="https://player.vimeo.com/video/${id}?autoplay=1&dnt=1${h ? `&h=${h}` : ''}" allow="autoplay; fullscreen; picture-in-picture" title="Operation-Gen"></iframe>`;
    d.addEventListener('click', (v) => { if (v.target === d || v.target.closest('button')) d.close(); }); d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal();
  });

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
})();
