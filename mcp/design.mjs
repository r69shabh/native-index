import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.mjs';

const server = createServer({ siteUrl: process.env.NATIVE_INDEX_SITE_URL });
await server.connect(new StdioServerTransport());
