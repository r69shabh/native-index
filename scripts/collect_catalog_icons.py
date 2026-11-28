#!/usr/bin/env python3
"""Retrieve app icons from already matched publisher store listings."""
import argparse
import io
import json
import re
import subprocess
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


def github_icon(app):
    source = urlsplit(app["url"])
    parts = source.path.strip("/").split("/")
    if source.hostname != "github.com" or len(parts) < 2 or any(part in (".", "..") for part in parts[:2]):
        return None
    repo = "/".join(parts[:2])
    try:
        data = subprocess.run(["gh", "api", f"repos/{repo}/git/trees/HEAD?recursive=1"],
                              capture_output=True, check=True, timeout=15)
        files = json.loads(data.stdout).get("tree", [])
    except (OSError, ValueError, subprocess.SubprocessError):
        return None
    names = ("ic_launcher", "ic_launcher_round", "app_icon", "app-icon", "icon", "logo")
    density = ("xxxhdpi", "xxhdpi", "xhdpi", "hdpi", "mdpi")
    options = []
    for item in files:
        path = item["path"]
        parent, file = Path(path).parent.as_posix().lower(), Path(path)
        if file.suffix.lower() not in (".png", ".webp") or file.stem.lower() not in names:
            continue
        launcher = parent.endswith(tuple("mipmap-" + item for item in density))
        rooted = file.parent.as_posix().lower() in (".", "docs", "docs/assets", "assets", "fastlane/metadata/android/en-us/images")
        if launcher or rooted:
            scale = next((len(density) - k for k, value in enumerate(density) if parent.endswith("mipmap-" + value)), 0)
            options.append((-int(launcher), names.index(file.stem.lower()), -scale, path))
    return [f"https://raw.githubusercontent.com/{repo}/HEAD/{quote(option[3])}" for option in sorted(options)[:4]]


def capture_icon(app, entry, icons, use_github=False):
    url = icons.get(entry.get("package"))
    if not url and (store := entry.get("store")) and urlsplit(store).hostname == "play.google.com":
        html = IconMetadata(fetch(store, 12).decode("utf-8", "replace"))
        url = html.icon if html.icon.startswith("https://play-lh.googleusercontent.com/") else None
        if url:
            url = re.sub(r"=[^/=]+$", "=w144", url)
    candidates = [url] if url else []
    if use_github:
        candidates.extend(github_icon(app) or [])
    for candidate in candidates:
        if icon := download_icon(app["id"], candidate):
            return icon


def download_icon(app_id, candidate):
    try:
        with Image.open(io.BytesIO(fetch(candidate, 10))) as image:
            if min(image.size) < 48 or not 0.90 <= image.width / image.height <= 1.10:
                return None
            image = image.convert("RGBA")
            image.thumbnail((112, 112), Image.Resampling.LANCZOS)
            relative = f"{app_id}.webp"
            image.save(Path("public/catalog-icons") / relative, "WEBP", quality=82)
            return {"file": relative, "source": candidate}
    except (OSError, ValueError):
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("indexes", type=Path, nargs="?")
    parser.add_argument("--restore", action="store_true", help="Restore existing logos from recorded publisher URLs")
    parser.add_argument("--ids", nargs="+", help="Limit collection to these app IDs")
    parser.add_argument("--github", action="store_true", help="Check official GitHub repositories for launcher assets")
    args = parser.parse_args()
    apps = json.loads(Path("src/data/material-apps.json").read_text())
    media = json.loads(Path("src/data/material-media.json").read_text())
    path = Path("src/data/material-icons.json")
    result = json.loads(path.read_text()) if path.is_file() else {}
    icon_directory = Path("public/catalog-icons")
    icon_directory.mkdir(exist_ok=True)
    if args.restore:
        missing = [(app_id, record["source"]) for app_id, record in result.items()
                   if (not args.ids or app_id in args.ids) and not (icon_directory / record["file"]).is_file()]
        with ThreadPoolExecutor(12) as pool:
            restored = sum(icon is not None for icon in pool.map(lambda pair: download_icon(*pair), missing))
        print(f"Restored {restored} of {len(missing)} missing logos", flush=True)
        return
    if args.indexes is None:
        parser.error("Provide the directory containing the F-Droid and IzzyOnDroid indexes.")
    icons = index_icons(args.indexes)
    pending = [app for app in apps if app["id"] not in result and (not args.ids or app["id"] in args.ids) and (args.github or media.get(app["id"], {}).get("package"))]
    with ThreadPoolExecutor(16) as pool:
        for app, icon in zip(pending, pool.map(lambda app: capture_icon(app, media.get(app["id"], {}), icons, args.github), pending)):
            if icon:
                result[app["id"]] = icon
    path.write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n")
    print(f"{len(result)} app icons", flush=True)


if __name__ == "__main__":
    main()
