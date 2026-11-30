# Native Index MCP

Both integrations read the same Android catalog as the website. Install the one that fits the task, or register both under separate names.

Sign in to Native Index with GitHub or verified email and copy a token from Settings → MCP access. Set these variables in each MCP server's client configuration. For a self-hosted project, copy the project ID and web API key from [the account setup](setup.md).

| Environment variable | Value |
| --- | --- |
| `NATIVE_INDEX_FIREBASE_PROJECT_ID` | Native Index Firebase project ID |
| `NATIVE_INDEX_FIREBASE_API_KEY` | Firebase web API key |
| `NATIVE_INDEX_ACCESS_TOKEN` | Your current account access token |

Treat the access token as a password. It is the short-lived Firebase ID token for your session. Keep it in the client's local environment or secrets settings. If it expires, copy a new token from Settings and reload the connection. The HTTP transport uses the same project ID and key on the server and expects the client to send the access token in the Authorization bearer header.

## Design references

Use Node.js 22.18 or newer and run `npm ci` in a Native Index checkout. Register the read-only server and install the [design reference skill](../skills/native-index-design/SKILL.md).

```sh
codex mcp add native-index -- node /absolute/path/to/native-index/mcp/design.mjs
```

Ask the assistant to find native Android references for a screen or flow, then apply the relevant interaction patterns to your app. Use `search_screens`, `browse_ui_elements`, and `get_flow` to locate references. `get_screen` includes inline images when the local file fits the 2 MiB response limit and provides the original publisher image URL when captured in the catalog. See [Restore publisher media](setup.md#restore-publisher-media) for a fresh clone.

For discovery over Streamable HTTP, run `npm run mcp:http` and use `http://127.0.0.1:4174/mcp`. By default, reference links point at `http://127.0.0.1:4173`. Set `NATIVE_INDEX_SITE_URL` in the server's environment to link to a different instance.

## Contribute apps and screens

Install the [contribution skill](../skills/native-index-contribute/SKILL.md) and register the contribution server using your writable Native Index checkout. Install Python with Pillow for the optional image prep helper.

```sh
codex mcp add native-index-contribute --env NATIVE_INDEX_WORKSPACE=/absolute/path/to/native-index -- node /absolute/path/to/native-index/mcp/contribute.mjs
```

Ask the assistant to contribute a specific app or screen. `open_contribution_form` renders a native form for the app ID when the client supports MCP form elicitation. On a client without form support, the assistant can collect the same details in chat and call the validation and staging tools. The form uses a PNG path in the local workspace and creates a draft. The assistant researches official sources, finds or captures usable app UI, prepares cropped PNGs and component bounds, adds tags, and validates and stages a draft under `.native-index-drafts/`. The assistant uses your GitHub tooling to push a branch and open a pull request when you request submission. The [contribution guide](../CONTRIBUTING.md) covers review and CI.

## Other MCP clients

In the Native Index website, open **Settings → Set up MCP** and choose Codex, Claude Desktop, Cursor, or VS Code. Copy the configuration for the design or contribution server. Use absolute paths and paste a current account token in your client’s private configuration.

Add the corresponding server entry to your MCP client configuration. Use absolute paths and copy the whole requested skill folder into your client's configured skills directory.

```json
{
  "mcpServers": {
    "native-index": {
      "command": "node",
      "args": ["/absolute/path/to/native-index/mcp/design.mjs"]
    },
    "native-index-contribute": {
      "command": "node",
      "args": ["/absolute/path/to/native-index/mcp/contribute.mjs"],
      "env": {
        "NATIVE_INDEX_WORKSPACE": "/absolute/path/to/native-index"
      }
    }
  }
}
```
