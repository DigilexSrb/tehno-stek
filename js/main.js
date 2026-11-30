/* Tehno Štek — zajednički deo za sve stranice (korpa, pretraga, meni, kartica proizvoda).
   Proizvodi: data/products.js (Uspon XML, tools/uspon_import.py).
   Stranice dodaju svoj JS posle ovog: home.js, category.js, product.js */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rsd = n => fmt(n) + ' RSD';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '');

  const DATA = window.TS_DATA || { cats: {}, products: [] };
  const PRODUCTS = DATA.products;
  const BY_ID = new Map(PRODUCTS.map(p => [p.id, p]));
  const byId = id => BY_ID.get(String(id));
  const GROUP_ORDER = ['Mašine za pranje veša', 'Pranje i sušenje veša', 'Mašine za sušenje veša'];
  const inCat = cat => PRODUCTS.filter(p => p.cat === cat)
    .sort((a, b) => (GROUP_ORDER.indexOf(a.group) + 1 || 9) - (GROUP_ORDER.indexOf(b.group) + 1 || 9));

  /* Nadkategorije za glavni meni (više kategorija sajta zajedno) */
  const META = {
    bela:          { label: 'Bela tehnika',       icon: 'washer',  cats: ['ves', 'frizideri', 'sporeti', 'sudomasine'] },
    ugradna:       { label: 'Ugradna tehnika',    icon: 'hood',    cats: ['ugradna'] },
    tvaudio:       { label: 'TV i audio',         icon: 'tv',      cats: ['tv', 'audio'] },
    klimagrejanje: { label: 'Klima i grejanje',   icon: 'ac',      cats: ['klime', 'grejanje'] },
    malikucni:     { label: 'Mali kućni aparati', icon: 'blender', cats: ['mali', 'usisivaci'] },
  };
  const catUrl = (k, params = {}) => 'kategorija.html?' + new URLSearchParams({ k, ...params });
  const prodUrl = id => 'proizvod.html?id=' + encodeURIComponent(id);

  /* Raznovrsnost: najviše `cap` proizvoda istog brenda u redu */
  const variety = (list, n, cap = 2) => {
    const out = [], per = {}, rest = [];
    for (const p of list) {
      if ((per[p.brand] || 0) < cap) { out.push(p); per[p.brand] = (per[p.brand] || 0) + 1; } else rest.push(p);
      if (out.length >= n) return out;
    }
    return out.concat(rest).slice(0, n);
  };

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
  const energy = e => e ? `<span class="energy energy--${esc(e[0])}" title="Energetska klasa ${esc(e)}">${esc(e)}</span>` : '';
  const stockLabel = p => p.stock === 'low' ? 'Mali broj komada' : 'Na stanju';
  function card(p) {
    const url = prodUrl(p.id);
    return `
    <article class="card" data-id="${esc(p.id)}">
      <a class="card__media" href="${url}" tabindex="-1" aria-hidden="true">
        <img src="${esc(p.img)}" alt="" loading="lazy">
        <div class="card__badges">${p.promo ? '<span class="disc">Akcija</span>' : ''}</div>
      </a>
      <div class="card__tools">
        <button class="tool tool--wish ${state.wish.has(p.id) ? 'is-on' : ''}" data-wish="${esc(p.id)}" aria-label="Lista želja"><svg><use href="#i-heart"/></svg></button>
        <button class="tool tool--cmp ${state.cmp.has(p.id) ? 'is-on' : ''}" data-cmp="${esc(p.id)}" aria-label="Uporedi"><svg><use href="#i-compare"/></svg></button>
      </div>
      <div class="card__body">
        <div class="card__top"><span class="brandname">${esc(p.brand)}</span>${energy(p.energy)}</div>
        <h3 class="card__name" title="${esc(p.full)}"><a href="${url}">${esc(p.name)}</a></h3>
        <div class="card__specs">${p.specs.map(esc).join(' · ') || '&nbsp;'}</div>
        <div class="price"><b>${fmt(p.price)} <i>RSD</i></b></div>
        <span class="avail ${p.stock === 'low' ? 'avail--low' : ''}"><span>${stockLabel(p)}</span></span>
        <div class="card__foot">
          <button class="btn btn--dark" data-add="${esc(p.id)}"><svg><use href="#i-cart"/></svg><span>U korpu</span></button>
        </div>
      </div>
    </article>`;
  }

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-on'), 2400);
  }

  /* ---------- Korpa ---------- */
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
    $('#cartList').innerHTML = items.length ? items.map(([id, q]) => {
      const p = byId(id);
      return `<div class="cart-item">
        <a class="cart-item__img" href="${prodUrl(id)}"><img src="${esc(p.img)}" alt=""></a>
        <div>
          <a class="cart-item__name" href="${prodUrl(id)}">${esc(p.name)}</a>
          <div class="cart-item__price">${rsd(p.price * q)}</div>
          <div class="qty"><button data-qty="${esc(id)}" data-d="-1" aria-label="Manje">−</button><span>${q}</span><button data-qty="${esc(id)}" data-d="1" aria-label="Više">+</button></div>
        </div>
        <button class="cart-item__rm" data-rm="${esc(id)}" aria-label="Ukloni"><svg><use href="#i-close"/></svg></button>
      </div>`;
    }).join('') : `<div class="cart-empty"><svg><use href="#i-cart"/></svg><p>Korpa je prazna.<br>Pogledajte današnji štek!</p></div>`;
  }
  const bump = el => { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };

  function addToCart(id, btn, qty = 1) {
    const p = byId(id); if (!p) return;
    state.cart[p.id] = (state.cart[p.id] || 0) + qty;
    save(); updateCounters(); bump($('#cartCount'));
    toast(`Dodato u korpu: ${p.name}${qty > 1 ? ` (${qty} kom)` : ''}`);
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
    if (t.dataset.add) addToCart(t.dataset.add, t, +(t.dataset.qtyFrom ? $(t.dataset.qtyFrom).value : 1) || 1);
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
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDrawers(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawers(); $('#searchDrop').classList.remove('is-open'); } });

  /* ---------- Mega meni iz pravih kategorija i podgrupa ---------- */
  const navAll = $('.nav__all'), mega = $('#mega');
  if (mega) {
    // Kategorije sajta; podgrupe samo za kategorije iz EXPAND (ostalo bi bilo predugačko)
    const EXPAND = ['ugradna', 'mali'];
    mega.insertAdjacentHTML('afterbegin', Object.entries(META).map(([mk, m]) => {
      const links = m.cats.filter(c => DATA.cats[c]).flatMap(c => EXPAND.includes(c)
        ? (DATA.cats[c].groups || []).slice(0, 7).map(g => [catUrl(c, { g }), g])
        : [[catUrl(c), DATA.cats[c].label, DATA.cats[c].count]]);
      return `<div class="mega__col">
        <h4><a href="${catUrl(mk)}"><svg class="art art--xs"><use href="#art-${m.icon}"/></svg> ${esc(m.label)}</a></h4>
        ${links.map(([href, label, n]) => `<a href="${href}">${esc(label)}${n ? ` <small>${n}</small>` : ''}</a>`).join('')}
        <a href="${catUrl(mk)}" class="mega__all">Sve iz kategorije →</a>
      </div>`;
    }).join(''));
  }
  $('#megaBtn').addEventListener('click', () => navAll.classList.toggle('is-open'));
  document.addEventListener('click', e => { if (!navAll.contains(e.target)) navAll.classList.remove('is-open'); });

  /* ---------- Pretraga sa predlozima (ceo katalog) ---------- */
  const input = $('#searchInput'), drop = $('#searchDrop');
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const index = PRODUCTS.map(p => [p, norm(`${p.brand} ${p.full} ${DATA.cats[p.cat]?.label || ''} ${p.group} ${p.specs.join(' ')}`)]);
  const search = q => { const w = norm(q).split(/\s+/).filter(Boolean); return index.filter(([, h]) => w.every(x => h.includes(x))).map(([p]) => p); };
  const searchUrl = q => 'kategorija.html?' + new URLSearchParams({ q });
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (q.length < 2) return drop.classList.remove('is-open');
    const all = search(q);
    const hl = s => q.split(/\s+/).filter(Boolean).reduce((acc, w) => acc.replace(new RegExp(`(${reEsc(esc(w))})`, 'ig'), '<mark>$1</mark>'), esc(s));
    drop.innerHTML = all.length
      ? all.slice(0, 6).map(p => `<a href="${prodUrl(p.id)}" class="sugg"><span class="sugg__img"><img src="${esc(p.img)}" alt=""></span><span class="sugg__name">${hl(p.name)}</span><span class="sugg__price">${rsd(p.price)}</span></a>`).join('')
        + `<a href="${searchUrl(q)}" class="sugg__all">Prikaži sve rezultate (${all.length}) za „${esc(q)}”</a>`
      : `<div class="sugg__empty">Nema rezultata za „${esc(q)}”. Probajte „frižider”, „Samsung” ili „klima”.</div>`;
    drop.classList.add('is-open');
  });
  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim(); if (q) location.href = searchUrl(q);
  });
  document.addEventListener('click', e => { if (!$('#search').contains(e.target)) drop.classList.remove('is-open'); });
  const qParam = new URLSearchParams(location.search).get('q');
  if (qParam) input.value = qParam;

  /* ---------- Zajednički podaci u stranici ---------- */
  const TOTAL = Object.values(DATA.cats).reduce((s, c) => s + (c.count || 0), 0);
  $$('[data-total]').forEach(el => { el.textContent = fmt(TOTAL); });
  $$('[data-min]').forEach(el => { const c = DATA.cats[el.dataset.min]; if (c?.min) el.textContent = fmt(c.min); });
  $$('[data-photo]').forEach(el => {
    const [id, cat] = el.dataset.photo.split('|');
    const p = byId(id) || inCat(cat)[0];
    if (p) el.innerHTML = `<img src="${esc(p.img)}" alt="${esc(p.full)}" title="${esc(p.name)}">`;
  });

  /* ---------- Newsletter ---------- */
  $('#newsForm')?.addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('Hvala! Prijavljeni ste na štek ponude.'); });

  updateCounters();

  window.TS = { $, $$, fmt, rsd, esc, norm, DATA, PRODUCTS, META, byId, inCat, variety, card, energy, stockLabel,
                catUrl, prodUrl, search, toast, openDrawer, closeDrawers, addToCart, state };
})();
