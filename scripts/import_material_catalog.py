#!/usr/bin/env python3
"""Build the app catalog from a local snapshot of the supplied Android list."""
import argparse
import html
import json
import re
import unicodedata
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

SOURCE = "https://github.com/nyas1/Material-You-app-list"
DESIGNS = {"MD3E": "Material 3 Expressive", "MDY": "Material 3", "MD": "Material 3", "MY": "Dynamic color", None: "Unclassified"}
TAG_NAMES = {"FOSS": "Open source", "FORK": "Fork", "MOD": "Unofficial modification", "PORT": "Port", "💰": "Paid", "🪦": "Inactive"}
APP = re.compile(r"^\s*-\s+(?:`(MD3E|MDY|MD|MY)`\s+)?\[([^\]]+)\]\(\s*(https?://[^\s)]+)\)")
CATEGORY_NAMES = {
    "Notes/To-do/Wish-lists": "Notes, tasks & wish lists",
    "Icons/Wallpapers/Widgets": "Icons, wallpapers & widgets",
    "Text/Code Editors/IDE": "Text & code editors",
    "Calculators/Unit Convertors": "Calculators & converters",
    "Clocks/Timers": "Clocks & timers",
    "Gallery & Tools": "Photo galleries & tools",
    "Document Reader": "Document readers",
    "AI": "AI tools",
    "Artificial Intelligence (AI)": "AI tools",
    "Economy": "Finance",
    "Uncategorized Tools": "Other tools",
    "Optimizer/Cleaners": "Device optimization",
    "Device Info/Monitors": "Device information",
    "Remotes and Smart Devices": "Remotes & smart devices",
    "VPNs/Proxies": "VPNs & proxies",
    "File/App Encryption": "File & app encryption",
    "Firewall/Ad-blocker": "Firewalls & ad blockers",
    "SuperUser (Root)": "Root tools",
    "App Stores": "App stores",
    "Education/School": "Education",
    "Miscellaneous": "Other apps",
}


def slug(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")


def canonical(url):
    parts = urlsplit(html.unescape(url))
    site = parts.netloc.lower()
    path = unquote(parts.path).rstrip("/")
    if site == "play.google.com":
        package = parse_qs(parts.query).get("id", [""])[0]
        return f"{site}:{package}" if package else site + path
    if site == "github.com" and len(path.split("/")) == 3:
        return site + path.removesuffix(".git").lower()
    return site + path + ("?" + parts.query if parts.query else "")


def heading(line):
    return re.sub(r"^[^A-Za-z0-9]+", "", line.replace("`", "").replace("**", "")).strip()


def parse_primary(markdown):
    group = category = subsection = ""
    rows = {}
    seen_counts = Counter()
    uncategorized = {}
    for line in markdown.splitlines():
        if line.startswith("## "):
            group = heading(line[3:])
            category = subsection = ""
            if group == "Sources":
                break
            continue
        if line.startswith("### "):
            category, subsection = heading(line[4:]), ""
            continue
        if line.startswith("#### "):
            subsection = heading(line[5:])
            continue
        if group in {"Table Of Contents", ""} or not (category or group == "Newly Added Apps!"):
            continue
        match = APP.match(line)
        if not match:
            continue
        tag, name, url = match.groups()
        url = html.unescape(url)
        identity = canonical(url)
        if group == "Newly Added Apps!":
            uncategorized[identity] = (name, url)
            continue
        tags = [label for marker, label in TAG_NAMES.items() if f"`{marker}`" in line]
        name = html.unescape(name.replace("\\", ""))
        normalized = CATEGORY_NAMES.get(category, category)
        if normalized == "Other apps":
            normalized = f"Other {group.lower()} apps"
        found = rows.get(identity)
        metadata = {"category": normalized, "group": group, "subcategory": subsection}
        if found:
            if metadata not in found["classification"]:
                found["classification"].append(metadata)
            continue
        seen_counts[tag or "unclassified"] += 1
        rows[identity] = {
            "name": name, "url": url, "sourceTag": tag, "design": DESIGNS[tag],
            "dynamicColor": tag in {"MDY", "MY", "MD3E"} if tag else None,
            "tags": tags, "classification": [metadata],
            "sources": [SOURCE],
        }
    for identity, (name, url) in uncategorized.items():
        if identity not in rows:
            raise ValueError(f"Newly added app missing from categories: {name} ({url})")
    ids = Counter()
    for identity, app in rows.items():
        candidate = slug(app["name"]) or slug(identity)
        ids[candidate] += 1
        app["id"] = candidate if ids[candidate] == 1 else f"{candidate}-{ids[candidate]}"
    print(f"{len(rows)} apps, by source tag: {dict(seen_counts)}")
    return list(rows.values())


class Links(HTMLParser):
    def __init__(self, document):
        super().__init__()
        self.urls = []
        self.feed(document)

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            url = dict(attrs).get("href", "")
            if url.startswith("https://"):
                self.urls.append(url)


def cross_reference(rows, directory, source_markdown):
    direct = {canonical(app["url"]): app for app in rows}
    names = {}
    for app in rows:
        names.setdefault(slug(app["name"]), []).append(app)
    sections = source_markdown.split("## 🪢 Sources", 1)[-1]
    links = re.findall(r"\((https?://[^\s)]+)\)", sections)
    files = {
        "sysworx.md": "https://github.com/sysworx/Material-You-app-list",
        "naverim.md": "https://github.com/Naverim/Material-You-app-list",
        "aagaming.md": "https://github.com/AAGaming00/Material-You-Apps",
        "chnjohn.md": "https://github.com/CHNJohnHK/Material-You-App-Repository",
    }
    channels = ("popmods", "wstprojects", "wpx", "droidden", "fossdroid", "fossandroid")
    telegram = [url for url in links if urlsplit(url).hostname == "t.me"]
    files.update({f"telegram-{name}.html": url for name, url in zip(channels, telegram)})
    stats = {}
    for filename, source in files.items():
        path = directory / filename
        if not path.exists():
            stats[source] = "Unavailable"
            continue
        document = path.read_text(encoding="utf-8")
        references = re.findall(r"\[([^\]\n]+)\]\(\s*(https?://[^\s)]+)\)", document)
        if filename.endswith(".html"):
            references = [("", url) for url in Links(document).urls]
        matched = set()
        for label, url in references:
            url = html.unescape(url)
            identity = canonical(url)
            app = direct.get(identity)
            # A historical list sometimes uses an app's store URL instead of its repository.
            if not app and label and urlsplit(url).hostname in {"play.google.com", "f-droid.org", "www.f-droid.org"}:
                same_name = names.get(slug(label), [])
                if len(same_name) == 1 and len(slug(label)) > 5:
                    app = same_name[0]
                    if not any(canonical(link) == identity for link in app.setdefault("additionalLinks", [])):
                        app["additionalLinks"].append(url)
            if app:
                if source not in app["sources"]:
                    app["sources"].append(source)
                matched.add(app["id"])
        stats[source] = len(matched)
    print(f"Linked-source corroboration: {stats}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--output", type=Path, default=Path("src/data/material-apps.json"))
    parser.add_argument("--references", type=Path)
    args = parser.parse_args()
    source = args.snapshot.read_text(encoding="utf-8")
    rows = parse_primary(source)
    if args.references:
        cross_reference(rows, args.references, source)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
