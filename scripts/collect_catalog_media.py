#!/usr/bin/env python3
"""Find and validate screenshots from app repositories and Android store listings."""
import argparse
import html
import io
import json
import re
import subprocess
import zipfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urljoin, urlsplit, urlunsplit

from PIL import Image
from import_material_catalog import canonical, slug

STORE_REPOS = {
    "fdroid": "https://f-droid.org/repo/",
    "izardroid": "https://apt.izzysoft.de/fdroid/repo/",
}
IMAGE_EXTENSIONS = r"\.(?:png|jpe?g|webp|gif)(?:[?#].*)?$"
IMAGE_HINT = re.compile(r"screen|preview|showcase|onboarding|home[-_./ ]|phone[-_./ ]|demo", re.I)
IGNORE_IMAGE = re.compile(r"badge|banner|header|logo|icon|sponsor|avatar|workflow|google.play|f.droid|button", re.I)
MEDIA_LINK = re.compile(r"\.(?:png|jpe?g|webp|gif)(?:[?#].*)?$|user-attachments/assets/|user-images\.githubusercontent\.com/|github-production-user-asset", re.I)
MARKDOWN_IMAGE = re.compile(r"!\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+[\"'][^\"']*[\"'])?\s*\)")
PLAY_LINK = re.compile(r"https?://play\.google\.com/store/apps/details\?id=([\w.]+)")
FDROID_LINK = re.compile(r"https?://(?:www\.)?f-droid\.org/(?:[a-z]{2,3}(?:-[\w]+)?/)?packages/([\w.]+)")
GENERIC_LABEL = re.compile(r"^(?:screen\s*shot|image|screen|preview|phone)?[ _-]*\d*\s*(?:image)?$", re.I)


class MediaHTML(HTMLParser):
    def __init__(self, value):
        super().__init__()
        self.images = []
        self.summary = ""
        self.title = ""
        self.feed(value)

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if tag == "img":
            url = props.get("src") or props.get("data-src")
            if url:
                self.images.append((props.get("alt") or "", url, props.get("data-screenshot-index")))
        if tag == "meta" and props.get("name") == "description":
            self.summary = props.get("content") or ""
        if tag == "meta" and props.get("property") == "og:title":
            self.title = (props.get("content") or "").removesuffix(" - Apps on Google Play")


def fetch(url, timeout=13):
    try:
        result = subprocess.run(
            ["curl", "--fail", "--location", "--silent", "--show-error", "--max-time", str(timeout),
             "--max-filesize", "12582912", "--proto", "=https", "--proto-redir", "=https", "--", url],
            capture_output=True, timeout=timeout + 2,
        )
        return result.stdout if result.returncode == 0 else b""
    except subprocess.TimeoutExpired:
        return b""


def read_index(path):
    projects, packages = {}, {}
    for name, repo in STORE_REPOS.items():
        index = path / f"{name}.jar"
        if not index.exists():
            continue
        with zipfile.ZipFile(index) as archive:
            metadata = json.loads(archive.read("index-v1.json"))
        for app in metadata["apps"]:
            pack = app["packageName"]
            locales = app.get("localized", {})
            usable = sorted(locales, key=lambda locale: (not locale.startswith("en"), locale != "en-US", locale))
            locale = next((key for key in usable if locales[key].get("phoneScreenshots")), usable[0] if usable else "")
            entry = locales.get(locale, {})
            page = f"https://f-droid.org/packages/{pack}/" if name == "fdroid" else f"https://apt.izzysoft.de/fdroid/index/apk/{pack}"
            urls = [(None, f"{repo}{pack}/{quote(locale)}/phoneScreenshots/{quote(filename)}", page)
                    for filename in entry.get("phoneScreenshots", [])]
            item = (urls, {"description": entry.get("summary"), "package": pack, "store": page,
                           "listingName": entry.get("name") or app.get("name")})
            packages.setdefault(pack, item)
            for field in ("sourceCode", "webSite"):
                if app.get(field):
                    projects.setdefault(canonical(app[field]), []).append(item)
    return projects, packages


def play_media(package):
    page = f"https://play.google.com/store/apps/details?id={quote(package)}&hl=en&gl=US"
    document = MediaHTML(fetch(page).decode("utf-8", "replace"))
    images = []
    for label, url, order in document.images:
        if order is not None and url.startswith("https://play-lh.googleusercontent.com/"):
            url = re.sub(r"=[^/=]+$", "=w840", url)
            images.append((None if GENERIC_LABEL.fullmatch(label) else label, url, page))
    return images, {"description": document.summary or None, "package": package, "store": page,
                    "listingName": document.title or None}


def same_listing(app_name, listing_name):
    if not listing_name:
        return False
    primary = slug(app_name).replace("-", "")
    candidate = slug(listing_name).replace("-", "")
    return primary == candidate or len(primary) >= 6 and candidate.startswith(primary)


