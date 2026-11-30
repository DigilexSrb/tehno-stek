# Tehno Štek — web prodavnica (HTML pregled)

Statični pregled početne strane za **Tehno Štek**, prodavnicu bele tehnike i elektronike.

## Pokretanje
Otvori `index.html` u browseru — nije potreban server ni build.

## Struktura
- `index.html` — početna strana (header, mega meni, hero slajder, kategorije, Dnevni štek, proizvodi, vodič za kupovinu, footer)
- `css/style.css` — stilovi (boje iz logoa: crna `#0B0B0C`, crvena `#E10600`, bela)
- `js/main.js` — interakcije: korpa (localStorage), lista želja, poređenje, pretraga sa predlozima, tabovi, slajder, odbrojavanje
- `assets/img/` — logo, wordmark, favicon

## Proizvodi (Uspon XML)
Proizvodi, slike i cene dolaze iz Uspon partner XML feeda:

```
python -P tools/uspon_import.py                 # URL iz USPON_FEED_URL ili tools/uspon.local.txt
python -P tools/uspon_import.py --feed feed.xml  # ili lokalni fajl
```

Skripta pravi `data/products.js` i skida slike u `assets/products/`.
Maloprodajna cena = b2b cena + PDV + marža (podešava se u `MARZA` u skripti), zaokruženo naviše na ...90.
URL feeda sa lozinkom **ne ide u repo** (`tools/uspon.local.txt` je u `.gitignore`), a B2B cene se ne upisuju u izlaz.

## Napomena
Adresa: Bulevar Svetog Cara Konstantina 1, 18000 Niš. Telefon je još demo. Sajt namerno ne obećava dostavu, montažu, rate, produženu garanciju ni zamenu starog uređaja — prodavnica to ne nudi.
