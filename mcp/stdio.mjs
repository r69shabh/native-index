import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.mjs';

const server = createServer({
  drafts: process.env.NATIVE_INDEX_ENABLE_DRAFTS === '1',
  workspace: process.env.NATIVE_INDEX_WORKSPACE,
  siteUrl: process.env.NATIVE_INDEX_SITE_URL,
});
await server.connect(new StdioServerTransport());