def resolve_image(base, address):
    address = html.unescape(address)
    if base.startswith("https://raw.githubusercontent.com/") and address.startswith("/") and not address.startswith("//"):
        base = base.split("/", 6)[0:6]
        base = "/".join(base) + "/"
        address = address.lstrip("/")
    url = urljoin(base, address)
    url = re.sub(r"https://github\.com/([^/]+/[^/]+)/(?:blob|raw)/", r"https://raw.githubusercontent.com/\1/", url)
    parts = urlsplit(url.split("?raw=true", 1)[0])
    return urlunsplit((parts.scheme, parts.netloc, quote(parts.path, safe="/%:@-_.~"), parts.query, ""))


def from_document(document, raw_url, page):
    images = []
    inline_images = [item for tag in re.findall(r"<img\b[^>]*>", document, re.I) for item in MediaHTML(tag).images]
    for label, address in MARKDOWN_IMAGE.findall(document) + [(label, address) for label, address, _ in inline_images]:
        url = resolve_image(raw_url, address)
        if url.startswith("https://") and MEDIA_LINK.search(url) and not IGNORE_IMAGE.search(label + " " + unquote(urlsplit(url).path)):
            images.append((label if label and not GENERIC_LABEL.fullmatch(label) and len(label) < 100 else None, url, page))
    return sorted(images, key=lambda item: not IMAGE_HINT.search(" ".join(v or "" for v in item[:2])))


def read_project(url):
    parts = urlsplit(url)
    path = parts.path.strip("/")
    host = parts.hostname
    if host == "github.com" and len(path.split("/")) >= 2:
        repo = "/".join(path.split("/")[:2]).removesuffix(".").removesuffix(".git")
        base = f"https://raw.githubusercontent.com/{repo}/HEAD/"
        for filename in ("README.md", "readme.md", "README.MD"):
            if contents := fetch(base + filename, 8):
                return contents.decode("utf-8", "replace"), base + filename
        return "", base
    if host in {"gitlab.com", "codeberg.org"}:
        for branch in ("main", "master"):
            suffix = f"/-/raw/{branch}/README.md" if host == "gitlab.com" else f"/raw/branch/{branch}/README.md"
            raw = f"https://{host}/{path}{suffix}"
            if contents := fetch(raw, 8):
                return contents.decode("utf-8", "replace"), raw
        return "", url
    return fetch(url, 8).decode("utf-8", "replace"), url


def github_tree_images(url):
    parts = urlsplit(url)
    if parts.hostname != "github.com":
        return []
    repo = "/".join(parts.path.strip("/").split("/")[:2]).removesuffix(".").removesuffix(".git")
    response = fetch(f"https://api.github.com/repos/{repo}/git/trees/HEAD?recursive=1", 12)
    if not response:
        return []
    entries = json.loads(response).get("tree", [])
    candidates = []
    for item in entries:
        path = item["path"]
        if item["type"] != "blob" or not re.search(IMAGE_EXTENSIONS, path, re.I):
            continue
        if not re.search(r"screen(?:shot|capture)|phone[-_ ]?screens|(?:^|/)previews?/", path, re.I):
            continue
        if re.search(r"(?:test|baseline|mockup|comparison|golden|tablet|watch|desktop|ios)", path, re.I):
            continue
        candidates.append((None, f"https://raw.githubusercontent.com/{repo}/HEAD/{quote(path)}", url))
    return candidates[:20]


def store_images(candidates, app_id, destination, limit):
    captures = []
    seen_urls, seen_images = set(), set()
    for title, url, source in candidates:
        if url in seen_urls:
            continue
        seen_urls.add(url)
        blob = fetch(url, 10)
        if not blob:
            continue
        try:
            with Image.open(io.BytesIO(blob)) as image:
                w, h = image.size
                if w < 230 or h < 330 or w * h > 30_000_000 or (h / w < 1.15 and not source.startswith("https://play.google.com/")):
                    continue
                if image.mode in {"P", "LA", "RGBA"}:
                    image = image.convert("RGBA")
                    canvas = Image.new("RGB", image.size, "#f3f0f9")
                    canvas.paste(image, mask=image.getchannel("A"))
                    image = canvas
                else:
                    image = image.convert("RGB")
                image.thumbnail((720, 1000), Image.Resampling.LANCZOS)
                fingerprint = sha256(image.tobytes()).hexdigest()[:16]
                if fingerprint in seen_images:
                    continue
                seen_images.add(fingerprint)
                output = f"{app_id}/{fingerprint}.webp"
                out = destination / output
                out.parent.mkdir(parents=True, exist_ok=True)
                image.save(out, "WEBP", quality=83, method=4)
                captures.append({"id": f"{app_id}-{fingerprint}", "title": title or f"Screenshot {len(captures) + 1}",
                                 "width": image.width, "height": image.height, "file": output, "url": url, "source": source})
        except (OSError, ValueError, Image.DecompressionBombError):
            continue
        if len(captures) >= limit:
            break
    return captures


