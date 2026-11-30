# Tehno Štek — web prodavnica (HTML pregled)

Statični pregled web prodavnice za **Tehno Štek**, prodavnicu bele tehnike i elektronike.

## Pokretanje
Otvori `index.html` u browseru — nije potreban server ni build.

## Stranice
- `index.html` — početna (hero, kategorije, Dnevni štek, redovi proizvoda, vodič za kupovinu)
- `kategorija.html` — lista proizvoda sa filterima i sortiranjem
  - `?k=ves` kategorija · `?k=bela` nadkategorija · `?q=samsung` pretraga · `?brend=Bosch` · `?promo=1`
  - filteri su u URL-u (`g`, `b`, `e`, `sp`, `min`, `max`, `sort`), pa se link može podeliti
- `proizvod.html?id=<šifra>` — galerija, cena, karakteristike, opis, specifikacija, deklaracija, energetska nalepnica, slični proizvodi

`kategorija.html` i `proizvod.html` se **generišu** iz `index.html` (header, meni, footer, korpa) i šablona u `templates/`.
Posle izmene zajedničkih delova u `index.html` pokreni:

```
python -P tools/build_pages.py
```

## Struktura
- `css/style.css` — stilovi (boje iz logoa: crna `#0B0B0C`, crvena `#E10600`, bela)
- `js/main.js` — zajedničko: korpa (localStorage), lista želja, poređenje, pretraga, mega meni, kartica proizvoda
- `js/home.js`, `js/category.js`, `js/product.js` — logika pojedinačnih stranica
- `templates/` — sadržaj stranica kategorije i proizvoda
- `assets/img/` — logo, wordmark, favicon

## Proizvodi (Uspon XML)
Proizvodi, slike i cene dolaze iz Uspon partner XML feeda:

```
python -P tools/uspon_import.py                 # URL iz USPON_FEED_URL ili tools/uspon.local.txt
python -P tools/uspon_import.py --feed feed.xml  # ili lokalni fajl
```

Skripta uzima sve artikle na stanju iz izabranih grupa i pravi:
- `data/products.js` — lista za početnu, kategorije i pretragu
- `data/details/<id>.js` — opis (očišćen HTML), specifikacija, deklaracija, galerija
- `assets/products/` — slike (bele margine odsečene), galerija do 4 slike, energetske nalepnice

Maloprodajna cena = b2b cena + PDV + marža (podešava se u `MARZA` u skripti), zaokruženo naviše na ...90.
URL feeda sa lozinkom **ne ide u repo** (`tools/uspon.local.txt` je u `.gitignore`), a B2B cene se ne upisuju u izlaz.

## Napomena
Adresa: Bulevar Svetog Cara Konstantina 1, 18000 Niš. Telefon je još demo. Sajt namerno ne obećava dostavu, montažu, rate, produženu garanciju ni zamenu starog uređaja — prodavnica to ne nudi.
