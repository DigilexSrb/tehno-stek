/* Tehno Štek — početna strana */
(() => {
  const { $, $$, fmt, esc, DATA, PRODUCTS, inCat, variety, card, energy, catUrl, prodUrl, toast } = window.TS;
  const art = name => `<svg class="art"><use href="#art-${name}"/></svg>`;

  /* ---------- Kategorije (heksagoni) ---------- */
  const HOME_CATS = ['ves', 'frizideri', 'sporeti', 'sudomasine', 'klime', 'tv', 'mali', 'usisivaci'];
  $('#cats').innerHTML = HOME_CATS.filter(k => DATA.cats[k]).map(k => {
    const c = DATA.cats[k];
    return `<a href="${catUrl(k)}" class="cat">
      <span class="cat__hex"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><use href="#i-hex"/></svg>${art(c.icon)}</span>
      <b>${esc(c.label)}</b><small>${c.count} na stanju</small>
    </a>`;
  }).join('');

  /* ---------- Tabovi ---------- */
  const grid = $('#gridFeatured');
  const tabMore = $('#tabMore');
  const renderTab = cat => {
    grid.innerHTML = variety(inCat(cat), 8).map(card).join('');
    if (tabMore) tabMore.href = catUrl(cat);
  };
  renderTab('ves');
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b || b.classList.contains('is-active')) return;
    $$('.tab').forEach(t => t.classList.toggle('is-active', t === b));
    grid.classList.add('is-switching');
    setTimeout(() => { renderTab(b.dataset.tab); grid.classList.remove('is-switching'); }, 220);
  });

  /* ---------- Redovi po kategoriji ---------- */
  $$('[data-row]').forEach(row => {
    const items = variety(inCat(row.dataset.row), 12);
    if (!items.length) { row.closest('section').hidden = true; return; }
    row.innerHTML = items.map(card).join('');
    const more = row.closest('section').querySelector('.sec-head__more');
    if (more) more.href = catUrl(row.dataset.row);
  });

  /* ---------- Brendovi ---------- */
  const brandCount = {};
  PRODUCTS.forEach(p => { if (p.brand) brandCount[p.brand] = (brandCount[p.brand] || 0) + 1; });
  $('#brands').innerHTML = Object.entries(brandCount).sort((a, b) => b[1] - a[1]).slice(0, 12)
    .map(([b]) => `<a href="kategorija.html?${new URLSearchParams({ brend: b })}">${esc(b)}</a>`).join('');

  /* ---------- Dnevni štek: menja se svakog dana ---------- */
  const dealPool = PRODUCTS.filter(p => ['ves', 'frizideri', 'sudomasine', 'tv', 'klime'].includes(p.cat) && p.stock === 'ok' && p.specs.length);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  const DEAL = dealPool[day % dealPool.length];
  if (DEAL) {
    $('#dealImg').src = DEAL.img; $('#dealImg').alt = DEAL.full;
    $('#dealImgLink').href = prodUrl(DEAL.id);
    $('#dealBrand').textContent = DEAL.brand;
    $('#dealName').innerHTML = `<a href="${prodUrl(DEAL.id)}">${esc(DEAL.name)}</a>`;
    $('#dealSpecs').innerHTML = DEAL.specs.map(s => `<li>${esc(s)}</li>`).join('') +
      (DEAL.energy ? `<li>Energetska klasa ${energy(DEAL.energy)}</li>` : '');
    $('#dealPrice').textContent = fmt(DEAL.price);
    $('#dealStock').innerHTML = '<span class="avail">Na stanju</span>';
    $('#dealAdd').dataset.add = DEAL.id;
  } else $('#stek').hidden = true;

  /* ---------- Slider ---------- */
  const slides = $$('.slide'), dots = $$('.slider__dot');
  let cur = 0, timer;
  const go = i => {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-active', k === cur));
    dots.forEach((d, k) => d.classList.toggle('is-active', k === cur));
  };
  const auto = () => { clearInterval(timer); timer = setInterval(() => go(cur + 1), 6000); };
  dots.forEach((d, i) => d.addEventListener('click', () => { go(i); auto(); }));
  const sl = $('#slider');
  sl.addEventListener('mouseenter', () => clearInterval(timer));
  sl.addEventListener('mouseleave', auto);
  let sx = 0;
  sl.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  sl.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); auto(); } });
  auto();

  /* ---------- Odbrojavanje do ponoći ---------- */
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    const now = new Date(), end = new Date(now); end.setHours(24, 0, 0, 0);
    const d = Math.max(0, Math.floor((end - now) / 1000));
    $('[data-t="h"]').textContent = pad(Math.floor(d / 3600));
    $('[data-t="m"]').textContent = pad(Math.floor(d % 3600 / 60));
    $('[data-t="s"]').textContent = pad(d % 60);
  };
  tick(); setInterval(tick, 1000);

  /* ---------- Vodič: filtrira prave veš mašine iz kataloga ---------- */
  const budget = $('#budget'), out = $('#budgetOut'), countEl = $('#finderCount');
  const kg = p => { const m = (p.full + ' ' + p.specs.join(' ')).match(/(\d+(?:[.,]\d+)?)\s?kg/i); return m ? parseFloat(m[1].replace(',', '.')) : 0; };
  const widthCm = p => { const m = p.full.match(/širina\s?(\d+)\s?cm/i); return m ? +m[1] : 60; };
  let finderHits = [];
  const finderCalc = () => {
    const minKg = +$('[data-q="people"] .is-on').dataset.v;
    const type = $('[data-q="width"] .is-on').dataset.v;
    const b = +budget.value;
    out.textContent = b >= 150000 ? 'bez ograničenja' : `do ${fmt(b)} RSD`;
    finderHits = inCat('ves').filter(p => {
      if (b < 150000 && p.price > b) return false;
      const combo = /pranje i sušenje/i.test(p.group);
      if (type === 'combo') return combo;
      if (/sušenje veša/i.test(p.group) && !combo) return false;
      if (type === 'slim' && widthCm(p) > 45) return false;
      return kg(p) >= minKg - 1;
    });
    countEl.textContent = finderHits.length;
    $('#finderBtn').lastChild.textContent = finderHits.length === 1 ? ' model' : ' modela';
  };
  $('#finder').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    $$('.chip', c.parentElement).forEach(x => x.classList.toggle('is-on', x === c));
    finderCalc();
  });
  budget.addEventListener('input', finderCalc);
  $('#finderBtn').addEventListener('click', () => {
    if (!finderHits.length) return toast('Nema modela za ove kriterijume — probajte veći budžet');
    grid.innerHTML = finderHits.slice(0, 8).map(card).join('');
    $$('.tab').forEach(t => t.classList.remove('is-active'));
    grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(`Prikazujemo ${finderHits.length} ${finderHits.length === 1 ? 'model' : 'modela'} za vaš izbor`);
  });
  finderCalc();
})();
