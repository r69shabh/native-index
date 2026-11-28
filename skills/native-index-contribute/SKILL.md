---
name: native-index-contribute
description: Prepare, validate, and submit a Native Index catalog contribution for a native Android app or genuine in-app screenshots. Use when the user wants to add, update, or publish an app or screen in Native Index, including component annotations and publisher attribution.
---

# Contribute to Native Index

1. Call the Native Index MCP tool `contribution_requirements` and search for the app with `search_apps`. Use the existing app ID when it matches. For a new entry, gather the official app link, name, category, brief original description, and design style. Use Material 3 Expressive only with explicit publisher evidence.
2. Gather the app running on a device or emulator, a user-provided capture, or an official UI test render. Check that the PNG depicts the app UI, contains no sensitive data, and includes no marketing mockup. Never invent a capture, permission, or attribution. Use public evidence for permission to redistribute the specific image. Ask the user for only the facts, permissions, or raw files you could not establish.
3. Optionally record theme and element regions. Use fractions of the full screen measured from its upper-left corner. Each region should show a single identifiable component.
4. Call `validate_submission` with the app and relative PNG paths. Resolve validation errors. Call `stage_submission` and show the user the app, assets, and returned draft path.
5. Read the repository’s `CONTRIBUTING.md`. Promote the staged files into the contribution and public directories, run the compile, check, test, and build commands, and review the resulting diff. Open a GitHub pull request only when the user authorizes external submission. Report the PR link or the remaining blocker. Maintainers review the submission before it appears in the catalog.
