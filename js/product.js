/* Tehno Štek — stranica proizvoda: proizvod.html?id=<šifra>
   Osnovni podaci iz data/products.js, detalji (opis, specifikacija, deklaracija, galerija)
   iz data/details/<id>.js koji se učitava tek ovde. */
(() => {
  const { $, $$, fmt, esc, DATA, META, byId, inCat, variety, card, energy, stockLabel, catUrl, openDrawer } = window.TS;
  const id = new URLSearchParams(location.search).get('id') || '';
  const p = byId(id);

  const notFound = () => {
    $('#pd').hidden = true; $('#pdTabs').hidden = true; $('#related').hidden = true;
    $('#pdMissing').hidden = false;
    document.title = 'Proizvod nije pronađen | Tehno Štek';
  };
  if (!p) return notFound();

  const catLabel = DATA.cats[p.cat]?.label || '';
  const meta = Object.entries(META).find(([, m]) => m.cats.includes(p.cat) && m.cats.length > 1);
  const groupLabel = p.group === 'TELEVIZORI' ? 'Televizori' : p.group;
  document.title = `${p.name} | Tehno Štek`;
  $('#crumbs').innerHTML = [
    ['Početna', 'index.html'],
    ...(meta ? [[meta[1].label, catUrl(meta[0])]] : []),
    [catLabel, catUrl(p.cat)],
    ...(groupLabel !== catLabel ? [[groupLabel, catUrl(p.cat, { g: p.group })]] : []),
    [p.name],
  ].map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join('<svg><use href="#i-chev"/></svg>');

  /* ---------- Osnovno (odmah, iz liste) ---------- */
  $('#pdBrand').textContent = p.brand;
  $('#pdBrand').href = 'kategorija.html?' + new URLSearchParams({ brend: p.brand });
  $('#pdName').textContent = p.name;
  // Ostatak Uspon naziva ("…/Inverter/8 kg/1400 rpm") kao podnaslov
  const rest = p.full.startsWith(p.name) ? p.full.slice(p.name.length).split('/').map(x => x.trim()).filter(Boolean) : [];
  if (rest.length) { $('#pdSub').textContent = rest.join(' · '); $('#pdSub').hidden = false; }
  $('#pdEnergy').innerHTML = energy(p.energy);
  $('#pdKeys').innerHTML = p.specs.map(s => `<li>${esc(s)}</li>`).join('');
  $('#pdPrice').textContent = fmt(p.price);
  $('#pdStock').className = 'avail ' + (p.stock === 'low' ? 'avail--low' : '');
  $('#pdStock').innerHTML = `<span>${stockLabel(p)}</span>`;
  $$('[data-pd-add]').forEach(b => { b.dataset.add = p.id; });
  $('#pdWish').dataset.wish = p.id; $('#pdCmp').dataset.cmp = p.id;
  $('#pdWish').classList.toggle('is-on', window.TS.state.wish.has(p.id));
  $('#pdCmp').classList.toggle('is-on', window.TS.state.cmp.has(p.id));
  $('#stickyName').textContent = p.name;
  $('#stickyPrice').textContent = fmt(p.price) + ' RSD';
  $('#stickyImg').src = p.img;

  /* Količina */
  const qty = $('#pdQty');
  $$('[data-step]').forEach(b => b.addEventListener('click', () => {
    qty.value = Math.max(1, Math.min(10, (+qty.value || 1) + +b.dataset.step));
  }));

  /* ---------- Galerija ---------- */
  let images = [p.img], cur = 0;
  const show = i => {
    cur = (i + images.length) % images.length;
    $('#pdImg').src = images[cur];
    $$('.pd__thumb').forEach((t, k) => t.classList.toggle('is-on', k === cur));
    $('#pdCounter').textContent = images.length > 1 ? `${cur + 1} / ${images.length}` : '';
  };
  const renderGallery = () => {
    $('#pdThumbs').innerHTML = images.length > 1
      ? images.map((src, i) => `<button class="pd__thumb" data-i="${i}" aria-label="Slika ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join('') : '';
    $$('.pd__nav').forEach(b => { b.hidden = images.length < 2; });
    show(0);
  };
  $('#pdImg').alt = p.full;
  renderGallery();
  $('#pdThumbs').addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) show(+t.dataset.i); });
  $('#pdPrev').addEventListener('click', () => show(cur - 1));
  $('#pdNext').addEventListener('click', () => show(cur + 1));
  let sx = 0;
  $('#pdMain').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  $('#pdMain').addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); });

  /* Lightbox (uvećanje slike i energetske nalepnice) */
  const lb = $('#lightbox');
  const openLb = src => { $('#lbImg').src = src; lb.hidden = false; document.body.style.overflow = 'hidden'; };
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; };
  $('#pdZoom').addEventListener('click', () => openLb(images[cur]));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('[data-lb-close]')) closeLb(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
  });

  /* ---------- Tabovi: Opis / Specifikacija / Deklaracija ---------- */
  $('#pdTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    $$('#pdTabs [data-tab]').forEach(x => x.classList.toggle('is-active', x === b));
    $$('.pd-panel').forEach(x => { x.hidden = x.id !== b.dataset.tab; });
  });
  $('#pdSpecsLink').addEventListener('click', e => {
    e.preventDefault();
    $('#pdTabs [data-tab="tabSpecs"]').click();
    $('#pdTabs').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Detalji (poseban fajl po proizvodu) ---------- */
  const s = document.createElement('script');
  s.src = `data/details/${encodeURIComponent(p.id)}.js`;
  s.onload = () => {
    const d = window.TS_DETAIL; if (!d || d.id !== p.id) return;
    images = d.images?.length ? d.images : images;
    renderGallery();
    $('#pdMeta').innerHTML = [d.sifra && `Šifra: <b>${esc(d.sifra)}</b>`, d.ean && d.ean !== d.sifra && `EAN: <b>${esc(d.ean)}</b>`].filter(Boolean).join('<span>·</span>');

    // Energetska nalepnica
    if (d.energyLabel || d.energyPdf) {
      $('#pdLabel').hidden = false;
      $('#pdLabel').innerHTML = `${energy(p.energy)}<span>Energetska nalepnica</span><svg><use href="#i-chev"/></svg>`;
      $('#pdLabel').onclick = () => d.energyLabel ? openLb(d.energyLabel) : window.open(d.energyPdf, '_blank', 'noopener');
    }

    // Opis (Uspon HTML, očišćen pri uvozu: samo osnovni tagovi, bez atributa)
    $('#tabDesc').innerHTML = d.opis ? `<div class="rich">${d.opis}</div>` : '<p class="muted">Opis za ovaj proizvod još nije dostupan.</p>';
    const rows = [['Brend', p.brand], ['Kategorija', groupLabel], ...(p.energy ? [['Energetska klasa', p.energy]] : []), ...d.specs];
    $('#tabSpecs').innerHTML = `<table class="spec">${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
    $('#tabDecl').innerHTML = d.decl.length
      ? `<table class="spec">${d.decl.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`
      : '<p class="muted">Deklaracija nije dostupna.</p>';
  };
  s.onerror = () => { $('#tabDesc').innerHTML = '<p class="muted">Detalji trenutno nisu dostupni.</p>'; };
  document.body.appendChild(s);

  /* ---------- Slični proizvodi ---------- */
  const same = inCat(p.cat).filter(x => x.id !== p.id);
  const similar = [...same.filter(x => x.group === p.group), ...same.filter(x => x.group !== p.group)]
    .sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price));
  $('#rowRelated').innerHTML = variety(similar, 12).map(card).join('');
  $('#relatedMore').href = catUrl(p.cat);
  if (!similar.length) $('#related').hidden = true;

  /* ---------- Lepljiva traka za kupovinu (mobilni) ---------- */
  const sticky = $('#pdSticky');
  new IntersectionObserver(([e]) => sticky.classList.toggle('is-on', !e.isIntersecting && e.boundingClientRect.top < 0))
    .observe($('#pdBuy'));
})();
