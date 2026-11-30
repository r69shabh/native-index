---
name: native-index-design
description: Research and apply native Android design references from the read-only Native Index MCP. Use when designing, implementing, or critiquing an Android screen, flow, or UI component using real app examples, including Material 3 Expressive and Material You.
---

# Design with Native Index

Sign in on the website and configure your access token from Settings. Use the read-only `native-index` MCP server. If the tools are missing, follow the [MCP setup](https://github.com/r69shabh/native-index/blob/main/docs/mcp.md).

- Turn the brief into a few searches by user task, screen state, or component. Use `list_catalog_filters` to resolve catalog vocabulary. Search screens for states, use `browse_ui_elements` for component crops, and read `get_flow` when the sequence of states matters. Use the Material 3 Expressive filter only when that distinction matters to the brief.
- Call `get_screen` with `includeImage: true` for the most relevant results. If image bytes are unavailable, open the publisher image or source from the result and verify the screen before describing any visual detail. Use the normalized crop coordinates to locate a component in its full-screen context. State when a result comes from a publisher UI test render.
- Compare the examples against the brief, including layout, navigation, hierarchy, and the states the user needs. Translate useful patterns into the project's existing components and visual language. Cite the examples that informed the design. Build or critique the requested interface as appropriate to the task.
