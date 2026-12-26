// Identity 2027: our icon is the moving mark. It turns a quarter at every step.
// Nothing here is needed to read the page: without this file the icons simply stand still.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // the big icon of the first screen turns up to a quarter while its section leaves the screen
  const ico = document.querySelector('.hero-ico img');
  if (ico) {
    const hero = ico.closest('.hero');
    let busy = false;
    const turn = () => {
      busy = false;
      const part = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight || 1)));
      ico.style.setProperty('--turn', (part * 90).toFixed(1));
    };
    addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(turn); } }, { passive: true });
    turn();
  }

  // the mark before each step turns into place when the steps come on screen
  const flows = document.querySelectorAll('.flow');
  if (flows.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.remove('wait'); io.unobserve(e.target);
    }), { threshold: 0.3 });
    flows.forEach((f) => { f.classList.add('wait'); io.observe(f); });
  }
})();
