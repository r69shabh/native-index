<div align="center">
  <img src="public/mark.svg" width="76" height="76" alt="">
  <h1>Native Index</h1>
  <p><strong>A free, open-source reference library for Android design.</strong></p>
  <p>Find real app screens, walkthroughs, and UI components across Material You, Material 3, and Material 3 Expressive.</p>
  <p>
    <a href="https://github.com/r69shabh/native-index/actions/workflows/ci.yml"><img alt="Catalog checks" src="https://github.com/r69shabh/native-index/actions/workflows/ci.yml/badge.svg?branch=main"></a>
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-563286"></a>
    <a href="docs/mcp.md"><img alt="IDE integration via MCP" src="https://img.shields.io/badge/IDE-MCP-245e59"></a>
    <a href="https://buymeacoffee.com/r69shabh"><img alt="Buy Me a Coffee" src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&amp;logoColor=111111"></a>
  </p>
  <p>
    <a href="docs/catalog-coverage.md">Catalog coverage</a> ·
    <a href="docs/mcp.md">Connect your IDE</a> ·
    <a href="CONTRIBUTING.md">Contribute</a> ·
    <a href="https://github.com/r69shabh/native-index/discussions">Discussions</a>
  </p>
</div>

## Explore the library

- **Apps and screens** — browse reviewed Android UI by design family, app category, and screen theme. Each reference links to its source.
- **Flows** — step through illustrated app tasks such as finding a file, adding an item, or opening a device action.
- **UI elements** — compare crops of drawers, dialogs, toolbars, and other components, then open the full screen for context.
- **Source galleries** — see clearly labeled publisher previews and images still awaiting review.

## Run locally

Use Node.js **22.18 or newer** and npm.

```sh
git clone https://github.com/r69shabh/native-index.git
cd native-index
npm ci
npm run dev -- --port 4173
```

The app runs at [localhost:4173](http://127.0.0.1:4173/) with the library at [/explore](http://127.0.0.1:4173/explore). **Browsing works without an account.** For sign-in and IDE access, follow the [free Firebase setup](docs/setup.md).

A fresh clone contains catalog metadata and approved contributed assets. To restore matching publisher images for selected apps, install [Pillow](https://pillow.readthedocs.io/en/stable/installation/basic-installation.html) and run `python3 scripts/restore_catalog_screens.py boxlore ilay-for-reddit`. To restore publisher logos, run `python3 scripts/collect_catalog_icons.py --restore`. Local device captures require their original files or a fresh capture. The [media and attribution notes](THIRD_PARTY.md) explain what can be distributed.

## Use Native Index in an IDE

| Integration | What it does |
| --- | --- |
| [Design reference MCP](docs/mcp.md#design-references) | Finds an app, screen, component crop, or flow and returns its source and reference link. |
| [Contribution MCP](docs/mcp.md#contribute-apps-and-screens) | Collects app and screenshot details, checks the contribution, and stages a draft for GitHub review. |

Both integrations use a verified Native Index account. The [MCP guide](docs/mcp.md) includes Codex setup and links to the two installable skills.

## Contribute

You can [request a reference](https://github.com/r69shabh/native-index/issues/new?template=request.yml), [correct a catalog entry](https://github.com/r69shabh/native-index/issues/new?template=catalog.yml), [report a website or MCP bug](https://github.com/r69shabh/native-index/issues/new?template=bug.yml), or open a pull request for a change you can make. A labeled screenshot with a clear source is a useful first contribution.

Read the [contribution guide](CONTRIBUTING.md) for a checklist and the [maintainer guide](docs/maintainers.md) for review and release details. See our [Code of Conduct](CODE_OF_CONDUCT.md) and [security reporting policy](SECURITY.md).

## Credits and license

[nyas1’s Material You app list](https://github.com/nyas1/Material-You-app-list) seeded the directory. References credit their publishers and contributors, including images sourced through F-Droid, IzzyOnDroid, and upstream repositories. Native Index software is [MIT licensed](LICENSE). App interfaces, screenshots, logos, and fonts are covered by their [individual terms](THIRD_PARTY.md).

If the library helps your work, [buy Rishabh a coffee](https://buymeacoffee.com/r69shabh).
