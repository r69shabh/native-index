# Contributing to Native Index

Send a pull request to add a native Android app, contribute genuine screens to an existing app, or correct an existing classification. For a correction without a patch, use the catalog correction issue template.

## Gather evidence

- Find the app’s official listing, repository, or publisher page. Search for an existing app ID before proposing a new one. For a new entry, supply its name, original description, category, official URL, and design classification.
- Cite publisher documentation that explicitly identifies Material 3 Expressive when using that label. Use Material You for an app documented as Material You or using its dynamic-color treatment. Use Material 3 when the publisher identifies that design system, and Unclassified when the evidence is unclear.
- Capture the app running on a device or emulator, or provide a publisher’s direct UI test render. Use an unframed PNG of at least 240 pixels per side and under 10 MiB. Remove personal information by capturing a fresh session with sample data. Supply the screen title, source URL, origin, useful search tags, and the credit and public evidence for redistribution. Store artwork belongs in the source gallery review process.
- For UI Elements, annotate the visible bounds of one element as `x`, `y`, `width`, and `height`, using fractions of the full image from its upper-left corner.

## Validate and open a pull request

1. Fork the repository, install Node.js 22, and run `npm ci` in your checkout.
2. Follow [the MCP setup](docs/mcp.md) and install the [contribution skill](skills/native-index-contribute/SKILL.md). Put input images inside the configured workspace so the agent can prepare them. For new captures, supply an app link and the intended screen states. `validate_submission` checks the input and `stage_submission` writes a local draft.
3. Review the draft. Copy its `contributions/apps/` manifests and `public/contributed/` assets into the same paths in your branch. Delete any input PNG copies from the branch before committing.
4. Run `npm run contribution:compile`, then `npm run contribution:check && npm test && npm run build`. Commit the manifests, approved PNGs, and generated `contributions/catalog.json`.
5. Open a pull request and include capture and permission evidence. A maintainer checks the image against the app, verifies rights and design evidence, and reviews component bounds. CI checks the file structure, generated metadata, and website build.

## Maintainer setup on GitHub

Protect the default branch using a ruleset. Require pull requests, one approval, and the `verify` check from Catalog checks. Require resolved conversations and block force pushes and branch deletion. Give write access only to maintainers and use the read-only workflow permissions checked into this project. Configure the rule after GitHub has run the workflow so its check is selectable.
