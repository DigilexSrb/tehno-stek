"""
Uspon XML -> katalog za Tehno Štek pregled.

Upotreba:
  python -P tools/uspon_import.py --feed putanja/do/uspon.xml
  python -P tools/uspon_import.py            (URL iz env USPON_FEED_URL ili tools/uspon.local.txt)

Izlaz:
  data/products.js          window.TS_DATA = {...}   (radi i sa file:// i na GitHub Pages)
  assets/products/<id>.webp prva slika proizvoda, smanjena na 600 px

Maloprodajna cena = b2bcena * (1 + PDV) * (1 + marža), zaokruženo NAVIŠE na ...90.
B2B cene se NE upisuju u izlaz (repo je javan).
"""
import argparse, io, json, math, os, re, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JS = ROOT / "data" / "products.js"
IMG_DIR = ROOT / "assets" / "products"
LOCAL_URL_FILE = Path(__file__).with_name("uspon.local.txt")

# Marža po kategoriji sajta (u %) — promeni po dogovoru sa klijentom
MARZA_DEFAULT = 20
MARZA = {"tv": 15, "klime": 18, "ves": 18, "frizideri": 18, "sudomasine": 18, "sporeti": 18, "ugradna": 18}

PER_CAT = 16  # koliko proizvoda po kategoriji ulazi u katalog

# kategorija sajta -> (naziv, ikonica, tačne Uspon grupe)
CATS = {
    "ves":        ("Veš mašine i sušilice", "washer",  ["Mašine za pranje veša", "Pranje i sušenje veša", "Mašine za sušenje veša"]),
    "frizideri":  ("Frižideri i zamrzivači", "fridge", ["Frižideri", "Zamrzivači", "Vinske vitrine"]),
    "sporeti":    ("Šporeti", "stove",                 ["Električni šporeti", "Kombinovani šporeti", "Šporeti na čvrsta goriva"]),
    "sudomasine": ("Sudomašine", "dish",               ["Mašine za pranje sudova"]),
    "ugradna":    ("Ugradna tehnika", "hood",          ["Ugradne rerne", "Ugradne ploče", "Ugradni setovi", "Aspiratori"]),
    "klime":      ("Klima uređaji", "ac",              ["Klima uređaji"]),
    "tv":         ("Televizori", "tv",                 ["TELEVIZORI"]),
    "audio":      ("Audio i soundbar", "sound",        ["Soundbar", "Muzičke linije", "Partybox zvučnici"]),
    "mali":       ("Mali kućni aparati", "blender",    ["Aparati za kafu", "Airfryeri i friteze", "Blenderi i multipraktici", "Mikseri",
                                                        "Mikrotalasne rerne", "Sokovnici", "Ketleri - Grejači vode", "Toster",
                                                        "Kontaktni gril / aparati za sendviče / roštilj", "Seckalice"]),
    "usisivaci":  ("Usisivači", "vacuum",              ["Usisivači"]),
    "grejanje":   ("Grejanje i bojleri", "heater",     ["Grejalice", "Radijatori", "Bojleri"]),
}
GROUP_TO_CAT = {g: k for k, (_, _, gs) in CATS.items() for g in gs}

BRAND_FIX = {"vox electronics": "Vox", "hisense": "Hisense", "clatronic": "Clatronic", "max": "MAX", "lg": "LG"}
SKIP_FILTERS = {"Boja"}


def retail(b2b, pdv, marza):
    x = b2b * (1 + pdv / 100) * (1 + marza / 100)
    return int(math.ceil((x - 90) / 100) * 100 + 90)


def brand_name(b):
    b = (b or "").strip()
    if not b or b == "/":
        return ""
    return BRAND_FIX.get(b.lower(), b if not b.islower() else b.title())


def short_name(n):
    n = re.sub(r"\s+", " ", n).strip()
    first = n.split("/")[0].strip()
    return first if len(first) >= 18 else n[:90]


def specs_of(el, naziv):
    # 1) Uspon nazivi već nose ključne podatke: "... širina 60cm/kapacitet 8kg/1200 obrtaja"
    parts = [p.strip() for p in re.sub(r"\s+", " ", naziv).split("/")[1:]]
    model_code = re.compile(r"^[A-Z0-9]+(?:-[A-Z0-9]+)+\b|#")
    parts = [re.sub(r"^\d{1,2}\s+(?=\d{3,4}x\d)", "", p) for p in parts]  # "12 3840x2160" -> "3840x2160"
    out = [p[0].upper() + p[1:] for p in parts if 1 < len(p) <= 28 and not model_code.search(p)][:3]
    if out:
        return out
    # 2) inače filteri, bez opsega ("45cm - 90cm") i golih brojeva
    for f in el.iter("filter"):
        name = (f.get("ime") or "").strip()
        val = " ".join((v.text or "").strip() for v in f.findall("vrednost")).strip()
        if not val or name in SKIP_FILTERS or val.lower() == "ne" or re.search(r"\d\s*-\s*\d|^do\s", val):
            continue
        if val.lower() == "da":
            out.append(name)
        elif re.fullmatch(r"[\d.,]+", val):
            out.append(f"{name}: {val}")
        else:
            out.append(val)
        if len(out) == 3:
            break
    return out


