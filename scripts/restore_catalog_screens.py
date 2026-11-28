#!/usr/bin/env python3
"""Restore selected publisher images when their pixels still match the catalog."""
import argparse
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory

from collect_catalog_media import store_images


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app_ids", nargs="+", help="Catalog IDs to restore")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    media = json.loads((root / "src/data/material-media.json").read_text())
    target = root / "public/catalog"

    for app_id in dict.fromkeys(args.app_ids):
        entry = media.get(app_id)
        if not entry:
            print(f"{app_id}: no imported media")
            continue
        for screen in entry["screens"]:
            destination = target / screen["file"]
            if destination.exists():
                continue
            if not screen.get("url"):
                print(f"{screen['id']}: local device capture has no publisher download")
                continue

            with TemporaryDirectory(prefix="native-index-media-") as directory:
                staging = Path(directory)
                candidates = [(screen["title"], screen["url"], screen["source"])]
                recovered = store_images(candidates, app_id, staging, 1)
                if not recovered or recovered[0]["file"] != screen["file"]:
                    print(f"{screen['id']}: publisher source unavailable or changed")
                    continue
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(staging / recovered[0]["file"], destination)
                print(f"{screen['id']}: restored")


if __name__ == "__main__":
    main()
