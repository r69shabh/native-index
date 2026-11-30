# Maintaining Native Index

## Triage and review

Use `catalog` for metadata and media corrections, `request: reference` for capture requests, and `mcp` for IDE integration issues. Add `good first issue` to a small, scoped task with enough context for a new contributor. Use Discussions for open-ended ideas and the Security tab for private reports.

| PR area | Review |
| --- | --- |
| App metadata | Check the official publisher or listing, existing catalog ID, Android package, and design classification evidence. |
| Screens, elements, or flows | Open the screenshot at full size, verify the crop and flow order, and check the recorded source, credit, and redistribution basis for every asset. |
| Website or accessibility | Test the normal route and the affected interaction at desktop and mobile widths. Review both themes when appearance changes. |
| MCP | Verify the relevant tool with and without a verified account and review generated links and contribution drafts. |
| Dependencies | Review the change log and test impact. Merge after the catalog checks and required approval pass. |

## Merge and release

- GitHub’s `Native Index main` ruleset requires a PR, one approval, resolved conversations, and the `verify` check. It blocks force pushes and deletion of the default branch. Keep the workflow job name stable while the check is required.
- Merge a focused change after review and passing checks. If a media PR changes manifests, make sure CI checks the regenerated catalog and that the reviewed image assets are included.
- Before publishing a site build, test a clean checkout, check asset availability and reuse terms, and verify sign-in and reference URLs on the preview host. The [Firebase setup notes](setup.md) describe the free hosting and account configuration.
- Keep the [donation link](https://buymeacoffee.com/r69shabh) consistent in the README, `.github/FUNDING.yml`, and the website Settings screen.
