# Native Index

An Android design library organized by app category, Material design style, screenshots, and UI elements.

```sh
npm ci
npm run dev -- --port 4173
```

Use Node.js 22.18 or newer. The landing page is at `/`, the catalog is at `/explore`, and individual apps are at `/apps/<id>`. Configure static hosting to serve `index.html` for these client-side routes. `npm run build` checks TypeScript and builds the static site.

## Catalog

The [Material You app list](https://github.com/nyas1/Material-You-app-list) supplies the app entries. [Catalog coverage](docs/catalog-coverage.md) tracks screenshot availability and source issues. The media manifests retain publisher references. A clean checkout includes approved contributed images. The existing development checkout can also contain imported media under `public/catalog/` and `public/catalog-icons/`. See [third-party material](THIRD_PARTY.md) for distribution details. With Pillow installed, `python3 scripts/restore_catalog_screens.py boxlore ilay-for-reddit` can restore matching publisher images for the selected apps. Run `python3 scripts/collect_catalog_icons.py --restore` to restore missing logos from their publisher URLs. Device captures without a publisher download require an existing media copy or a fresh capture.

- `src/data/material-apps.json` contains source classifications and app links.
- `src/data/material-media.json` tracks screenshot provenance, file paths, and recognized store listings.
- `src/data/material-curation.json` stores visually reviewed tags, category refinements, and illustrated flows.
- `src/data/material-icons.json` lists publisher icons.

To refresh, pass the upstream README snapshot to `python3 scripts/import_material_catalog.py <snapshot>`, optionally with `--references <directory>` for linked-list snapshots. The media collection scripts use Python with Pillow and curl. They accept a directory with the F-Droid `index-v1.jar` saved as `fdroid.jar` and the IzzyOnDroid index saved as `izardroid.jar`.

Run `npm run contribution:check`, `npm test`, and `npm run build`. In a checkout with imported assets, run `python3 scripts/audit_catalog_media.py --verify-images` to audit local media files and flow references.

## MCP and contributions

Connect a client using the [MCP setup](docs/mcp.md). Use the [design reference skill](skills/native-index-design/SKILL.md) to inform your Android interface with app screens and component examples. Use the [contribution skill](skills/native-index-contribute/SKILL.md) to prepare new apps and screenshots, and see [Contributing](CONTRIBUTING.md) for the review workflow.

## Accounts and support

[Free-plan setup](docs/setup.md) covers GitHub and email sign-in, MCP access, email verification, and the Buy Me a Coffee link. You can [buy the maintainer a coffee](https://buymeacoffee.com/r69shabh).

## Catalog credits

The directory was seeded from [nyas1’s Material You app list](https://github.com/nyas1/Material-You-app-list). Screen details credit the app publisher and link to the source for each image. Featured source repositories include [Ilay for Reddit](https://github.com/bennybar/LuliReddit), [Metrolist](https://github.com/mostafaalagamy/Metrolist), [Algidy](https://github.com/NhuHuy-79/Algidy), [AirSync](https://github.com/sameerasw/airsync-android), and [Boxlore](https://github.com/boxcreate/boxlore). See [third-party material](THIRD_PARTY.md) for asset and font attribution.
