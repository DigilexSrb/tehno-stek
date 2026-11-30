"""
Uspon XML -> katalog za Tehno Štek pregled.

Upotreba:
  python -P tools/uspon_import.py --feed putanja/do/uspon.xml
  python -P tools/uspon_import.py            (URL iz env USPON_FEED_URL ili tools/uspon.local.txt)

Izlaz:
  data/products.js             window.TS_DATA = {...}   lista za početnu, kategorije i pretragu
  data/details/<id>.js         window.TS_DETAIL = {...} opis, specifikacija, deklaracija, galerija
  assets/products/<id>.webp    glavna slika (600 px, bez belih margina), <id>-2..4.webp galerija,
                               <id>-ek.webp energetska nalepnica
(Sve je .js a ne .json da bi radilo i otvaranjem fajla direktno, bez servera.)

Maloprodajna cena = b2bcena * (1 + PDV) * (1 + marža), zaokruženo NAVIŠE na ...90.
B2B cene se NE upisuju u izlaz (repo je javan).
"""
import argparse, html, io, json, math, os, re, sys, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JS = ROOT / "data" / "products.js"
IMG_DIR = ROOT / "assets" / "products"
DETAIL_DIR = ROOT / "data" / "details"
LOCAL_URL_FILE = Path(__file__).with_name("uspon.local.txt")

# Marža po kategoriji sajta (u %) — promeni po dogovoru sa klijentom
MARZA_DEFAULT = 20
MARZA = {"tv": 15, "klime": 18, "ves": 18, "frizideri": 18, "sudomasine": 18, "sporeti": 18, "ugradna": 18}

GALLERY = 4  # najviše slika po proizvodu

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


def fetch_image(url, dest, trim=True):
    if dest.exists():
        return True
    from PIL import Image
    try:
        url = urllib.parse.quote(url, safe=":/?&=%#+@,;")   # Uspon imena fajlova imaju razmake i zagrade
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
        if trim:
            im = trim_white(im)
        im.thumbnail((600, 600) if trim else (900, 900))
        im.save(dest, "WEBP", quality=82, method=6)
        return True
    except Exception as e:  # pokvarena/nedostupna slika -> preskoči proizvod
        print("  slika nije dostupna:", url, e)
        return False

