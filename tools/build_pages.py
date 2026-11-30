"""
Pravi kategorija.html i proizvod.html od index.html (header, meni, footer, korpa)
i šablona iz templates/ (sadržaj <main> + skripte stranice).

Pokreni posle svake izmene zajedničkih delova u index.html:
  python -P tools/build_pages.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ["kategorija", "proizvod"]


def build(name, master):
    tpl = (ROOT / "templates" / f"{name}.html").read_text(encoding="utf-8")
    title = re.search(r"<!-- title: (.*?) -->", tpl).group(1)
    scripts = re.search(r"<!-- scripts: (.*?) -->", tpl).group(1).split()
    body = re.sub(r"<!-- (title|scripts): .*? -->\n?", "", tpl).strip()

    head, rest = master.split("<main>", 1)
    tail = rest.split("</main>", 1)[1]
    head = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", head, count=1)
    head = head.replace("<!DOCTYPE html>", f"<!DOCTYPE html>\n<!-- Generisano: tools/build_pages.py iz index.html + templates/{name}.html — ne menjati ručno -->", 1)
    page_js = "\n".join(f'<script src="{s}"></script>' for s in scripts)
    assert '<script src="js/home.js"></script>' in tail
    tail = tail.replace('<script src="js/home.js"></script>', page_js)
    out = head + body + "\n" + tail
    (ROOT / f"{name}.html").write_text(out, encoding="utf-8")
    print(f"{name}.html")


if __name__ == "__main__":
    master = (ROOT / "index.html").read_text(encoding="utf-8")
    for n in PAGES:
        build(n, master)
