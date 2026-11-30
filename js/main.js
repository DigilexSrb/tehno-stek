/* Tehno Štek — interakcije. Proizvodi dolaze iz data/products.js (Uspon XML, tools/uspon_import.py) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rsd = n => fmt(n) + ' RSD';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const DATA = window.TS_DATA || { cats: {}, products: [] };
  const PRODUCTS = DATA.products;
  const byId = id => PRODUCTS.find(p => p.id === String(id));
  const GROUP_ORDER = ['Mašine za pranje veša', 'Pranje i sušenje veša', 'Mašine za sušenje veša'];
  const inCat = cat => PRODUCTS.filter(p => p.cat === cat)
    .sort((a, b) => (GROUP_ORDER.indexOf(a.group) + 1 || 9) - (GROUP_ORDER.indexOf(b.group) + 1 || 9));
  const months = price => price >= 40000 ? 24 : 12;
  const rateText = p => `ili <b>${months(p.price)} × ${fmt(Math.ceil(p.price / months(p.price)))} RSD</b>`;

  /* ---------- Stanje (localStorage), čisti stavke kojih više nema u katalogu ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('ts2_' + k)) ?? d; } catch { return d; } };
  const state = {
    cart: Object.fromEntries(Object.entries(load('cart', {})).filter(([id]) => byId(id))),
    wish: new Set(load('wish', []).filter(byId)),
    cmp: new Set(load('cmp', []).filter(byId)),
  };
  const save = () => {
    localStorage.setItem('ts2_cart', JSON.stringify(state.cart));
    localStorage.setItem('ts2_wish', JSON.stringify([...state.wish]));
    localStorage.setItem('ts2_cmp', JSON.stringify([...state.cmp]));
  };

  /* ---------- Kartica proizvoda ---------- */
  const energy = e => e ? `<span class="energy energy--${e[0]}" title="Energetska klasa ${esc(e)}">${esc(e)}</span>` : '';
  function card(p) {
    return `
    <article class="card" data-id="${esc(p.id)}">
      <div class="card__media">
        <img src="${esc(p.img)}" alt="${esc(p.full)}" loading="lazy">
        <div class="card__badges">${p.promo ? '<span class="disc">Akcija</span>' : ''}</div>
        <div class="card__tools">
          <button class="tool tool--wish ${state.wish.has(p.id) ? 'is-on' : ''}" data-wish="${esc(p.id)}" aria-label="Lista želja"><svg><use href="#i-heart"/></svg></button>
          <button class="tool tool--cmp ${state.cmp.has(p.id) ? 'is-on' : ''}" data-cmp="${esc(p.id)}" aria-label="Uporedi"><svg><use href="#i-compare"/></svg></button>
        </div>
      </div>
      <div class="card__body">
        <div class="card__top"><span class="brandname">${esc(p.brand)}</span>${energy(p.energy)}</div>
        <h3 class="card__name" title="${esc(p.full)}"><a href="#">${esc(p.name)}</a></h3>
        <div class="card__specs">${p.specs.map(esc).join(' · ') || '&nbsp;'}</div>
        <div class="price">
          <b>${fmt(p.price)} <i>RSD</i></b>
          <span class="rate">${rateText(p)}</span>
        </div>
        <span class="avail ${p.stock === 'low' ? 'avail--low' : ''}">${p.stock === 'low' ? '<span>Mali broj komada</span>' : '<span>Na stanju<span class="hide-sm"> · isporuka 1–3 dana</span></span>'}</span>
        <div class="card__foot">
          <button class="btn btn--dark" data-add="${esc(p.id)}"><svg><use href="#i-cart"/></svg><span>U korpu</span></button>
        </div>
      </div>
    </article>`;
  }
  const art = name => `<svg class="art"><use href="#art-${name}"/></svg>`;

  /* ---------- Kategorije (heksagoni) ---------- */
  const HOME_CATS = ['ves', 'frizideri', 'sporeti', 'sudomasine', 'klime', 'tv', 'mali', 'usisivaci'];
  $('#cats').innerHTML = HOME_CATS.filter(k => DATA.cats[k]).map(k => {
    const c = DATA.cats[k];
    return `<a href="#" class="cat">
      <span class="cat__hex"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><use href="#i-hex"/></svg>${art(c.icon)}</span>
      <b>${esc(c.label)}</b><small>${c.count} na stanju</small>
    </a>`;
  }).join('');

  /* ---------- Hero cene iz kataloga ---------- */
  $$('[data-min]').forEach(el => { const c = DATA.cats[el.dataset.min]; if (c?.min) el.textContent = fmt(c.min); });
  $$('[data-rate]').forEach(el => { const c = DATA.cats[el.dataset.rate]; if (c?.min) el.textContent = fmt(Math.ceil(c.min / months(c.min))); });

  /* ---------- Tabovi + red televizora ---------- */
  const grid = $('#gridFeatured');
  const renderTab = cat => { grid.innerHTML = inCat(cat).slice(0, 8).map(card).join(''); };
  renderTab('ves');
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b || b.classList.contains('is-active')) return;
    $$('.tab').forEach(t => t.classList.toggle('is-active', t === b));
    grid.classList.add('is-switching');
    setTimeout(() => { renderTab(b.dataset.tab); grid.classList.remove('is-switching'); }, 220);
  });
  $('#rowTv').innerHTML = inCat('tv').slice(0, 12).map(card).join('');

  /* ---------- Dodatni redovi po kategoriji ---------- */
  $$('[data-row]').forEach(row => {
    const items = inCat(row.dataset.row).slice(0, 12);
    if (!items.length) { row.closest('section').hidden = true; return; }
    row.innerHTML = items.map(card).join('');
  });

  /* ---------- Prave fotografije umesto ikonica: data-photo="šifra|rezervna kategorija" ---------- */
  $$('[data-photo]').forEach(el => {
    const [id, cat] = el.dataset.photo.split('|');
    const p = byId(id) || inCat(cat)[0];
    if (p) el.innerHTML = `<img src="${esc(p.img)}" alt="${esc(p.full)}" title="${esc(p.name)}">`;
  });

  /* ---------- Brendovi (najzastupljeniji u katalogu) ---------- */
  const brandCount = {};
  PRODUCTS.forEach(p => { if (p.brand) brandCount[p.brand] = (brandCount[p.brand] || 0) + 1; });
  $('#brands').innerHTML = Object.entries(brandCount).sort((a, b) => b[1] - a[1]).slice(0, 12)
    .map(([b]) => `<a href="#">${esc(b)}</a>`).join('');

  /* ---------- Dnevni štek: menja se svakog dana (bez izmišljenih popusta) ---------- */
  const dealPool = PRODUCTS.filter(p => ['ves', 'frizideri', 'sudomasine', 'tv', 'klime'].includes(p.cat) && p.stock === 'ok' && p.specs.length);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  const DEAL = dealPool[day % dealPool.length];
  if (DEAL) {
    $('#dealImg').src = DEAL.img; $('#dealImg').alt = DEAL.full;
    $('#dealBrand').textContent = DEAL.brand;
    $('#dealName').textContent = DEAL.name;
    $('#dealSpecs').innerHTML = DEAL.specs.map(s => `<li>${esc(s)}</li>`).join('') +
      (DEAL.energy ? `<li>Energetska klasa ${energy(DEAL.energy)}</li>` : '');
    $('#dealPrice').textContent = fmt(DEAL.price);
    $('#dealRate').innerHTML = rateText(DEAL);
    $('#dealStock').innerHTML = '<span class="avail">Na stanju · isporuka 1–3 dana</span>';
    $('#dealAdd').dataset.add = DEAL.id;
  } else $('#stek').hidden = true;

  /* ---------- Korpa ---------- */
  const FREE = 10000;
  function updateCounters() {
    const items = Object.entries(state.cart);
    const count = items.reduce((s, [, q]) => s + q, 0);
    const total = items.reduce((s, [id, q]) => s + byId(id).price * q, 0);
    $('#cartCount').textContent = count;
    $('#cartTotal').textContent = rsd(total);
    $('#cartHeadCount').textContent = `(${count})`;
    $('#cartSum').textContent = rsd(total);
    $('#wishCount').textContent = state.wish.size;
    $('#cmpCount').textContent = state.cmp.size;

    const left = FREE - total;
    $('#freeship').innerHTML = total === 0 ? '' : (left > 0
      ? `Još <b>${rsd(left)}</b> do besplatne dostave<div class="freeship__bar"><span style="width:${(total / FREE) * 100}%"></span></div>`
      : `<b>Ostvarili ste besplatnu dostavu</b><div class="freeship__bar"><span style="width:100%"></span></div>`);

    $('#cartList').innerHTML = items.length ? items.map(([id, q]) => {
      const p = byId(id);
      return `<div class="cart-item">
        <div class="cart-item__img"><img src="${esc(p.img)}" alt=""></div>
        <div>
          <div class="cart-item__name">${esc(p.name)}</div>
          <div class="cart-item__price">${rsd(p.price * q)}</div>
          <div class="qty"><button data-qty="${esc(id)}" data-d="-1" aria-label="Manje">−</button><span>${q}</span><button data-qty="${esc(id)}" data-d="1" aria-label="Više">+</button></div>
        </div>
        <button class="cart-item__rm" data-rm="${esc(id)}" aria-label="Ukloni"><svg><use href="#i-close"/></svg></button>
      </div>`;
    }).join('') : `<div class="cart-empty"><svg><use href="#i-cart"/></svg><p>Korpa je prazna.<br>Pogledajte današnji štek!</p></div>`;
  }
  const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };

  function addToCart(id, btn) {
    const p = byId(id); if (!p) return;
    state.cart[p.id] = (state.cart[p.id] || 0) + 1;
    save(); updateCounters(); bump($('#cartCount'));
    toast(`Dodato u korpu: ${p.name}`);
    if (btn && btn.closest('.card')) {
      const html = btn.innerHTML;
      btn.classList.add('is-added'); btn.innerHTML = '<span style="display:inline">✓ Dodato</span>';
      setTimeout(() => { btn.classList.remove('is-added'); btn.innerHTML = html; }, 1400);
    }
  }

  const toggleIn = (set, id, sel, onMsg, offMsg, counter) => {
    set.has(id) ? set.delete(id) : set.add(id);
    $$(`[${sel}="${CSS.escape(id)}"]`).forEach(b => b.classList.toggle('is-on', set.has(id)));
    toast(set.has(id) ? onMsg : offMsg);
    save(); updateCounters(); bump($(counter));
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-wish],[data-cmp],[data-qty],[data-rm],[data-scroll]');
    if (!t) return;
    if (t.dataset.add) addToCart(t.dataset.add, t);
    if (t.dataset.wish) toggleIn(state.wish, t.dataset.wish, 'data-wish', 'Sačuvano u listi želja', 'Uklonjeno iz liste želja', '#wishCount');
    if (t.dataset.cmp) {
      const id = t.dataset.cmp;
      if (!state.cmp.has(id) && state.cmp.size >= 4) return toast('Možete uporediti najviše 4 proizvoda');
      toggleIn(state.cmp, id, 'data-cmp', `Dodato za poređenje (${state.cmp.size + 1}/4)`, 'Uklonjeno iz poređenja', '#cmpCount');
    }
    if (t.dataset.qty) {
      const id = t.dataset.qty, q = (state.cart[id] || 0) + +t.dataset.d;
      q > 0 ? state.cart[id] = q : delete state.cart[id];
      save(); updateCounters();
    }
    if (t.dataset.rm) { delete state.cart[t.dataset.rm]; save(); updateCounters(); }
    if (t.dataset.scroll) {
      const row = $('#' + t.dataset.target);
      row.scrollBy({ left: row.clientWidth * 0.75 * +t.dataset.scroll, behavior: 'smooth' });
    }
  });

  /* ---------- Drawer / overlay ---------- */
  const overlay = $('#overlay');
  const openDrawer = d => { $$('.drawer.is-open').forEach(x => x.classList.remove('is-open')); d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false'); overlay.classList.add('is-open'); document.body.style.overflow = 'hidden'; };
  const closeDrawers = () => { $$('.drawer').forEach(d => { d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); }); overlay.classList.remove('is-open'); document.body.style.overflow = ''; };
  $('#cartBtn').addEventListener('click', () => openDrawer($('#cartDrawer')));
  $('#burger').addEventListener('click', () => openDrawer($('#mobileMenu')));
  overlay.addEventListener('click', closeDrawers);
  $$('[data-close]').forEach(b => b.addEventListener('click', closeDrawers));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawers(); $('#searchDrop').classList.remove('is-open'); } });

  /* ---------- Mega meni (klik za touch) ---------- */
  const navAll = $('.nav__all');
  $('#megaBtn').addEventListener('click', () => navAll.classList.toggle('is-open'));
  document.addEventListener('click', e => { if (!navAll.contains(e.target)) navAll.classList.remove('is-open'); });

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 2400);
  }

  /* ---------- Pretraga sa predlozima (ceo katalog) ---------- */
  const input = $('#searchInput'), drop = $('#searchDrop');
  const norm = s => s.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const index = PRODUCTS.map(p => [p, norm(`${p.brand} ${p.full} ${DATA.cats[p.cat]?.label || ''} ${p.specs.join(' ')}`)]);
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (q.length < 2) return drop.classList.remove('is-open');
    const words = norm(q).split(/\s+/).filter(Boolean);
    const all = index.filter(([, h]) => words.every(w => h.includes(w))).map(([p]) => p);
    const hl = s => q.split(/\s+/).filter(Boolean).reduce((acc, w) => acc.replace(new RegExp(`(${reEsc(esc(w))})`, 'ig'), '<mark>$1</mark>'), esc(s));
    drop.innerHTML = all.length
      ? all.slice(0, 6).map(p => `<a href="#" class="sugg"><span class="sugg__img"><img src="${esc(p.img)}" alt=""></span><span class="sugg__name">${hl(p.name)}</span><span class="sugg__price">${rsd(p.price)}</span></a>`).join('')
        + `<a href="#" class="sugg__all">Prikaži sve rezultate (${all.length}) za „${esc(q)}”</a>`
      : `<div class="sugg__empty">Nema rezultata za „${esc(q)}”. Probajte „frižider”, „Samsung” ili „klima”.</div>`;
    drop.classList.add('is-open');
  });
  document.addEventListener('click', e => { if (!$('#search').contains(e.target)) drop.classList.remove('is-open'); });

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
      if (/sušenje veša/i.test(p.group) && !combo) return false;   // čiste sušilice ne ulaze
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

  /* ---------- Newsletter ---------- */
  $('#newsForm').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('Hvala! Prijavljeni ste na štek ponude.'); });

  updateCounters();
})();
