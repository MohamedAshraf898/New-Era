// The home page: picking services, and the form in its two modes.
//   diagnose  3 steps: the end of step 1 creates the lead (POST /lead), the end of step 3 adds the answers (/details).
//             Step 2 follows the project: sells products, offers services, has a product but does not sell yet, or an idea
//   order     1 step: the chosen services go straight to the system
// Texts, language and services come from build.js (window.OG_HOME).
(() => {
  const { lang, base, services: SERVICES, offerEnd, t: T } = window.OG_HOME;
  const API = window.OG_CONFIG.api;
  const $ = (id) => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const fill = (k, o) => Object.entries(o).reduce((s, [n, v]) => s.replace(`{${n}}`, v), T[k]);
  const ar = lang === 'ar';
  const opened = Date.now();
  const track = window.OG_TRACK;
  const custom = window.OG_TRACK_CUSTOM;

  // ── the offer: one fixed end for every visitor. After it the original prices come back by themselves ──
  const end = Date.parse(offerEnd);
  const ended = end <= Date.now();
  if (ended) {
    SERVICES.forEach((s) => { if (s.was) s.price = s.was; if (s.askWas) s.ask = s.askWas; });
    all('[data-offer], .off').forEach((x) => x.remove());
    all('[data-was]').forEach((x) => { x.parentElement.querySelector('b').textContent = x.dataset.was; x.remove(); });
  } else {
    const tick = () => {
      const left = Math.floor((end - Date.now()) / 1000);
      if (left <= 0) { location.reload(); return; }
      const d = Math.floor(left / 86400); const h = Math.floor(left / 3600) % 24; const m = Math.floor(left / 60) % 60;
      const v = { d, h, m, s: left % 60 };
      all('#offer [data-t]').forEach((x) => { x.textContent = String(v[x.dataset.t]).padStart(2, '0'); });
      const hours = d * 24 + h;
      $('dealLeft').textContent = !ar ? (d > 1 ? `ends 3 January, ${d} days left` : `${hours} h ${m} min left`)
        : d > 1 ? `ينتهي 3 يناير، باقي ${d === 2 ? 'يومان' : `${d} ${d > 10 ? 'يومًا' : 'أيام'}`}` : `باقي ${hours} ${hours > 2 && hours < 11 ? 'ساعات' : 'ساعة'} و${m} دقيقة`;
    };
    tick();
    setInterval(tick, 1000);
  }

  // ── services: the fallback prices show at once, then the system's own menu replaces them ──
  const chosen = new Set();
  let mode = 'diagnose';
  const aed = (n) => (ar ? `${n.toLocaleString('en-US')} درهم` : `AED ${n.toLocaleString('en-US')}`);
  const priceOf = (s) => s.ask || aed(s.price) + (s.share ? ` ${s.unitShare}` : s.monthly ? ` ${T['s.month']}` : s.unit ? ` ${s.unit}` : '');
  const picked = () => SERVICES.filter((s) => chosen.has(s.key));

  function sumText() {
    const list = picked();
    const add = (monthly) => list.filter((s) => s.price !== null && !s.each && Boolean(s.monthly) === monthly).reduce((n, s) => n + s.price, 0);
    const once = add(false); const month = add(true);
    const open = list.some((s) => s.price === null);
    return [
      once && `${aed(once)} ${T['s.once']}`, month && `${aed(month)} ${T['s.month']}`,
      list.some((s) => s.share) && T['s.share'],
      ...list.filter((s) => s.each).map((s) => `${aed(s.price)} ${s.unit}`),
      open && (list.some((s) => s.price !== null) ? T['s.rest'] : T['s.agree']),
    ].filter(Boolean).join(ar ? '، ' : ', ');
  }
  function draw() {
    const list = picked();
    all('[data-service]').forEach((li) => {
      const s = SERVICES.find((x) => x.key === li.dataset.service);
      const b = li.querySelector('.add'); const on = chosen.has(s.key);
      b.setAttribute('aria-pressed', on); b.textContent = on ? T['s.added'] : T['s.add']; li.classList.toggle('on', on);
      if (s.price !== null) li.querySelector('[data-price]').textContent = aed(s.price);
    });
    $('total').hidden = !list.length;
    $('totalNames').textContent = list.map((s) => s.name).join(ar ? '، ' : ', ');
    $('totalSum').textContent = $('formSum').textContent = sumText();
    $('fullNote').hidden = !list.some((s) => s.full);
    $('dockOrder').textContent = list.length ? fill('dock.count', { n: list.length }) : T['cta.order'];
    $('dockOrder').href = list.length ? '#ask' : '#prices';
    if (list.length) $('dockOrder').dataset.go = 'order'; else delete $('dockOrder').dataset.go;
    all('input', $('needsList')).forEach((i) => {
      i.checked = chosen.has(i.value);
      i.closest('label').querySelector('b').textContent = priceOf(SERVICES.find((s) => s.key === i.value));
    });
    if (list.length) $('pickErr').hidden = true;
    $('placeBox').hidden = mode !== 'order' || !chosen.has('shoot'); // where: asked for shooting only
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
        s.full = !!it?.full; // the waiting list is on
        if (it && !ended && s.price !== null && it.priceType === (s.monthly ? 'MONTHLY' : 'FIXED')) s.price = it.price;
      });
      draw();
    })
    .catch(() => { if (tries > 1) setTimeout(() => loadServices(tries - 1), 2000); });
  if (!window.OG_DEMO) loadServices(3);

  // ── the form ──
  const form1 = $('leadStep1');
  const form2 = $('leadStep2');
  const names = ['r.s1', 'r.s2', 'r.s3'];
  let step = 1;
  let token = '';
  let busy = false;
  let sent = ''; // step 1 as it was last saved: nothing goes out again when they come back and change nothing
  let moved = false; // said they sell but have no link: the questions changed to "has a product, not selling yet"
  const val = (form, name) => (form.elements[name]?.value ?? '').trim();
  const checked = (name, form = form2) => all(`[name="${name}"]:checked`, form).map((i) => i.value);
  const one = (name, form = form2) => checked(name, form)[0] ?? null;
  const emailOk = (v) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
  // a UAE mobile: 9 digits starting with 5, whatever was typed before them (0, 971, 00971)
  const digits = (v) => v.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^(00971|971)/, '').replace(/^0/, '');
  const phoneOk = (v) => /^5\d{8}$/.test(digits(v));
  const fullPhone = () => `+971${digits(val(form1, 'phone'))}`;
  const path = () => { const st = moved ? 'NOT_STARTED' : one('projectStage', form1); return st === 'SELLING' ? one('offering') ?? 'PRODUCTS' : st; };

  function drawForm() {
    const order = mode === 'order';
    form1.hidden = step !== 1; form2.hidden = step === 1;
    all('[data-only]').forEach((d) => { d.hidden = d.dataset.only !== mode; });
    all('[data-path]').forEach((d) => { d.hidden = !d.dataset.path.split(' ').includes(path()); });
    $('agree').hidden = !order && step === 2;
    all('[data-step]', form2).forEach((d) => { d.hidden = Number(d.dataset.step) !== step; });
    $('pickBox').hidden = !order; $('placeBox').hidden = !order || !chosen.has('shoot'); $('prog').hidden = order;
    $('progText').textContent = `${fill('r.step', { n: step })}: ${T[names[step - 1]]}`;
    [1, 2, 3].forEach((n) => $(`stepBar${n}`).classList.toggle('on', n <= step));
    $('next1').textContent = order ? T['o.send'] : T['r.next'];
    $('send2').textContent = step < 3 ? T['r.next'] : one('startWhen') === 'NOT_READY' ? T['r.send'] : T['r.sendBook'];
    document.querySelector('[data-btn]').textContent = (step === 1 ? $('next1') : $('send2')).textContent;
    $('after').textContent = order ? T['o.after'] : T[`r.a${step}`];
    say(1, ''); say(2, ''); $('status2').className = 'err';
  }
  function setMode(m) {
    if (busy) return;
    if (m !== mode) { mode = m; step = 1; }
    all('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    all('[data-title]').forEach((h) => { h.hidden = h.dataset.title !== m; });
    document.querySelector('[data-only-copy]').hidden = m === 'order';
    drawForm();
  }
  // the message shows above the button, or under the question it is about (at), so it is in view with it
  function say(n, text, at) { const p = $(`status${n}`); if (at) at.after(p); else $(n === 1 ? 'next1' : 'send2').before(p); p.textContent = text; p.hidden = !text; }
  const go = (n) => { step = n; drawForm(); $('ask').scrollIntoView(); (n === 1 ? form1.elements.name : form2.querySelector(`[data-step="${n}"] :is(input, textarea)`)).focus({ preventScroll: true }); };

  // the first question on this screen without a (valid) answer: name it and move there
  const okValue = (el) => { const v = el.value.trim(); return el.name === 'email' ? emailOk(v) : el.name === 'phone' ? phoneOk(v) : el.name === 'name' ? v.length >= 2 : Boolean(v); };
  function complete() {
    const n = step === 1 ? 1 : 2;
    const el = all(`[data-step="${step}"] input:not([type=radio]):not([type=checkbox]), [data-step="${step}"] textarea, [data-step="${step}"] fieldset`).find((x) => {
      if (x.id === 'pickBox' || x.closest('#pickBox') || x.closest('[hidden]')) return false;
      return x.tagName === 'FIELDSET' ? !x.querySelector('input:checked') : x.required && !okValue(x);
    });
    if (!el) { say(n, ''); return true; }
    const set = el.tagName === 'FIELDSET';
    const own = { link: 'r.e.link', phone: 'r.e.phone', email: el.value?.trim() ? 'r.e.email' : '' }[el.name];
    $('status2').className = 'err';
    const at = set ? el : el.closest('label');
    if (own) { say(n, T[own], at); el.focus(); return false; }
    say(n, fill(set ? 'r.miss' : 'r.fill', { q: (set ? el.querySelector('legend') : el.closest('label').firstElementChild).textContent }), at);
    (set ? el.querySelector('input') : el).focus();
    return false;
  }

  async function post(url, body, n) {
    if (window.OG_DEMO) return { token: 'demo', ready: one('startWhen') !== 'NOT_READY' }; // the trial copy sends nothing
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
  // creates the lead (or corrects it, after going back) and keeps its token
  async function createLead(needs) {
    const who = { name: val(form1, 'name'), email: val(form1, 'email'), phone: fullPhone() };
    const more = needs ? { brand: val(form1, 'brand'), needs } : { v: 3, callOk: one('callOk', form1) === 'yes', projectStage: one('projectStage', form1) };
    const key = JSON.stringify([who, more]);
    if (key === sent) return true;
    const data = await post(`${API}/lead`, { ...who, ...more, ...(token && !needs ? { token } : {}), locale: lang, website: val(form1, 'website'), elapsedMs: Date.now() - opened, source: window.OG_SOURCE() }, 1);
    if (!data?.token) return false;
    token = data.token; sent = key;
    return true;
  }
  const keep = (more) => { try { sessionStorage.setItem('og-lead', JSON.stringify({ token, name: val(form1, 'name'), email: val(form1, 'email'), phone: fullPhone(), ...more })); } catch { /* private mode */ } };
  const stepped = new Set(); // each step is reported once, also after going back
  const stepDone = (n, more = {}) => { if (stepped.has(n)) return; stepped.add(n); custom('LeadStep', { step: n, ...more }); };
  const details = (body, n) => post(`${API}/lead/${encodeURIComponent(token)}/details`, body, n);
  const thanks = () => { location.href = `${base}thanks.html?t=${encodeURIComponent(token)}&lang=${lang}${mode === 'order' ? '&for=order' : ''}`; };

  form1.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'order' && !chosen.size) { $('pickErr').hidden = false; $('needsList').querySelector('input').focus(); return; }
    if (!complete()) return;
    form1.elements.phone.value = digits(val(form1, 'phone'));
    if (mode === 'diagnose') {
      if (!await createLead()) return;
      stepDone(1);
      go(2);
      return;
    }
    const ids = picked().filter((s) => s.id).map((s) => s.id);
    const others = picked().filter((s) => !s.id).map((s) => s.name);
    if (!await createLead(ids.length ? ids : ['DIAGNOSE'])) return;
    const place = chosen.has('shoot') && all('[name=emirate]:checked', form1)[0]?.nextElementSibling.textContent;
    const note = [others.length && `طلب مباشر: ${others.join('، ')}`, place && `مكان التصوير: ${place}`].filter(Boolean).join('. ');
    if (note && !await details({ message: note }, 1)) return;
    custom('ServiceOrder', { services: picked().map((s) => s.key).join(',') });
    keep({ ready: true });
    thanks();
  });
  form2.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || !complete()) return;
    if (step === 2) { stepDone(2, { path: path() }); go(3); return; }
    const p = path();
    const selling = p === 'PRODUCTS' || p === 'SERVICES';
    const body = {
      v: 3, projectStage: selling ? 'SELLING' : p, goal: val(form2, 'goal'), decision: one('decision'), startWhen: one('startWhen'),
      ...(selling ? { offering: p, brand: val(form2, 'brand'), activity: val(form2, 'activity'), adSpend: one('adSpend') } : {}),
      ...(p === 'PRODUCTS' ? { link: val(form2, 'link'), sales: one('sales') } : p === 'SERVICES' ? { link: val(form2, 'site') } : {}),
      ...(p === 'NOT_STARTED' ? { activity: val(form2, 'product'), ready: checked('ready'), saidSelling: moved, ...(moved ? { brand: val(form2, 'brand') } : {}) } : {}),
      ...(p === 'IDEA' ? { activity: val(form2, 'idea') } : {}),
    };
    const ok = await details(body, 2);
    if (!ok) return;
    stepDone(3, { path: p });
    // Meta's Lead: only at the end, only stores and products, only when ready to start (the system decides). The
    // thank-you page sends it, so leaving this page cannot cut it off.
    keep({ ready: ok.ready, store: ok.store, meta: ok.metaLead });
    thanks();
  });
  $('backBtn').addEventListener('click', () => { if (busy) return; if (step === 2) moved = false; go(step - 1); });
  $('noLink').addEventListener('click', () => { moved = true; drawForm(); $('status2').className = 'info'; say(2, T['r.moved']); $('ask').scrollIntoView(); form2.elements.product.focus({ preventScroll: true }); });
  form2.addEventListener('change', (e) => {
    if (e.target.name === 'offering') drawForm();
    if (e.target.name === 'startWhen') { $('send2').textContent = e.target.value === 'NOT_READY' ? T['r.send'] : T['r.sendBook']; document.querySelector('[data-btn]').textContent = $('send2').textContent; }
    // "nothing yet" stands alone
    if (e.target.name === 'ready' && e.target.checked) all('[name=ready]', form2).forEach((i) => { if ((i.value === 'NOTHING') !== (e.target.value === 'NOTHING')) i.checked = false; });
  });
  form1.addEventListener('change', (e) => { if (e.target.name === 'projectStage') moved = false; });
  document.querySelector('.lead-card').addEventListener('input', () => custom('FormStart'), { once: true });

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
})();
