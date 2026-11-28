#!/usr/bin/env python3
"""Validate indirect store associations and check local catalog media integrity."""
import argparse
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image

from collect_catalog_media import canonical, play_media, read_index, same_listing

# The upstream name and publisher store title differ for these verified variants.
TITLE_ALIASES = {
    "infinity-for-reddit": "ml.docilealligator.infinityforreddit.plus",
    "stack-for-stack-overflow": "me.tylerbwong.stack",
    "rivophoneapp": "com.grinch.rivo4",
    "androidlowleveldetector": "net.imknown.android.forefrontinfo",
    "record-master": "com.oming.recorder",
    "refra": "com.dot.gallery.gplay",
    "github-store": "zed.rainxch.githubstore",
    "google-fit": "com.google.android.apps.fitness",
    "materialgallery-android": "com.numero.material_gallery",
    "stable-diffusion-ai": "com.shifthackz.aisdv1.app",
    "keyguard-for-bitwarden": "com.artemchep.keyguard",
    "adguard": "com.adguard.android.contentblocker",
    "carrier-vanity-name": "com.cofface.customcarrier",
    "summit-for-lemmy": "com.idunnololz.summit",
}

APPS = Path("src/data/material-apps.json")
MANIFEST = Path("src/data/material-media.json")
MEDIA = Path("public/catalog")


def validate(verify_images):
    apps = json.loads(APPS.read_text())
    assets = json.loads(MANIFEST.read_text())
    reviewed = json.loads(Path("src/data/material-curation.json").read_text())
    icons = json.loads(Path("src/data/material-icons.json").read_text())
    app_ids = [app["id"] for app in apps]
    assert len(set(app_ids)) == len(app_ids)
    assert set(assets) <= set(app_ids)
    assert set(icons) <= set(app_ids)
    ids = set()
    files = set()
    for app_id, entry in assets.items():
        for screen in entry["screens"]:
            assert screen["id"] not in ids, screen["id"]
            assert screen["source"].startswith("https://"), screen
            assert screen.get("capture") or screen.get("url", "").startswith("https://"), screen
            path = MEDIA / screen["file"]
            assert path.is_file() and path.stat().st_size > 0, path
            if verify_images:
                with Image.open(path) as image:
                    assert image.size == (screen["width"], screen["height"]), path
                    image.verify()
            ids.add(screen["id"])
            files.add(path)
    for app_id, screens in reviewed["screens"].items():
        assert screens.keys() <= {entry["id"] for entry in assets[app_id]["screens"]}, app_id
    for app_id, flows in reviewed["flows"].items():
        screens = {entry["id"] for entry in assets[app_id]["screens"]}
        assert all(len(flow["steps"]) >= 2 and {step["screenId"] for step in flow["steps"]} <= screens for flow in flows), app_id
    for app_id, icon in icons.items():
        assert icon["source"].startswith("https://"), app_id
        path = Path("public/catalog-icons") / icon["file"]
        assert path.is_file() and path.stat().st_size > 0, path
        if verify_images:
            with Image.open(path) as image:
                image.verify()
    print(f"{len(apps)} apps, {len(assets)} attempted, {sum(bool(row['screens']) for row in assets.values())} apps with media, {len(files)} screenshots")
    print(f"Design tags: {dict(Counter(app['sourceTag'] for app in apps))}")
    print(f"App icons: {len(icons)}; reviewed screens: {sum(map(len, reviewed['screens'].values()))}; walkthroughs: {sum(map(len, reviewed['flows'].values()))}")


def audit(index_directory):
    projects, packages = read_index(index_directory)
    apps = json.loads(APPS.read_text())
    assets = json.loads(MANIFEST.read_text())
    conflicts = []

    def verify(app):
        entry = assets.get(app["id"], {})
        package = entry.get("package")
        store = entry.get("store")
        if not package or not store or package in app["url"] or TITLE_ALIASES.get(app["id"]) == package:
            return
        if any(match[1]["package"] == package for match in projects.get(canonical(app["url"]), [])):
            return
        if entry.get("listingName"):
            title = entry["listingName"]
        elif urlsplit(store).hostname == "play.google.com":
            _, data = play_media(package)
            title = data.get("listingName")
        else:
            title = packages.get(package, (None, {}))[1].get("listingName")
        if not same_listing(app["name"], title):
            retained = [screen for screen in entry["screens"] if urlsplit(screen["source"]).hostname not in {"play.google.com", "f-droid.org", "apt.izzysoft.de"}]
            assets[app["id"]] = {"screens": retained}
            return (app["id"], package, title, len(entry["screens"]) - len(retained))
        entry["listingName"] = title

    with ThreadPoolExecutor(12) as pool:
        conflicts.extend(item for item in pool.map(verify, apps) if item)
    MANIFEST.write_text(json.dumps(assets, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Removed {sum(item[3] for item in conflicts)} unverified store images from {len(conflicts)} associations.")
    for item in conflicts:
        print(*item, sep=" | ")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--indexes", type=Path, help="Cross-check indirect package links against the original store titles")
    parser.add_argument("--verify-images", action="store_true")
    args = parser.parse_args()
    if args.indexes:
        audit(args.indexes)
    validate(args.verify_images)