# ---------- čišćenje Uspon HTML-a (opis, deklaracija) ----------
ALLOWED = {"p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "table", "thead", "tbody", "tr", "td", "th", "h3", "h4"}
DROP_CONTENT = {"script", "style", "iframe", "object", "svg", "colgroup"}


class Clean(HTMLParser):
    """Zadržava samo bezbedne tagove BEZ atributa; ostalo raspakuje u tekst."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in DROP_CONTENT:
            self.skip += 1
            return
        if self.skip or tag not in ALLOWED:
            return
        if tag == "br":
            self.out.append("<br>")
        else:
            self.out.append("<%s>" % ("strong" if tag == "b" else tag))

    def handle_startendtag(self, tag, attrs):
        if tag == "br" and not self.skip:
            self.out.append("<br>")

    def handle_endtag(self, tag):
        if tag in DROP_CONTENT:
            self.skip = max(0, self.skip - 1)
            return
        if not self.skip and tag in ALLOWED and tag != "br":
            self.out.append("</%s>" % ("strong" if tag == "b" else tag))

    def handle_data(self, data):
        if not self.skip:
            self.out.append(html.escape(data, quote=False))


def clean_html(raw):
    if not raw:
        return ""
    raw = re.sub(r"\r\s*<br\s*/?>", "", raw).replace("\r", "")   # Uspon "\r<br>" artefakti
    c = Clean()
    c.feed(raw)
    c.close()
    out = "".join(c.out).replace("\xa0", " ")
    out = re.sub(r"(<br>\s*){2,}", "<br>", out)
    out = re.sub(r"\s{2,}", " ", out)
    out = re.sub(r"<td>\s*<br>", "<td>", out)
    out = re.sub(r"<br>\s*</td>", "</td>", out)
    for _ in range(2):
        out = re.sub(r"<(p|li|td|th|strong|h3|h4|em)>\s*</\1>", "", out)
    return out.strip()


def decl_pairs(raw):
    rows = re.findall(r"<tr>(.*?)</tr>", clean_html(raw), re.S)
    out = []
    for r in rows:
        cells = [re.sub(r"<[^>]+>", " ", c).strip() for c in re.findall(r"<td>(.*?)</td>", r, re.S)]
        if len(cells) >= 2 and cells[0]:
            out.append([cells[0].rstrip(":").strip(), re.sub(r"\s+", " ", cells[1]).strip() or "—"])
    return out


def spec_pairs(el):
    out = []
    for f in el.iter("filter"):
        name = (f.get("ime") or "").strip()
        val = ", ".join((v.text or "").strip() for v in f.findall("vrednost") if (v.text or "").strip())
        if name and val:
            out.append([name, val])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--feed", help="lokalni XML fajl (inače se skida sa Uspona)")
    ap.add_argument("--workers", type=int, default=8)
    args = ap.parse_args()

    items, counts = [], {k: 0 for k in CATS}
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
                    naziv = el.findtext("naziv") or ""
                    items.append({
                        "id": sid,
                        "cat": cat,
                        "group": el.findtext("grupa").strip(),
                        "brand": brand_name(el.findtext("proizvodjac")),
                        "name": short_name(naziv),
                        "full": re.sub(r"\s+", " ", naziv).strip(),
                        "price": retail(b2b, pdv, MARZA.get(cat, MARZA_DEFAULT)),
                        "energy": (el.findtext("energetska_klasa") or "").strip() or None,
                        "specs": specs_of(el, naziv),
                        "stock": "low" if q <= 2 else "ok",
                        "promo": (el.findtext("flag_akcijska_cena") or "0").strip() == "1",
                        "_imgs": imgs[:GALLERY],
                        "_ek": (el.findtext("energetska_klasa_pdf") or "").strip(),
                        "_q": q,
                        "_detail": {
                            "ean": (el.findtext("barkod") or "").strip(),
                            "sifra": (el.findtext("sifra") or "").strip(),
                            "opis": clean_html(el.findtext("opis")),
                            "specs": spec_pairs(el),
                            "decl": decl_pairs(el.findtext("deklaracija")),
                        },
                    })
            el.clear()

    IMG_DIR.mkdir(parents=True, exist_ok=True)
    DETAIL_DIR.mkdir(parents=True, exist_ok=True)

    def work(p):
        if not fetch_image(p["_imgs"][0], IMG_DIR / f"{p['id']}.webp"):
            return p, False
        gallery = [f"assets/products/{p['id']}.webp"]
        for i, u in enumerate(p["_imgs"][1:], start=2):
            if fetch_image(u, IMG_DIR / f"{p['id']}-{i}.webp"):
                gallery.append(f"assets/products/{p['id']}-{i}.webp")
        ek_img, ek_pdf = None, None
        if p["_ek"]:
            if p["_ek"].lower().endswith(".pdf"):
                ek_pdf = p["_ek"]
            elif fetch_image(p["_ek"], IMG_DIR / f"{p['id']}-ek.webp", trim=False):
                ek_img = f"assets/products/{p['id']}-ek.webp"
        p["img"] = gallery[0]
        p["_detail"].update({"images": gallery, "energyLabel": ek_img, "energyPdf": ek_pdf})
        return p, True

    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        results = list(ex.map(work, items))
    products = [p for p, ok in results if ok]

    order = list(CATS)
    products.sort(key=lambda p: (order.index(p["cat"]), -min(p["_q"], 5), -p["price"]))
    for p in products:
        d = p.pop("_detail")
        d.update({k: p[k] for k in ("id", "cat", "group", "brand", "name", "full", "price", "energy", "stock", "promo")})
        (DETAIL_DIR / f"{p['id']}.js").write_text(
            "window.TS_DETAIL = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
        for k in ("_imgs", "_ek", "_q"):
            p.pop(k)

    cats_out = {}
    for cat, (label, icon, groups) in CATS.items():
        mine = [p for p in products if p["cat"] == cat]
        cats_out[cat] = {"label": label, "icon": icon, "count": len(mine),
                         "groups": [g for g in groups if any(p["group"] == g for p in mine)],
                         "min": min((p["price"] for p in mine), default=None)}
        print(f"{cat:11} {counts[cat]:4} na stanju, sa slikom {len(mine)}")

    # ukloni slike i detalje proizvoda kojih više nema u katalogu
    keep = {f"{p['id']}.js" for p in products}
    for p in products:
        d = json.loads((DETAIL_DIR / f"{p['id']}.js").read_text(encoding="utf-8").split("=", 1)[1].rstrip().rstrip(";"))
        keep.update(Path(x).name for x in d["images"] + [d["energyLabel"]] if x)
    for f in list(IMG_DIR.glob("*.webp")) + list(DETAIL_DIR.glob("*.js")):
        if f.name not in keep:
            f.unlink()

    data = {"generated": date.today().isoformat(), "source": "Uspon XML", "cats": cats_out, "products": products}
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text("/* Generisano: tools/uspon_import.py — ne menjati ručno */\nwindow.TS_DATA = "
                      + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Upisano {len(products)} proizvoda u {OUT_JS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