def qty(s):
    s = (s or "0").strip()
    return 10 if s.endswith("+") else int(s or 0)


def feed_source(arg):
    if arg:
        return open(arg, "rb")
    url = os.environ.get("USPON_FEED_URL") or (LOCAL_URL_FILE.read_text().strip() if LOCAL_URL_FILE.exists() else "")
    if not url:
        sys.exit("Nema feeda: --feed <fajl> ili USPON_FEED_URL ili tools/uspon.local.txt")
    print("Skidam feed (može da potraje ~2-3 min)…")
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=600)


def trim_white(im, margin=0.04):
    """Odseca bele ivice oko proizvoda (Uspon slike imaju velike margine)."""
    from PIL import ImageChops, Image
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L").point(lambda v: 255 if v > 12 else 0)
    box = diff.getbbox()
    if not box:
        return im
    w, h = box[2] - box[0], box[3] - box[1]
    m = int(max(w, h) * margin)
    box = (max(0, box[0] - m), max(0, box[1] - m), min(im.width, box[2] + m), min(im.height, box[3] + m))
    return im.crop(box)


def fetch_image(url, dest):
    if dest.exists():
        return True
    from PIL import Image
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as r:
            data = r.read()
        im = Image.open(io.BytesIO(data))
        im.load()
        if im.mode in ("P", "LA") or (im.mode == "RGBA"):
            im = im.convert("RGBA")
            bg = Image.new("RGB", im.size, "white")
            bg.paste(im, mask=im.split()[-1])
            im = bg
        else:
            im = im.convert("RGB")
        im = trim_white(im)
        im.thumbnail((600, 600))
        im.save(dest, "WEBP", quality=82, method=6)
        return True
    except Exception as e:  # pokvarena/nedostupna slika -> preskoči proizvod
        print("  slika nije dostupna:", url, e)
        return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--feed", help="lokalni XML fajl (inače se skida sa Uspona)")
    args = ap.parse_args()

    buckets = {k: [] for k in CATS}
    counts = {k: 0 for k in CATS}
    with feed_source(args.feed) as src:
        for _, el in ET.iterparse(src):
            if el.tag != "artikal":
                continue
            cat = GROUP_TO_CAT.get((el.findtext("grupa") or "").strip())
            if cat:
                q = qty(el.findtext("kolicina"))
                imgs = [s.text.strip() for s in el.iter("slika") if s.text and s.text.strip()]
                try:
                    b2b = float(el.findtext("b2bcena") or 0)
                    pdv = float(el.findtext("pdv") or 20)
                except ValueError:
                    b2b = 0
                if q > 0 and imgs and b2b > 0:
                    counts[cat] += 1
                    sid = re.sub(r"[^A-Za-z0-9._-]", "_", (el.findtext("sifra") or "").strip())
                    buckets[cat].append({
                        "id": sid,
                        "cat": cat,
                        "group": el.findtext("grupa").strip(),
                        "brand": brand_name(el.findtext("proizvodjac")),
                        "name": short_name(el.findtext("naziv") or ""),
                        "full": re.sub(r"\s+", " ", el.findtext("naziv") or "").strip(),
                        "price": retail(b2b, pdv, MARZA.get(cat, MARZA_DEFAULT)),
                        "energy": (el.findtext("energetska_klasa") or "").strip() or None,
                        "specs": specs_of(el, el.findtext("naziv") or ""),
                        "stock": "low" if q <= 2 else "ok",
                        "promo": (el.findtext("flag_akcijska_cena") or "0").strip() == "1",
                        "_img": imgs[0],
                        "_q": q,
                    })
            el.clear()

    IMG_DIR.mkdir(parents=True, exist_ok=True)
    products, cats_out = [], {}
    for cat, items in buckets.items():
        # prvo artikli sa većom zalihom, pa raznovrsnost brendova
        items.sort(key=lambda p: (-min(p["_q"], 5), -p["price"]))
        picked, per_brand = [], {}
        for p in items:
            if per_brand.get(p["brand"], 0) >= 4:
                continue
            dest = IMG_DIR / f"{p['id']}.webp"
            if not fetch_image(p["_img"], dest):
                continue
            p["img"] = f"assets/products/{p['id']}.webp"
            per_brand[p["brand"]] = per_brand.get(p["brand"], 0) + 1
            picked.append(p)
            if len(picked) >= PER_CAT:
                break
        for p in picked:
            p.pop("_img"); p.pop("_q")
        products += picked
        label, icon, _ = CATS[cat]
        cats_out[cat] = {"label": label, "icon": icon, "count": counts[cat],
                         "min": min((p["price"] for p in picked), default=None)}
        print(f"{cat:11} {counts[cat]:4} na stanju, uzeto {len(picked)}")

    # obriši slike koje više nisu u katalogu
    keep = {Path(p["img"]).name for p in products}
    for f in IMG_DIR.glob("*.webp"):
        if f.name not in keep:
            f.unlink()

    data = {"generated": date.today().isoformat(), "source": "Uspon XML", "cats": cats_out, "products": products}
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text("/* Generisano: tools/uspon_import.py — ne menjati ručno */\nwindow.TS_DATA = "
                      + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Upisano {len(products)} proizvoda u {OUT_JS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
