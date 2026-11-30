/* Tehno Štek — interakcije za HTML pregled (demo podaci) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rsd = n => n.toLocaleString('sr-RS').replace(/,/g, '.') + ' RSD';
  const fmt = n => n.toLocaleString('sr-RS').replace(/,/g, '.');

  /* ---------- Demo podaci ---------- */
  const CATS = [
    { art: 'washer', name: 'Veš mašine', n: 214 },
    { art: 'fridge', name: 'Frižideri i zamrzivači', n: 186 },
    { art: 'stove', name: 'Šporeti i rerne', n: 142 },
    { art: 'dish', name: 'Sudomašine', n: 78 },
    { art: 'ac', name: 'Klima uređaji', n: 96 },
    { art: 'tv', name: 'Televizori', n: 163 },
    { art: 'blender', name: 'Mali kućni aparati', n: 540 },
    { art: 'vacuum', name: 'Usisivači', n: 121 },
  ];

  const PRODUCTS = [
    { id: 1, art: 'washer', brand: 'Bosch', name: 'Veš mašina Serie 4, 9 kg, 1400 obr/min', specs: '9 kg · 1400 obr/min · parni program', price: 52999, old: 69999, energy: 'A', rating: 4.8, reviews: 126, tabs: ['top', 'sale'], stock: 'ok' },
    { id: 2, art: 'fridge', brand: 'Gorenje', name: 'Kombinovani frižider NoFrost Plus, 361 L', specs: '185 cm · NoFrost · inox', price: 54999, old: 74999, energy: 'C', rating: 4.6, reviews: 88, tabs: ['top', 'sale'], stock: 'ok' },
    { id: 3, art: 'tv', brand: 'Samsung', name: 'QLED televizor 55" 4K Smart', specs: '55" · 4K UHD · 120 Hz', price: 79999, old: 94999, energy: 'E', rating: 4.7, reviews: 203, tabs: ['top'], stock: 'ok', gift: 'Nosač gratis' },
    { id: 4, art: 'dish', brand: 'Beko', name: 'Samostojeća sudomašina 60 cm, 14 kompleta', specs: '14 kompleta · 8 programa · 46 dB', price: 44999, old: null, energy: 'C', rating: 4.5, reviews: 54, tabs: ['top', 'new'], stock: 'ok' },
    { id: 5, art: 'ac', brand: 'Midea', name: 'Inverter klima 12000 BTU sa WiFi kontrolom', specs: '12000 BTU · A++ hlađenje · WiFi', price: 46999, old: 54999, energy: 'A', rating: 4.4, reviews: 71, tabs: ['top'], stock: 'low', gift: 'Montaža uključena' },
    { id: 6, art: 'stove', brand: 'Gorenje', name: 'Električni šporet sa staklokeramičkom pločom', specs: '4 zone · 71 L rerna · ventilator', price: 39999, old: 47999, energy: 'A', rating: 4.6, reviews: 98, tabs: ['top', 'sale'], stock: 'ok' },
    { id: 7, art: 'vacuum', brand: 'Philips', name: 'Robot usisivač sa funkcijom brisanja', specs: 'LiDAR navigacija · 150 min rada', price: 27999, old: 39999, energy: null, rating: 4.3, reviews: 45, tabs: ['new', 'sale'], stock: 'ok' },
    { id: 8, art: 'coffee', brand: 'Philips', name: 'Automatski espresso aparat sa mlinom', specs: '15 bar · keramički mlin · mleko', price: 54999, old: 79999, energy: null, rating: 4.9, reviews: 167, tabs: ['top', 'sale'], stock: 'low' },
    { id: 9, art: 'dryer', brand: 'Bosch', name: 'Mašina za sušenje veša sa toplotnom pumpom, 8 kg', specs: '8 kg · toplotna pumpa · senzor', price: 69999, old: null, energy: 'A', rating: 4.7, reviews: 39, tabs: ['new'], stock: 'ok', isNew: true },
    { id: 10, art: 'micro', brand: 'Tesla', name: 'Mikrotalasna rerna 23 L sa grilom', specs: '23 L · 800 W · grill', price: 9999, old: 12999, energy: null, rating: 4.2, reviews: 61, tabs: ['new', 'sale'], stock: 'ok' },
    { id: 11, art: 'hood', brand: 'Electrolux', name: 'Zidni aspirator 60 cm, LED osvetljenje', specs: '60 cm · 600 m³/h · touch', price: 24999, old: null, energy: 'B', rating: 4.5, reviews: 22, tabs: ['new'], stock: 'ok', isNew: true },
    { id: 12, art: 'heater', brand: 'Vox', name: 'Uljani radijator 11 rebara, 2500 W', specs: '2500 W · 3 nivoa · termostat', price: 8499, old: 11999, energy: null, rating: 4.4, reviews: 140, tabs: ['new', 'sale'], stock: 'low' },
    { id: 13, art: 'washer', brand: 'Candy', name: 'Uska veš mašina 7 kg, dubina 45 cm', specs: '7 kg · 1200 obr/min · 45 cm', price: 32999, old: 41999, energy: 'B', rating: 4.1, reviews: 77, tabs: ['top', 'sale'], stock: 'ok' },
    { id: 14, art: 'blender', brand: 'Tesla', name: 'Stoni blender 1,5 L, 1000 W', specs: '1000 W · staklena posuda · 6 brzina', price: 5999, old: 7999, energy: null, rating: 4.3, reviews: 58, tabs: ['new'], stock: 'ok', isNew: true },
    { id: 15, art: 'fridge', brand: 'Bosch', name: 'Ugradni kombinovani frižider, 177 cm', specs: '267 L · LowFrost · klizni šarnir', price: 84999, old: null, energy: 'E', rating: 4.6, reviews: 12, tabs: ['new'], stock: 'ok', isNew: true },
  ];

  const TV_ROW = [
    { id: 21, art: 'tv', brand: 'LG', name: 'OLED televizor 65" 4K, 120 Hz', specs: '65" · OLED · webOS', price: 169999, old: 199999, energy: 'F', rating: 4.9, reviews: 64, stock: 'ok', gift: 'Nosač gratis' },
    { id: 22, art: 'tv', brand: 'Vox', name: 'Smart televizor 43" Full HD', specs: '43" · Full HD · Android TV', price: 26999, old: 32999, energy: 'E', rating: 4.2, reviews: 190, stock: 'ok' },
    { id: 23, art: 'sound', brand: 'Samsung', name: 'Soundbar 3.1 sa bežičnim subwooferom', specs: '340 W · Dolby Audio · Bluetooth', price: 29999, old: 37999, energy: null, rating: 4.6, reviews: 51, stock: 'ok' },
    { id: 24, art: 'tv', brand: 'Tesla', name: 'QLED televizor 50" 4K Google TV', specs: '50" · QLED · Google TV', price: 42999, old: null, energy: 'F', rating: 4.4, reviews: 83, stock: 'low', isNew: true },
    { id: 25, art: 'laptop', brand: 'Samsung', name: 'Monitor 32" za rad i zabavu, Smart', specs: '32" · 4K · USB-C', price: 49999, old: 59999, energy: 'G', rating: 4.5, reviews: 19, stock: 'ok' },
    { id: 26, art: 'tv', brand: 'Philips', name: 'Ambilight televizor 55" 4K', specs: '55" · Ambilight · 4K', price: 74999, old: 89999, energy: 'F', rating: 4.7, reviews: 72, stock: 'ok', gift: 'Nosač gratis' },
  ];

  const DEAL = { id: 99, art: 'fridge', brand: 'Gorenje', name: 'Kombinovani frižider NoFrost, 361 L, inox', price: 54999 };
  const ALL = [...PRODUCTS, ...TV_ROW, DEAL];
  const byId = id => ALL.find(p => p.id === +id);

  /* ---------- Render ---------- */
  const art = (name, cls = 'art') => `<svg class="${cls}"><use href="#art-${name}"/></svg>`;
  const stars = r => {
    let s = '';
    for (let i = 1; i <= 5; i++) s += `<svg class="${i <= Math.round(r) ? '' : 'off'}"><use href="#i-star"/></svg>`;
    return s;
  };

  function card(p) {
    const disc = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
    const months = p.price >= 40000 ? 24 : 12;
    return `
    <article class="card" data-id="${p.id}">
      <div class="card__media">
        ${art(p.art)}
        <div class="card__badges">
          ${disc ? `<span class="disc">-${disc}%</span>` : ''}
          ${p.isNew ? '<span class="tag">Novo</span>' : ''}
          ${p.gift ? `<span class="tag tag--gift">${p.gift}</span>` : ''}
        </div>
        <div class="card__tools">
          <button class="tool tool--wish ${state.wish.has(p.id) ? 'is-on' : ''}" data-wish="${p.id}" aria-label="Lista želja"><svg><use href="#i-heart"/></svg></button>
          <button class="tool tool--cmp ${state.cmp.has(p.id) ? 'is-on' : ''}" data-cmp="${p.id}" aria-label="Uporedi"><svg><use href="#i-compare"/></svg></button>
        </div>
      </div>
      <div class="card__body">
        <div class="card__top">
          <span class="brandname">${p.brand}</span>
          ${p.energy ? `<span class="energy energy--${p.energy}" title="Energetska klasa ${p.energy}">${p.energy}</span>` : ''}
        </div>
        <h3 class="card__name"><a href="#">${p.name}</a></h3>
        <div class="card__specs">${p.specs}</div>
        <div class="rating"><span class="stars">${stars(p.rating)}</span> ${p.rating.toFixed(1)} (${p.reviews})</div>
        <div class="price ${p.old ? 'price--sale' : ''}">
          <s>${p.old ? rsd(p.old) : ''}</s>
          <b>${fmt(p.price)} <i>RSD</i></b>
          <span class="rate">ili <b>${months} × ${fmt(Math.ceil(p.price / months))} RSD</b></span>
        </div>
        <span class="avail ${p.stock === 'low' ? 'avail--low' : ''}">${p.stock === 'low' ? 'Poslednji komadi' : 'Na stanju<span class="hide-sm"> · isporuka 1–3 dana</span>'}</span>
        <div class="card__foot">
          <button class="btn btn--dark" data-add="${p.id}"><svg><use href="#i-cart"/></svg><span>U korpu</span></button>
        </div>
      </div>
    </article>`;
  }

  $('#cats').innerHTML = CATS.map(c => `
    <a href="#" class="cat">
      <span class="cat__hex"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><use href="#i-hex"/></svg>${art(c.art)}</span>
      <b>${c.name}</b><small>${c.n} proizvoda</small>
    </a>`).join('');

  /* ---------- Stanje (localStorage) ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('ts_' + k)) ?? d; } catch { return d; } };
  const state = {
    cart: load('cart', {}),               // { id: qty }
    wish: new Set(load('wish', [])),
    cmp: new Set(load('cmp', [])),
  };
  const save = () => {
    localStorage.setItem('ts_cart', JSON.stringify(state.cart));
    localStorage.setItem('ts_wish', JSON.stringify([...state.wish]));
    localStorage.setItem('ts_cmp', JSON.stringify([...state.cmp]));
  };

  const grid = $('#gridFeatured');
  const renderTab = tab => { grid.innerHTML = PRODUCTS.filter(p => p.tabs.includes(tab)).slice(0, 8).map(card).join(''); };
  renderTab('top');
  $('#rowTv').innerHTML = TV_ROW.map(card).join('');

  /* ---------- Tabovi ---------- */
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b || b.classList.contains('is-active')) return;
    $$('.tab').forEach(t => t.classList.toggle('is-active', t === b));
    grid.classList.add('is-switching');
    setTimeout(() => { renderTab(b.dataset.tab); grid.classList.remove('is-switching'); }, 220);
  });

  /* ---------- Korpa ---------- */
  const FREE = 10000;
  function updateCounters() {
    const items = Object.entries(state.cart);
    const count = items.reduce((s, [, q]) => s + q, 0);
    const total = items.reduce((s, [id, q]) => s + (byId(id)?.price || 0) * q, 0);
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
        <div class="cart-item__img">${art(p.art)}</div>
        <div>
          <div class="cart-item__name">${p.brand} ${p.name}</div>
          <div class="cart-item__price">${rsd(p.price * q)}</div>
          <div class="qty"><button data-qty="${id}" data-d="-1" aria-label="Manje">−</button><span>${q}</span><button data-qty="${id}" data-d="1" aria-label="Više">+</button></div>
        </div>
        <button class="cart-item__rm" data-rm="${id}" aria-label="Ukloni"><svg><use href="#i-close"/></svg></button>
      </div>`;
    }).join('') : `<div class="cart-empty"><svg><use href="#i-cart"/></svg><p>Korpa je prazna.<br>Pogledajte današnji štek!</p></div>`;
  }
  const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };

  function addToCart(id, btn) {
    const p = byId(id); if (!p) return;
    state.cart[p.id] = (state.cart[p.id] || 0) + 1;
    save(); updateCounters(); bump($('#cartCount'));
    toast(`Dodato u korpu: ${p.brand} ${p.name}`);
    if (btn) {
      const html = btn.innerHTML;
      btn.classList.add('is-added'); btn.innerHTML = '<span style="display:inline">✓ Dodato</span>';
      setTimeout(() => { btn.classList.remove('is-added'); btn.innerHTML = html; }, 1400);
    }
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-wish],[data-cmp],[data-qty],[data-rm],[data-scroll]');
    if (!t) return;
    if (t.dataset.add) addToCart(t.dataset.add === 'deal' ? DEAL.id : t.dataset.add, t);
    if (t.dataset.wish) {
      const id = +t.dataset.wish;
      state.wish.has(id) ? state.wish.delete(id) : state.wish.add(id);
      $$(`[data-wish="${id}"]`).forEach(b => b.classList.toggle('is-on', state.wish.has(id)));
      toast(state.wish.has(id) ? 'Sačuvano u listi želja' : 'Uklonjeno iz liste želja');
      save(); updateCounters(); bump($('#wishCount'));
    }
    if (t.dataset.cmp) {
      const id = +t.dataset.cmp;
      if (!state.cmp.has(id) && state.cmp.size >= 4) return toast('Možete uporediti najviše 4 proizvoda');
      state.cmp.has(id) ? state.cmp.delete(id) : state.cmp.add(id);
      $$(`[data-cmp="${id}"]`).forEach(b => b.classList.toggle('is-on', state.cmp.has(id)));
      toast(state.cmp.has(id) ? `Dodato za poređenje (${state.cmp.size}/4)` : 'Uklonjeno iz poređenja');
      save(); updateCounters(); bump($('#cmpCount'));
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

  /* ---------- Pretraga sa predlozima ---------- */
  const input = $('#searchInput'), drop = $('#searchDrop');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj');
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (q.length < 2) return drop.classList.remove('is-open');
    const words = norm(q).split(/\s+/).filter(Boolean);
    const res = [...PRODUCTS, ...TV_ROW].filter(p => { const h = norm(`${p.brand} ${p.name} ${p.specs}`); return words.every(w => h.includes(w)); }).slice(0, 5);
    const hl = s => q.split(/\s+/).filter(Boolean).reduce((acc, w) => acc.replace(new RegExp(`(${esc(w)})`, 'ig'), '<mark>$1</mark>'), s);
    drop.innerHTML = res.length
      ? res.map(p => `<a href="#" class="sugg"><span class="sugg__img">${art(p.art)}</span><span class="sugg__name">${hl(p.brand + ' ' + p.name)}</span><span class="sugg__price">${rsd(p.price)}</span></a>`).join('') + `<a href="#" class="sugg__all">Prikaži sve rezultate za „${q.replace(/</g, '&lt;')}”</a>`
      : `<div class="sugg__empty">Nema rezultata za „${q.replace(/</g, '&lt;')}”. Probajte „frižider”, „TV” ili „Bosch”.</div>`;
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
    let d = Math.max(0, Math.floor((end - now) / 1000));
    $('[data-t="h"]').textContent = pad(Math.floor(d / 3600));
    $('[data-t="m"]').textContent = pad(Math.floor(d % 3600 / 60));
    $('[data-t="s"]').textContent = pad(d % 60);
  };
  tick(); setInterval(tick, 1000);

  /* ---------- Vodič (finder) ---------- */
  const budget = $('#budget'), out = $('#budgetOut'), countEl = $('#finderCount');
  const finderCalc = () => {
    const people = +$('[data-q="people"] .is-on').dataset.v;
    const width = $('[data-q="width"] .is-on').dataset.v;
    const b = +budget.value;
    out.textContent = b >= 150000 ? 'bez ograničenja' : `do ${fmt(b)} RSD`;
    let n = Math.round((b / 150000) * 52 * (width === 'std' ? 1 : width === 'slim' ? .45 : .3) * (people === 10 ? .6 : people === 6 ? .9 : 1)) + 2;
    countEl.textContent = n;
    $('#finderBtn').lastChild.textContent = n === 1 ? ' model' : ' modela';
  };
  $('#finder').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    $$('.chip', c.parentElement).forEach(x => x.classList.toggle('is-on', x === c));
    finderCalc();
  });
  budget.addEventListener('input', finderCalc);
  $('#finderBtn').addEventListener('click', () => toast(`Prikazujemo ${countEl.textContent} modela koji odgovaraju vašem izboru`));
  finderCalc();

  /* ---------- Newsletter ---------- */
  $('#newsForm').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('Hvala! Prijavljeni ste na štek ponude.'); });

  updateCounters();
})();
