# Contributing to Native Index

Help make real Android design easier to find. Small changes are welcome, including a better screen title, a tighter crop, a corrected design tag, or an accessibility fix.

| I want to… | Start here |
| --- | --- |
| Suggest an app, screen, UI element, or flow | [Request a reference](https://github.com/r69shabh/native-index/issues/new?template=request.yml) |
| Correct a design tag, crop, source, or screenshot | [Report a catalog issue](https://github.com/r69shabh/native-index/issues/new?template=catalog.yml) |
| Report a website or IDE integration problem | [Open a bug report](https://github.com/r69shabh/native-index/issues/new?template=bug.yml) |
| Ask a question or discuss a broader idea | [Start a discussion](https://github.com/r69shabh/native-index/discussions) |
| Submit a fix | Fork the repository and open a pull request. |

Search existing issues and the catalog before starting. For security reports, use the [private reporting workflow](SECURITY.md).

## Contribute an app or screenshot

1. **Identify the app.** Provide the official listing or repository and the Android package if available. Reuse an existing catalog ID when adding media to an existing app. For a new app, include its name, category, and a short original description.
2. **Document the style.** Link publisher documentation, a release note, or source code that supports the tag. Use **Material 3 Expressive** when the publisher explicitly identifies it, **Material 3** for documented Material 3, and **Material You** when supported by publisher evidence or verified dynamic-color behavior. Use **Unclassified** if evidence is unclear.
3. **Gather real UI.** Capture the released app on a device or emulator, or use a publisher’s direct UI test render. Submit a tightly framed PNG at least 240 pixels on each side and no larger than 10 MiB or 16 megapixels. Remove personal data by using a clean session with sample content. Store marketing compositions belong in source gallery review.
4. **Record provenance and permission.** Give each screenshot a short state title, source URL, origin, rights holder or credit, and a public link to the license or redistribution permission. Include version, device, theme, and useful tags when known. Review embedded photos or artwork as part of the capture.
5. **Add optional UI element crops.** Define the visible element’s rectangle as `x`, `y`, `width`, and `height`, from the screenshot’s top-left corner. Use fractions of the full image and check that all edges fit within the viewport.

## Prepare and validate a pull request

```sh
git switch -c add/material-files-navigation
npm ci
```

For screenshot submissions, use the [contribution MCP and skill](docs/mcp.md#contribute-apps-and-screens). Clients that support MCP forms can collect details in the IDE. You can also provide the same details in chat, validate the data, and stage the draft. Input images should be within the configured local workspace.

Review the draft, then copy the app manifests into `contributions/apps/` and the approved images into `public/contributed/`. Keep input PNGs and local drafts outside the pull request.

```sh
# Regenerate metadata if you changed contribution manifests or approved media.
npm run contribution:compile
npm run contribution:check
npm test
npm run build
```

Keep the PR focused. Include which checks you ran and a screenshot or reproduction for visual and behavior changes. For a catalog contribution, include source and permission evidence for each asset. CI validates structure and the build. Maintainers review content, rights, design evidence, and crop quality before merging.

For documentation and website changes, use the same PR template and the sections that apply. You can refer to the [maintainer checklist](docs/maintainers.md) to see what reviewers look for.
