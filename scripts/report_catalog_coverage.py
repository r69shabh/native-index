#!/usr/bin/env python3
"""Write a catalog coverage report from the source and capture manifests."""
import argparse
import json
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

SOURCE = Path("src/data")


def load(name):
    return json.loads((SOURCE / f"material-{name}.json").read_text())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--attempts", type=Path, help="Optional Android capture attempt records")
    parser.add_argument("--output", type=Path, default=Path("docs/catalog-coverage.md"))
    args = parser.parse_args()
    apps, media, icons, reviews = (load(key) for key in ("apps", "media", "icons", "curation"))
    attempts = json.loads(args.attempts.read_text()) if args.attempts else {}
    missing = [app for app in apps if not media.get(app["id"], {}).get("screens")]
    screens = [screen for entry in media.values() for screen in entry["screens"]]
    quality = json.loads((SOURCE / "catalog-quality.json").read_text())

    def kind(screen):
        review = quality["screens"].get(screen["id"])
        if review:
            return review["kind"]
        if "capture" in screen or screen.get("origin") == "publisher-render":
            return "screen"
        return "promo" if urlparse(screen["source"]).hostname == "play.google.com" else "unreviewed"

    verified = {
        app_id: {screen["id"] for screen in item["screens"] if kind(screen) == "screen"}
        for app_id, item in media.items()
    }
    classification = {
        "MD3E": "Expressive candidate", "MDY": "Material You",
        "MY": "Material You", "MD": "Material 3",
    }
    designs = Counter(
        quality["design"].get(app["id"], {}).get("style", classification.get(app["sourceTag"], "Unclassified"))
        for app in apps
    )
    apps_by_design = Counter()
    screens_by_design = Counter()
    for app in apps:
        screen_count = len(verified.get(app["id"], ()))
        if screen_count:
            design = quality["design"].get(app["id"], {}).get("style", classification.get(app["sourceTag"], "Unclassified"))
            apps_by_design[design] += 1
            screens_by_design[design] += screen_count
    source_hosts = Counter(urlparse(screen["source"]).hostname or "Unknown" for screen in screens if kind(screen) == "screen")
    image_counts = Counter(map(kind, screens))
    counts = [
        ("Imported app entries", len(apps)),
        *designs.most_common(),
        ("Apps with verified screens", sum(bool(images) for images in verified.values())),
        ("Apps with source gallery only", sum(bool(item["screens"]) and not verified[app_id] for app_id, item in media.items())),
        ("Verified screens", image_counts["screen"]),
        ("Publisher previews", image_counts["promo"]),
        ("Source images awaiting review", image_counts["unreviewed"]),
        ("Publisher icons", len(icons)),
        ("Illustrated walkthroughs", sum(
            all(step["screenId"] in verified.get(app_id, set()) for step in flow["steps"])
            for app_id, flows in reviews["flows"].items() for flow in flows
        )),
        ("App entries without source images", len(missing)),
    ]
    lines = ["# Android catalog coverage", "",
             "The [Material You app list](https://github.com/nyas1/Material-You-app-list) supplies imported entries. Material 3 Expressive requires explicit publisher evidence. Expressive candidates retain their original directory classification pending review. Material You tracks the directory’s reported dynamic-color support.", "",
             "| Coverage | Count |", "| --- | ---: |"]
    lines += [f"| {label} | {count:,} |" for label, count in counts]
    lines += ["", "## Verified coverage by design family", "",
              "| Family | Apps | Screens |", "| --- | ---: | ---: |"]
    lines += [f"| {design} | {apps_by_design[design]:,} | {screens_by_design[design]:,} |" for design in designs]
    lines += ["", "## Capture source coverage", "",
              "| Source host | Verified screens |", "| --- | ---: |"]
    lines += [f"| {host} | {count:,} |" for host, count in source_hosts.most_common()]
    lines += ["", "See the [catalog audit and fix plan](catalog-audit.md) for capture priorities, review rules, and release gates."]
    lines += ["", "## Sources and media", "",
              "App entries retain their original source link and any matching linked references. Verified app screens come from device captures, direct publisher UI renders, or visual review of publisher files. Explore prioritizes those apps, and screen search and walkthroughs use verified imagery. Publisher previews and pending images appear separately in the source gallery.", "",
              "The linked Sysworx and Naverim lists returned 404. The archived AAGaming00 and CHNJohnHK lists and public Telegram posts were cross-checked where app links matched. Reddit references provided discovery context. Publisher attribution is recorded per asset.", "",
              "## Imported entries without source images", "",
              "These entries remain searchable and link to their original source. The import did not yield a source image for these entries. See the totals above for the verification status of images that were collected.", "",
              "| App | Design tag | Capture status |", "| --- | --- | --- |"]
    for app in sorted(missing, key=lambda item: (item["sourceTag"] != "MD3E", item["name"].casefold())):
        attempt = attempts.get(app["id"], {})
        status = "No verified publisher image"
        if attempt.get("status") == "captured":
            status = "Emulator frame did not pass review"
        elif attempt.get("status") == "unavailable":
            reason = attempt.get("reason", "")
            if "No usable" in reason:
                status = "No usable in-app screen after launch"
            elif "404" in reason or "Could not connect" in reason:
                status = "Publisher release could not be retrieved"
            elif "timed out" in reason.lower():
                status = "Publisher retrieval or Android launch timed out"
            elif "Launch" in reason or "activity" in reason:
                status = "No launchable Android activity"
            elif "Maximum file size" in reason:
                status = "Publisher release exceeds offline capture download cap"
            else:
                status = "Publisher release did not complete offline capture"
        name = app["name"].replace("|", "\\|").replace("[", "\\[").replace("]", "\\]")
        lines.append(f"| [{name}]({app['url']}) | {app['sourceTag'] or 'Unclassified'} | {status} |")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
