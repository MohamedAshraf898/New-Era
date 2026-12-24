// The home page: picking services, and the form in its two modes.
//   diagnose  3 steps: the end of step 1 creates the lead (POST /lead), the end of step 3 adds the answers (/details)
//   order     1 step: the chosen services go straight to the system
// Texts, language and services come from build.js (window.OG_HOME).
(() => {
  const { lang, base, services: SERVICES, t: T } = window.OG_HOME;
  const API = window.OG_CONFIG.api;
  const $ = (id) => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const fill = (k, o) => Object.entries(o).reduce((s, [n, v]) => s.replace(`{${n}}`, v), T[k]);
  const ar = lang === 'ar';
  const opened = Date.now();
  const track = window.OG_TRACK;
  const custom = window.OG_TRACK_CUSTOM;

  // ── services: the fallback prices show at once, then the system's own menu replaces them ──
  const chosen = new Set();
  const aed = (n) => (ar ? `${n.toLocaleString('en-US')} درهم` : `AED ${n.toLocaleString('en-US')}`);
  const priceOf = (s) => s.ask || aed(s.price) + (s.monthly ? ` ${T['s.month']}` : s.unit ? ` ${s.unit}` : '');
  const picked = () => SERVICES.filter((s) => chosen.has(s.key));

  function sumText() {
    const list = picked();
    const add = (monthly) => list.filter((s) => s.price !== null && !s.each && Boolean(s.monthly) === monthly).reduce((n, s) => n + s.price, 0);
    const once = add(false); const month = add(true);
    const open = list.some((s) => s.price === null);
    return [
      once && `${aed(once)} ${T['s.once']}`, month && `${aed(month)} ${T['s.month']}`,
      ...list.filter((s) => s.each).map((s) => `${aed(s.price)} ${s.unit}`),
      open && (list.some((s) => s.price !== null) ? T['s.rest'] : T['s.agree']),
    ].filter(Boolean).join(ar ? '، ' : ', ');
  }
  function draw() {
    const list = picked();
    all('[data-service]').forEach((li) => {
      const s = SERVICES.find((x) => x.key === li.dataset.service);
      li.querySelector('.add').setAttribute('aria-pressed', chosen.has(s.key));
      if (s.price !== null) li.querySelector('[data-price]').textContent = aed(s.price);
    });
    $('total').hidden = !list.length;
    $('totalNames').textContent = list.map((s) => s.name).join(ar ? '، ' : ', ');
    $('totalSum').textContent = $('formSum').textContent = sumText();
    $('dockOrder').textContent = list.length ? fill('dock.count', { n: list.length }) : T['cta.order'];
    $('dockOrder').href = list.length ? '#ask' : '#prices';
    if (list.length) $('dockOrder').dataset.go = 'order'; else delete $('dockOrder').dataset.go;
    all('input', $('needsList')).forEach((i) => {
      i.checked = chosen.has(i.value);
      i.closest('label').querySelector('b').textContent = priceOf(SERVICES.find((s) => s.key === i.value));
    });
    if (list.length) $('pickErr').hidden = true;
  }
  function toggle(key, on = !chosen.has(key)) {
    const s = SERVICES.find((x) => x.key === key);
    if (on && !chosen.has(key)) track('AddToCart', { content_name: s.names[1], ...(s.price === null ? {} : { value: s.price, currency: 'AED' }) });
    if (on) chosen.add(key); else chosen.delete(key);
    draw();
  }
  SERVICES.forEach((s) => {
    const l = document.createElement('label');
    l.innerHTML = '<input type="checkbox"><span></span><b></b>';
    l.querySelector('input').value = s.key;
    l.querySelector('span').textContent = s.name;
    l.querySelector('input').addEventListener('change', (e) => toggle(s.key, e.target.checked));
    $('needsList').append(l);
  });
  const loadServices = (tries) => fetch(`${API}/services`)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(({ items }) => {
      if (!items?.length) return;
      SERVICES.forEach((s) => {
        const it = items.find((x) => x.id === s.id) || items.find((x) => s.names.includes(x.nameAr) || s.names.includes(x.name));
        s.id = it ? it.id : null; // not in the menu: the order names it in the message instead
        if (it && s.price !== null && it.priceType === (s.monthly ? 'MONTHLY' : 'FIXED')) s.price = it.price;
      });
      draw();
    })
    .catch(() => { if (tries > 1) setTimeout(() => loadServices(tries - 1), 2000); });
  loadServices(3);

  // ── the form ──
  const form1 = $('leadStep1');
  const form2 = $('leadStep2');
  const names = ['r.s1', 'r.s2', 'r.s3'];
  let mode = 'diagnose';
  let step = 1;
  let token = '';
  let busy = false;
  const tokens = new Map(); // the same details sent again (back, or a retry) keep their lead instead of making a second one
  const val = (form, name) => (form.elements[name]?.value ?? '').trim();
  const checked = (name) => all(`[name="${name}"]:checked`, form2).map((i) => i.value);
  const emailOk = (v) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
  const phoneOk = (v) => v.replace(/\D/g, '').length >= 6;
  const fullPhone = () => `${form1.elements.cc.value} ${val(form1, 'phone')}`.trim();

  function drawForm() {
    const order = mode === 'order';
    form1.hidden = step !== 1; form2.hidden = step === 1;
    all('[data-step]', form2).forEach((d) => { d.hidden = Number(d.dataset.step) !== step; });
    $('pickBox').hidden = !order; $('prog').hidden = order;
    $('progText').textContent = `${fill('r.step', { n: step })}: ${T[names[step - 1]]}`;
    [1, 2, 3].forEach((n) => $(`stepBar${n}`).classList.toggle('on', n <= step));
    $('next1').textContent = order ? T['o.send'] : T['r.next'];
    $('send2').textContent = step === 3 ? T['r.send'] : T['r.next'];
    $('after').textContent = order ? T['o.after'] : T[`r.a${step}`];
    say(1, ''); say(2, '');
  }
  function setMode(m) {
    if (busy) return;
    if (m !== mode) { mode = m; step = 1; }
    all('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    all('[data-title]').forEach((h) => { h.hidden = h.dataset.title !== m; });
    drawForm();
  }
  function say(n, text) { const p = $(`status${n}`); p.textContent = text; p.hidden = !text; }
  const go = (n) => { step = n; drawForm(); $('ask').scrollIntoView(); (n === 1 ? form1.elements.name : form2.querySelector(`[data-step="${n}"] input`)).focus({ preventScroll: true }); };

  // the first question on this screen without a (valid) answer: name it and move there
  const okValue = (el) => { const v = el.value.trim(); return el.name === 'email' ? emailOk(v) : el.name === 'phone' ? phoneOk(v) : el.name === 'name' ? v.length >= 2 : Boolean(v); };
  function complete() {
    const n = step === 1 ? 1 : 2;
    const el = all(`[data-step="${step}"] input, [data-step="${step}"] textarea, [data-step="${step}"] fieldset`).find((x) => {
      if (x.id === 'pickBox' || x.closest('#pickBox')) return false;
      return x.tagName === 'FIELDSET' ? !x.querySelector('input:checked') : x.required && !okValue(x);
    });
    if (!el) { say(n, ''); return true; }
    const set = el.tagName === 'FIELDSET';
    say(n, fill(set ? 'r.miss' : 'r.fill', { q: (set ? el.querySelector('legend') : el.closest('label').firstElementChild).textContent }));
    (set ? el.querySelector('input') : el).focus();
    return false;
  }

  async function post(url, body, n) {
    const btn = n === 1 ? $('next1') : $('send2');
    const label = btn.textContent;
    busy = true; btn.disabled = true; btn.textContent = T['f.sending']; say(n, '');
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      const wrong = Object.keys(data?.error?.fields ?? {}).map((f) => form1.elements[f]).find((el) => el?.closest?.('label'));
      if (res.status === 400 && n === 1 && wrong) { say(n, fill('r.fill', { q: wrong.closest('label').firstElementChild.textContent })); wrong.focus(); } else say(n, res.status === 429 ? T['e.limit'] : T['e.generic']);
    } catch {
      say(n, T['e.generic']);
    } finally {
      busy = false; btn.disabled = false; btn.textContent = label;
    }
    return null;
  }
  // creates the lead and keeps its token
  async function createLead(needs) {
    const who = { name: val(form1, 'name'), email: val(form1, 'email'), phone: fullPhone(), brand: val(form1, 'brand') };
    const key = JSON.stringify([who, needs]);
    if (tokens.has(key)) { token = tokens.get(key); return true; }
    const data = await post(`${API}/lead`, { ...who, needs, locale: lang, website: val(form1, 'website'), elapsedMs: Date.now() - opened, source: window.OG_SOURCE() }, 1);
    if (!data?.token) return false;
    token = data.token;
    const first = !tokens.size;
    tokens.set(key, token);
    try { sessionStorage.setItem('og-lead', JSON.stringify({ token, name: who.name, email: who.email, phone: who.phone })); } catch { /* private mode */ }
    // one Lead per visitor, even when they come back and correct their details
    if (first) track('Lead', { content_name: 'website form', mode }, token);
    return true;
  }
  const stepped = new Set(); // each step is reported once, also after going back
  const stepDone = (n, more = {}) => { if (stepped.has(n)) return; stepped.add(n); custom('LeadStep', { step: n, ...more }); };
  const details = (body, n) => post(`${API}/lead/${encodeURIComponent(token)}/details`, body, n);
  const thanks = () => { location.href = `${base}thanks.html?t=${encodeURIComponent(token)}&lang=${lang}${mode === 'order' ? '&for=order' : ''}`; };

  form1.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'order' && !chosen.size) { $('pickErr').hidden = false; $('needsList').querySelector('input').focus(); return; }
    if (!complete()) return;
    if (mode === 'diagnose') {
      if (!await createLead(['DIAGNOSE'])) return;
      stepDone(1);
      go(2);
      return;
    }
    const ids = picked().filter((s) => s.id).map((s) => s.id);
    const others = picked().filter((s) => !s.id).map((s) => s.name);
    if (!await createLead(ids.length ? ids : ['DIAGNOSE'])) return;
    if (others.length && !await details({ message: `طلب مباشر: ${others.join('، ')}` }, 1)) return;
    thanks();
  });
  form2.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || !complete()) return;
    if (step === 2) { stepDone(2); go(3); return; }
    const one = (n) => checked(n)[0] ?? null;
    const problem = checked('problem');
    const ok = await details({
      industry: one('industry'), link: val(form2, 'link'), sales: one('sales'), adSpend: one('adSpend'),
      problem, goal: val(form2, 'goal'), decision: one('decision'), startWhen: one('startWhen'),
    }, 2);
    if (!ok) return;
    stepDone(3, { problem: problem.join(',') });
    thanks();
  });
  $('backBtn').addEventListener('click', () => { if (!busy) go(step - 1); });
  document.querySelector('.card').addEventListener('input', () => custom('FormStart'), { once: true });

  // ── buttons ──
  document.addEventListener('click', (e) => {
    const add = e.target.closest('.add'); const cta = e.target.closest('[data-place]'); const m = e.target.closest('[data-mode]');
    if (add) toggle(add.closest('[data-service]').dataset.service);
    if (cta) {
      const order = cta.dataset.go === 'order' || cta.hasAttribute('data-order');
      custom(order ? 'ClickOrder' : 'ClickDiagnose', { place: cta.dataset.place });
      if (cta.dataset.go) setMode(cta.dataset.go);
    }
    if (m) setMode(m.dataset.mode);
  });

  // /?service=shoot,ads#ask opens the order form with those services chosen
  const asked = (new URLSearchParams(location.search).get('service') || '').split(',').filter((k) => SERVICES.some((s) => s.key === k));
  asked.forEach((k) => chosen.add(k));
  setMode(asked.length ? 'order' : 'diagnose');
  draw();
  // the bottom bar leaves when the form shows, so it never covers the send button
  new IntersectionObserver(([x]) => $('dock').classList.toggle('off', x.isIntersecting), { rootMargin: '0px 0px -35% 0px' }).observe($('ask'));
})();
