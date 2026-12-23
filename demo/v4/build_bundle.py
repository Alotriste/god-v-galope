#!/usr/bin/env python3
"""Собрать редактируемую версию v4 и автономный demo/index.html.

Запуск из папки v3:
    python build_bundle.py
Необязательно:
    python build_bundle.py --out path/to/result.html
"""
from __future__ import annotations

import argparse
import base64
import re
from pathlib import Path


def data_uri(path: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=None, help="куда сохранить автономную сборку")
    args = parser.parse_args()

    src_dir = Path(__file__).resolve().parent
    assets = src_dir / "assets"
    out = args.out or src_dir.parent / "index.html"

    template = (src_dir / "index.template.html").read_text(encoding="utf-8")
    icons = (assets / "icons.svg").read_text(encoding="utf-8")

    # Редактируемая версия: обычные ссылки на CSS/JS/ассеты, SVG-спрайт встроен.
    dev_html = template.replace("<!-- ICON_SPRITE -->", icons.strip())
    dev_path = src_dir / "index.html"
    dev_path.write_text(dev_html, encoding="utf-8")
    print("dev  ", dev_path, dev_path.stat().st_size)

    css = (assets / "styles.css").read_text(encoding="utf-8")
    data_js = (assets / "data.js").read_text(encoding="utf-8")
    app_js = (assets / "app.js").read_text(encoding="utf-8")

    for name in ("manrope-cyrillic.woff2", "manrope-latin.woff2"):
        p = assets / "fonts" / name
        css = css.replace(f"url('fonts/{name}')", f"url('{data_uri(p, 'font/woff2')}')")
        print("font ", name, p.stat().st_size)

    for name in ("manrope-cyrillic", "manrope-latin"):
        if f"fonts/{name}.woff2" in css:
            raise SystemExit(f"Не удалось встроить шрифт {name}")

    js = data_js + "\n" + app_js
    illustrations = sorted(set(re.findall(r"assets/art/[a-z0-9/_-]+\.svg", js)))
    if not illustrations:
        raise SystemExit("Не найдены ссылки на иллюстрации assets/art/*.svg")
    for name in illustrations:
        p = assets / name.removeprefix("assets/")
        js = js.replace(name, data_uri(p, "image/svg+xml"))
        print("art  ", name, p.stat().st_size)
    photos = sorted(set(re.findall(r"assets/photos/[a-z0-9/_-]+\.jpe?g", js)))
    for name in photos:
        p = assets / name.removeprefix("assets/")
        js = js.replace(name, data_uri(p, "image/jpeg"))
        print("photo", name, p.stat().st_size)
    if re.search(r"assets/(?:art/[a-z0-9/_-]+\.svg|photos/[a-z0-9/_-]+\.jpe?g)", js):
        raise SystemExit("Остались невстроенные ссылки на изображения")
    js = js.replace("</script", "<\\/script")

    html = dev_html
    html = html.replace(
        '<link rel="stylesheet" href="assets/styles.css">',
        "<style>\n" + css + "\n</style>",
    )
    html = re.sub(
        r'<script src="assets/data\.js"></script>\s*<script src="assets/app\.js"></script>',
        lambda _m: "<script>\n" + js + "\n</script>",
        html,
    )
    if html == dev_html or 'src="assets/' in html or 'href="assets/' in html:
        raise SystemExit("Не удалось встроить ресурсы в автономный файл")

    out.write_text(html, encoding="utf-8")
    print("bundle", out, out.stat().st_size)


if __name__ == "__main__":
    main()
