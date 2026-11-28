#!/usr/bin/env python3
"""Retrieve app icons from already matched publisher store listings."""
import argparse
import io
import json
import re
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlsplit

from PIL import Image

from collect_catalog_media import STORE_REPOS, MediaHTML, fetch


class IconMetadata(MediaHTML):
    def __init__(self, value):
        self.icon = ""
        super().__init__(value)

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        props = dict(attrs)
        if tag == "meta" and props.get("property") == "og:image":
            self.icon = props.get("content") or ""


def index_icons(directory):
    icons = {}
    for name, base in STORE_REPOS.items():
        path = directory / f"{name}.jar"
        if not path.is_file():
            continue
        with zipfile.ZipFile(path) as jar:
            apps = json.loads(jar.read("index-v1.json"))["apps"]
        for app in apps:
            package = app["packageName"]
            for locale, localized in sorted(app.get("localized", {}).items(), key=lambda item: item[0] != "en-US"):
                if icon := localized.get("icon"):
                    icons.setdefault(package, f"{base}{package}/{quote(locale)}/{quote(icon)}")
                    break
    return icons


def capture_icon(app, entry, icons):
    url = icons.get(entry.get("package"))
    if not url and (store := entry.get("store")) and urlsplit(store).hostname == "play.google.com":
        html = IconMetadata(fetch(store, 12).decode("utf-8", "replace"))
        url = html.icon if html.icon.startswith("https://play-lh.googleusercontent.com/") else None
        if url:
            url = re.sub(r"=[^/=]+$", "=w144", url)
    if not url:
        return
    blob = fetch(url, 10)
    try:
        with Image.open(io.BytesIO(blob)) as image:
            if min(image.size) < 48 or not 0.90 <= image.width / image.height <= 1.10:
                return
            image = image.convert("RGBA")
            image.thumbnail((112, 112), Image.Resampling.LANCZOS)
            relative = f"{app['id']}.webp"
            image.save(Path("public/catalog-icons") / relative, "WEBP", quality=82)
            return {"file": relative, "source": url}
    except (OSError, ValueError):
        return


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("indexes", type=Path)
    args = parser.parse_args()
    icons = index_icons(args.indexes)
    apps = json.loads(Path("src/data/material-apps.json").read_text())
    media = json.loads(Path("src/data/material-media.json").read_text())
    path = Path("src/data/material-icons.json")
    result = json.loads(path.read_text()) if path.is_file() else {}
    Path("public/catalog-icons").mkdir(exist_ok=True)
    pending = [app for app in apps if app["id"] not in result and media.get(app["id"], {}).get("package")]
    with ThreadPoolExecutor(16) as pool:
        for app, icon in zip(pending, pool.map(lambda app: capture_icon(app, media[app["id"]], icons), pending)):
            if icon:
                result[app["id"]] = icon
    path.write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n")
    print(f"{len(result)} app icons", flush=True)


if __name__ == "__main__":
    main()
