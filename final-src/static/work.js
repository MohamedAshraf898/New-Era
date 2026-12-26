// Behaviour of the portfolio pages: image and video viewer, copy and share buttons, and the home page strip.
{
  const ids = window.OG_VIDEOS.work, u = window.OG_UI;

  // viewer: a picture, or a video with the next and previous ones of the same row
  const box = document.createElement('dialog');
  box.className = 'w-box';
  document.body.append(box);
  const COPIES = ["rc-mazzah", "rc-ams", "rc-ch", "rc-dhad", "rc-najd", "rc-shk", "rc-jukhat", "rc-joker", "mazzah-v", "rc-dg", "rc-maz", "rc-bay"], ROOT = document.querySelector('script[src$="work.js"]').getAttribute('src').replace('work.js', '');
  const player = (key, title) => {
    if (COPIES.includes(key)) return Object.assign(document.createElement('video'), { src: `${ROOT}media/${key}.mp4`, controls: true, autoplay: true, playsInline: true });
    const a = document.createElement('a'), img = document.querySelector(`[data-g="${key}"] img`).cloneNode();
    img.loading = 'eager'; a.className = 'out'; a.target = '_blank'; a.rel = 'noopener'; a.href = `https://vimeo.com/${ids[key]}`; a.title = title; a.append(img, 'شاهده على فيميو');
    return a;
  };
  let row = [], at = 0;
  const show = () => {
    const b = row[at], img = b.querySelector('img'), film = !!ids[b.dataset.g];
    const [name, note] = img.alt.split(': ');
    const media = film ? player(b.dataset.g, img.alt) : img.cloneNode();
    if (!film) media.loading = 'eager';
    box.classList.toggle('w-vid', film);
    box.innerHTML = `<button type="button" class="x" data-close aria-label="${u.close}">✕</button><div class="bar"><p><b></b><span></span></p>${b.dataset.href ? `<a class="btn btn-red btn-sm" data-close>${u.open}</a>` : ''}</div>
      ${film && row.length > 1 ? `<div class="pager"><button type="button" data-step="-1" aria-label="${u.prev}"><i class="flip">←</i></button><span dir="ltr">${at + 1} / ${row.length}</span><button type="button" data-step="1" aria-label="${u.next2}"><i class="flip">→</i></button></div>` : ''}`;
    box.prepend(media);
    box.querySelector('.bar b').textContent = name;
    box.querySelector('.bar p span').textContent = note || '';
    if (b.dataset.href) box.querySelector('a').href = b.dataset.href;
  };
  const step = (n) => { at = (at + n + row.length) % row.length; show(); box.querySelector(`[data-step="${n}"]`).focus(); };
  const openTile = (b) => {
    row = ids[b.dataset.g] ? [...b.closest('.w-reel, .c-film, .w-wall').querySelectorAll('[data-g]')].filter((x) => ids[x.dataset.g]) : [b];
    at = row.indexOf(b);
    show();
    box.showModal(); document.documentElement.classList.add('viewing');
  };
  box.addEventListener('click', (e) => {
    const s = e.target.closest('[data-step]');
    if (s) step(+s.dataset.step);
    else if (e.target === box || e.target.closest('[data-close]')) box.close();
  });
  box.addEventListener('keydown', (e) => {
    if (row.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    step((e.key === 'ArrowRight') === (document.documentElement.dir !== 'rtl') ? 1 : -1);
  });
  box.addEventListener('close', () => { box.innerHTML = ''; document.documentElement.classList.remove('viewing'); });

  // silent moving covers: loaded only when a cover is on screen, and not for visitors who save data or reduce motion
  const covers = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
    const seen = new IntersectionObserver((list) => list.forEach(({ target: b, isIntersecting: on }) => {
      let m = b.querySelector('video');
      if (on && !m) {
        m = document.createElement('video');
        Object.assign(m, { muted: true, loop: true, playsInline: true, src: b.querySelector('img').src.replace('/img/', '/clips/').replace('.webp', '.mp4') });
        m.setAttribute('aria-hidden', 'true');
        b.querySelector('img').after(m);
      }
      if (m) { if (on) m.play().catch(() => {}); else m.pause(); }
    }), { threshold: 0.6 });
    document.querySelectorAll('.w-reel [data-g^="rc-"]').forEach((b) => seen.observe(b));
  };
  // a play mark only where a Vimeo id exists; share links carry this page's address
  const ready = () => {
    document.querySelectorAll('[data-g][data-v]').forEach((b) => b.classList.toggle('play', !!ids[b.dataset.g]));
    document.querySelectorAll('[data-share]').forEach((a) => { a.href = `https://wa.me/?text=${encodeURIComponent(`${a.dataset.share}\n${location.href}`)}`; if (navigator.share) a.onclick = (e) => { e.preventDefault(); navigator.share({ text: a.dataset.share, url: location.href }).catch(() => {}); }; });
    { const on = document.querySelector('.w-tabs [aria-current]'), bar = on?.parentElement; if (on) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.clientWidth) / 2; }
  };
  document.addEventListener('click', async (e) => {
    const g = e.target.closest('[data-g]'), cp = e.target.closest('[data-copy]');
    if (g) openTile(g);
    if (cp) { try { await navigator.clipboard.writeText(location.href); cp.textContent = cp.dataset.copy; } catch { cp.textContent = location.href; } }
  });

  ready();
  covers();
}
