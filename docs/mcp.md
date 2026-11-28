# Native Index MCP

The MCP server reads the same Android catalog as the website. For a design reference, start with `list_catalog_filters`, find apps or screens, then call `get_screen` for provenance and an optional image. `browse_ui_elements` returns component names and counts, or crop coordinates and full-screen links for a named component. `search_flows` and `get_flow` provide ordered walkthroughs. Image bytes are available when the file exists locally and fits the 2 MiB response limit.

## Connect over stdio

Use Node.js 22.18 or newer and run `npm ci` in the checkout. Register the server in your MCP client using absolute paths.

```json
{
  "mcpServers": {
    "native-index": {
      "command": "node",
      "args": ["/absolute/path/to/native-index/mcp/stdio.mjs"]
    }
  }
}
```

By default, the discovery tools link to `http://127.0.0.1:4173`. Set `NATIVE_INDEX_SITE_URL` in the client’s server environment to link to a different running instance.

## Enable contributions

Add `NATIVE_INDEX_ENABLE_DRAFTS=1` to the local stdio server’s environment. Optionally set `NATIVE_INDEX_WORKSPACE` to an absolute path containing the PNGs and drafts. The default workspace is the checkout. Install the [contribution skill](../skills/native-index-contribute/SKILL.md) in your client’s configured skills directory and restart the client if it caches its tools or skills.

Ask your assistant to contribute an app or screen to Native Index. It will check for an existing entry, gather provenance and permissions, and use `validate_submission` and `stage_submission`. Stage returns a path under `.native-index-drafts/`. The review and publication workflow is in [CONTRIBUTING.md](../CONTRIBUTING.md).

For local discovery over Streamable HTTP, run `npm run mcp:http` and point the client to `http://127.0.0.1:4174/mcp`. This endpoint listens on loopback and exposes discovery tools.
