/* Tehno Štek — stranica kategorije / pretrage / brenda
   URL: kategorija.html?k=ves | ?k=bela (nadkategorija) | ?q=samsung | ?brend=Bosch | ?promo=1
   Filteri se čuvaju u URL-u: g (podgrupa), b (brendovi), e (energetska klasa), sp (posebni filter),
   min, max, sort — pa se link može podeliti. */
(() => {
  const { $, $$, fmt, esc, norm, DATA, PRODUCTS, META, inCat, card, catUrl, prodUrl, search } = window.TS;
  const P = new URLSearchParams(location.search);
  const K = P.get('k'), Q = P.get('q'), BREND = P.get('brend'), PROMO = P.get('promo') === '1';
  const PAGE = 24;

  /* ---------- Osnovni skup proizvoda i naslov ---------- */
  let base, title, crumbs = [['Početna', 'index.html']], subTiles = [], cats = [];
  if (K && META[K]) {
    cats = META[K].cats; title = META[K].label;
    base = cats.flatMap(c => inCat(c));
    crumbs.push([title]);
    subTiles = cats.filter(c => DATA.cats[c]).map(c => ({ label: DATA.cats[c].label, count: DATA.cats[c].count, href: catUrl(c), photo: inCat(c)[0] }));
  } else if (K && DATA.cats[K]) {
    cats = [K]; title = DATA.cats[K].label; base = inCat(K);
    const meta = Object.entries(META).find(([, m]) => m.cats.includes(K) && m.cats.length > 1);
    if (meta) crumbs.push([meta[1].label, catUrl(meta[0])]);
    crumbs.push([title]);
  } else if (Q) {
    title = `Rezultati pretrage: „${Q}”`; base = search(Q); crumbs.push(['Pretraga']);
  } else if (BREND) {
    title = BREND; base = PRODUCTS.filter(p => p.brand === BREND); crumbs.push(['Brendovi', 'index.html#brendovi'], [BREND]);
  } else if (PROMO) {
    title = 'Akcije'; base = PRODUCTS.filter(p => p.promo); crumbs.push([title]);
  } else {
    title = 'Svi proizvodi'; base = PRODUCTS.slice(); crumbs.push([title]);
  }
  document.title = `${title} | Tehno Štek`;
  $('#catTitle').textContent = title;
  $('#crumbs').innerHTML = crumbs.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join('<svg><use href="#i-chev"/></svg>');

  /* ---------- Posebni filteri po kategoriji (iz naziva i karakteristika) ---------- */
  const txt = p => `${p.full} ${p.specs.join(' ')}`;
  const SPECIAL = {
    ves: { label: 'Kapacitet', unit: '', get: p => { const m = txt(p).match(/(\d+(?:[.,]\d+)?)\s?kg/i); return m ? Math.round(parseFloat(m[1].replace(',', '.'))) + ' kg' : null; } },
    tv: { label: 'Dijagonala', get: p => { const m = p.full.match(/TV\s+(?:[A-Za-z]+\s+)?(\d{2,3})\b/); return m && +m[1] >= 24 && +m[1] <= 100 ? m[1] + '"' : null; } },
    klime: { label: 'Snaga', get: p => {
      const t = txt(p); let m = t.match(/(\d{4,5})\s?BTU/i); if (m) return fmt(+m[1]) + ' BTU';
      m = t.match(/\b(9|12|18|24)\s?K\b/i) || t.match(/-(09|12|18|24)[A-Z]/); return m ? fmt(+m[1] * 1000) + ' BTU' : null; } },
  };
  const special = cats.length === 1 ? SPECIAL[cats[0]] : null;
  const sortVal = v => parseFloat(String(v).replace(/\./g, '').replace(',', '.')) || 0;

  /* ---------- Stanje filtera ---------- */
  const set = k => new Set((P.get(k) || '').split('|').filter(Boolean));
  const F = { g: set('g'), b: set('b'), e: set('e'), sp: set('sp'), min: +P.get('min') || null, max: +P.get('max') || null,
              sort: P.get('sort') || 'pop', shown: PAGE };

  const FACETS = [
    { key: 'g', label: 'Podkategorija', get: p => p.group, show: () => new Set(base.map(p => p.group)).size > 1,
      name: v => v === 'TELEVIZORI' ? 'Televizori' : v },
    ...(special ? [{ key: 'sp', label: special.label, get: special.get, sort: (a, b) => sortVal(a) - sortVal(b) }] : []),
    { key: 'b', label: 'Brend', get: p => p.brand || 'Ostalo', limit: 8 },
    { key: 'e', label: 'Energetska klasa', get: p => p.energy, sort: (a, b) => a.localeCompare(b) || b.length - a.length, chips: true },
  ];

  const passes = (p, skip) => FACETS.every(f => f.key === skip || !F[f.key].size || F[f.key].has(f.get(p)))
    && (skip === 'price' || ((F.min == null || p.price >= F.min) && (F.max == null || p.price <= F.max)));

  /* ---------- Podkategorije sa slikom ---------- */
  if (!subTiles.length && cats.length === 1) {
    const groups = DATA.cats[cats[0]].groups || [];
    if (groups.length > 1) subTiles = groups.map(g => {
      const list = base.filter(p => p.group === g);
      return { label: g === 'TELEVIZORI' ? 'Televizori' : g, count: list.length, group: g, photo: list[0] };
    });
  }
  const renderSubs = () => {
    $('#subcats').hidden = !subTiles.length;
    $('#subcats').innerHTML = subTiles.map(t => `
      <a class="subcat ${t.group && F.g.has(t.group) ? 'is-on' : ''}" href="${t.href || '#'}" ${t.group ? `data-group="${esc(t.group)}"` : ''}>
        <span class="subcat__img">${t.photo ? `<img src="${esc(t.photo.img)}" alt="" loading="lazy">` : ''}</span>
        <span><b>${esc(t.label)}</b><small>${t.count} proizvoda</small></span>
      </a>`).join('');
  };
  $('#subcats').addEventListener('click', e => {
    const a = e.target.closest('[data-group]'); if (!a) return;
    e.preventDefault();
    const g = a.dataset.group;
    F.g.has(g) && F.g.size === 1 ? F.g.clear() : (F.g.clear(), F.g.add(g));
    update();
  });

  /* ---------- Filteri (fasete sa brojevima) ---------- */
  const prices = base.map(p => p.price);
  const PMIN = Math.min(...prices), PMAX = Math.max(...prices);
  const openFacets = new Set();
  function renderFilters() {
    const html = FACETS.filter(f => !f.show || f.show()).map(f => {
      const counts = new Map();
      base.forEach(p => { if (passes(p, f.key)) { const v = f.get(p); if (v) counts.set(v, (counts.get(v) || 0) + 1); } });
      F[f.key].forEach(v => { if (!counts.has(v)) counts.set(v, 0); });
      let vals = [...counts.keys()];
      vals.sort(f.sort || ((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b)));
      if (!vals.length) return '';
      const all = openFacets.has(f.key), limit = f.limit && !all ? f.limit : Infinity;
      const items = vals.slice(0, limit).map(v => {
        const on = F[f.key].has(v), n = counts.get(v);
        const label = f.name ? f.name(v) : v;
        return f.chips
          ? `<button type="button" class="fchip ${on ? 'is-on' : ''}" data-f="${f.key}" data-v="${esc(v)}" ${!n && !on ? 'disabled' : ''}>${f.key === 'e' ? `<span class="energy energy--${esc(v[0])}">${esc(v)}</span>` : esc(label)}<small>${n}</small></button>`
          : `<label class="fcheck ${!n && !on ? 'is-off' : ''}"><input type="checkbox" data-f="${f.key}" data-v="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(label)}</span><small>${n}</small></label>`;
      }).join('');
      const more = vals.length > limit ? `<button type="button" class="fmore" data-more="${f.key}">Prikaži sve (${vals.length})</button>`
        : (f.limit && all && vals.length > f.limit ? `<button type="button" class="fmore" data-more="${f.key}">Prikaži manje</button>` : '');
      return `<div class="fgroup"><h4>${esc(f.label)}</h4><div class="${f.chips ? 'fchips' : 'flist'}">${items}</div>${more}</div>`;
    }).join('');
    $('#filterBody').innerHTML = `
      <div class="fgroup">
        <h4>Cena (RSD)</h4>
        <div class="fprice">
          <input type="number" inputmode="numeric" id="pMin" placeholder="${fmt(PMIN)}" value="${F.min ?? ''}" aria-label="Najniža cena">
          <span>–</span>
          <input type="number" inputmode="numeric" id="pMax" placeholder="${fmt(PMAX)}" value="${F.max ?? ''}" aria-label="Najviša cena">
        </div>
      </div>` + html;
  }
  $('#filterBody').addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.f) { const s = F[t.dataset.f]; t.checked ? s.add(t.dataset.v) : s.delete(t.dataset.v); update(); }
    if (t.id === 'pMin' || t.id === 'pMax') { F.min = +$('#pMin').value || null; F.max = +$('#pMax').value || null; update(); }
  });
  $('#filterBody').addEventListener('click', e => {
    const c = e.target.closest('.fchip');
    if (c) { const s = F[c.dataset.f]; s.has(c.dataset.v) ? s.delete(c.dataset.v) : s.add(c.dataset.v); update(); }
    const m = e.target.closest('[data-more]');
    if (m) { openFacets.has(m.dataset.more) ? openFacets.delete(m.dataset.more) : openFacets.add(m.dataset.more); renderFilters(); }
  });

  /* ---------- Aktivni filteri (čipovi iznad liste) ---------- */
  function renderActive() {
    const chips = [];
    FACETS.forEach(f => F[f.key].forEach(v => chips.push([f.key, v, f.key === 'e' ? `Klasa ${v}` : (f.name ? f.name(v) : v)])));
    if (F.min != null || F.max != null) chips.push(['price', '', `${F.min != null ? fmt(F.min) : fmt(PMIN)} – ${F.max != null ? fmt(F.max) : fmt(PMAX)} RSD`]);
    $('#activeChips').innerHTML = chips.map(([k, v, l]) => `<button class="achip" data-rm-f="${k}" data-v="${esc(v)}">${esc(l)}<svg><use href="#i-close"/></svg></button>`).join('')
      + (chips.length ? '<button class="achip achip--clear" data-reset>Poništi sve</button>' : '');
    $('#filtersCount').textContent = chips.length ? `(${chips.length})` : '';
  }
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-rm-f]');
    if (c) { c.dataset.rmF === 'price' ? (F.min = F.max = null) : F[c.dataset.rmF].delete(c.dataset.v); update(); }
    if (e.target.closest('[data-reset]')) { FACETS.forEach(f => F[f.key].clear()); F.min = F.max = null; update(); }
  });

  /* ---------- Sortiranje, lista, „Prikaži još” ---------- */
  const SORTS = {
    pop: null,
    asc: (a, b) => a.price - b.price,
    desc: (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name, 'sr'),
  };
  $('#sort').value = F.sort in SORTS ? F.sort : 'pop';
  $('#sort').addEventListener('change', e => { F.sort = e.target.value; update(); });

  function renderList() {
    let list = base.filter(p => passes(p));
    if (SORTS[F.sort]) list = list.slice().sort(SORTS[F.sort]);
    const n = list.length;
    $('#catCount').textContent = `${fmt(base.length)} ${base.length === 1 ? 'proizvod' : 'proizvoda'}`;
    $('#resultCount').innerHTML = `<b>${fmt(n)}</b> ${n === 1 ? 'proizvod' : 'proizvoda'}`;
    $('#catGrid').innerHTML = list.slice(0, F.shown).map(card).join('');
    $('#catEmpty').hidden = n > 0;
    $('#loadMoreWrap').hidden = n <= F.shown;
    $('#loadInfo').textContent = `Prikazano ${Math.min(F.shown, n)} od ${n}`;
    $('#applyFilters').textContent = `Prikaži ${n} ${n === 1 ? 'proizvod' : 'proizvoda'}`;
  }
  $('#loadMore').addEventListener('click', () => { F.shown += PAGE; renderList(); });

  function syncUrl() {
    const u = new URLSearchParams();
    if (K) u.set('k', K); if (Q) u.set('q', Q); if (BREND) u.set('brend', BREND); if (PROMO) u.set('promo', '1');
    FACETS.forEach(f => { if (F[f.key].size) u.set(f.key, [...F[f.key]].join('|')); });
    if (F.min != null) u.set('min', F.min); if (F.max != null) u.set('max', F.max);
    if (F.sort !== 'pop') u.set('sort', F.sort);
    history.replaceState(null, '', '?' + u);
  }

  function update() { F.shown = PAGE; renderSubs(); renderFilters(); renderActive(); renderList(); syncUrl(); }
  update();

  /* ---------- Filteri na mobilnom (fioka) ---------- */
  const panel = $('#filters'), overlay = $('#overlay');
  const openF = () => { panel.classList.add('is-open'); overlay.classList.add('is-open'); document.body.style.overflow = 'hidden'; };
  const closeF = () => { panel.classList.remove('is-open'); overlay.classList.remove('is-open'); document.body.style.overflow = ''; };
  $('#filtersOpen').addEventListener('click', openF);
  $$('[data-close-filters]').forEach(b => b.addEventListener('click', closeF));
  overlay.addEventListener('click', closeF);
})();