def find_media(app, projects, packages, destination, limit, scan_tree):
    url = app["url"]
    parts = urlsplit(url)
    candidates, details = [], {}
    matches = projects.get(canonical(url), [])
    if len({entry[1]["package"] for entry in matches}) == 1:
        for images, metadata in matches:
            candidates.extend(images)
            for key, value in metadata.items():
                if value:
                    details.setdefault(key, value)
    pack = (parse_qs(parts.query).get("id") or [""])[0] if parts.hostname == "play.google.com" else ""
    if not pack and parts.hostname == "f-droid.org":
        pack = parts.path.rstrip("/").split("/")[-1]
    if pack in packages:
        images, metadata = packages[pack]
        candidates.extend(images)
        details.update({key: value for key, value in metadata.items() if value})
    if parts.hostname == "play.google.com":
        images, metadata = play_media(pack)
        candidates.extend(images)
        details.update({key: value for key, value in metadata.items() if value})
    captures = store_images(candidates, app["id"], destination, limit)
    for project_url in [url, *app.get("additionalLinks", [])]:
        if captures:
            break
        host = urlsplit(project_url).hostname
        if host in {"t.me", "drive.google.com"}:
            continue
        if host == "play.google.com":
            pack = (parse_qs(urlsplit(project_url).query).get("id") or [""])[0]
            if project_url != url and pack:
                candidates, metadata = play_media(pack)
                if same_listing(app["name"], metadata.get("listingName")):
                    details.update({key: value for key, value in metadata.items() if value})
                    captures = store_images(candidates, app["id"], destination, limit)
            continue
        if host == "f-droid.org":
            pack = urlsplit(project_url).path.rstrip("/").split("/")[-1]
            if project_url != url and pack in packages:
                candidates, metadata = packages[pack]
                if same_listing(app["name"], metadata.get("listingName")):
                    details.update({key: value for key, value in metadata.items() if value})
                    captures = store_images(candidates, app["id"], destination, limit)
            continue
        document, raw = read_project(project_url)
        candidates = from_document(document, raw, project_url)
        for package in dict.fromkeys(FDROID_LINK.findall(document)):
            if package in packages and same_listing(app["name"], packages[package][1].get("listingName")):
                images, metadata = packages[package]
                candidates.extend(images)
                details.update({key: value for key, value in metadata.items() if value})
                break
        for package in list(dict.fromkeys(PLAY_LINK.findall(document)))[:3]:
            images, metadata = play_media(package)
            if same_listing(app["name"], metadata.get("listingName")):
                candidates.extend(images)
                details.update({key: value for key, value in metadata.items() if value})
                break
        captures = store_images(candidates, app["id"], destination, limit)
    if not captures and scan_tree:
        captures = store_images(github_tree_images(url), app["id"], destination, limit)
    if desc := details.get("description"):
        details["description"] = " ".join(html.unescape(desc).split())[:250]
    return {**details, "screens": captures}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("indexes", type=Path)
    parser.add_argument("--workers", type=int, default=14)
    parser.add_argument("--screens", type=int, default=5)
    parser.add_argument("--batch", type=int)
    parser.add_argument("--retry-missing", action="store_true")
    parser.add_argument("--github-trees", type=int, default=0, help="Maximum recursive GitHub tree lookups for apps without screenshots")
    args = parser.parse_args()
    apps = json.loads(Path("src/data/material-apps.json").read_text())
    projects, packages = read_index(args.indexes)
    out = Path("src/data/material-media.json")
    destination = Path("public/catalog")
    results = json.loads(out.read_text()) if out.exists() else {}
    priority = {tag: index for index, tag in enumerate(("MD3E", "MDY", "MD", "MY", None))}
    pending = [app for app in sorted(apps, key=lambda app: priority[app["sourceTag"]]) if app["id"] not in results
               or (args.retry_missing and not results[app["id"]]["screens"])]
    if args.batch:
        pending = pending[:args.batch]
    tree_apps = {app["id"] for app in [item for item in pending if urlsplit(item["url"]).hostname == "github.com"][:args.github_trees]}
    print(f"Resolving {len(pending)} apps from {len(apps)} catalog entries", flush=True)

    def save():
        temp = out.with_suffix(".tmp")
        temp.write_text(json.dumps(dict(sorted(results.items())), ensure_ascii=False, separators=(",", ":")) + "\n")
        temp.replace(out)

    with ThreadPoolExecutor(args.workers) as pool:
        tasks = {pool.submit(find_media, app, projects, packages, destination, args.screens, app["id"] in tree_apps): app for app in pending}
        for index, task in enumerate(as_completed(tasks), start=1):
            app = tasks[task]
            try:
                results[app["id"]] = task.result()
            except Exception as exc:
                print(f"{app['id']}: {exc}", flush=True)
            if index % 10 == 0:
                save()
                print(f"{index}/{len(tasks)} scanned; {sum(bool(v['screens']) for v in results.values())} with screenshots", flush=True)
    save()
    coverage = Counter(len(row["screens"]) for row in results.values())
    print(f"Screenshot counts per app: {dict(sorted(coverage.items()))}", flush=True)


if __name__ == "__main__":
    main()
