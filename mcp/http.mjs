import { createServer as createHttpServer } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createServer } from './server.mjs';
import { verifyAccount } from './account.mjs';

const port = Number(process.env.NATIVE_INDEX_MCP_PORT ?? 4174);
if (!Number.isSafeInteger(port) || port < 1024 || port > 65535) throw Error('Set a valid NATIVE_INDEX_MCP_PORT.');
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const listener = createHttpServer(async (request, response) => {
  const host = request.headers.host;
  const origin = request.headers.origin;
  if (!allowedHosts.has(host) || (origin && ![...allowedHosts].some((value) => origin === 'http://' + value))) {
    response.writeHead(403).end();
    return;
  }
  if (request.url !== '/mcp') { response.writeHead(404).end(); return; }
  if (request.method !== 'POST') { response.writeHead(405, { Allow: 'POST' }).end(); return; }
  const bearer = /^Bearer ([^ ]+)$/i.exec(request.headers.authorization ?? '')?.[1];
  if (!bearer || !(await verifyAccount(bearer))) {
    response.writeHead(401, { 'WWW-Authenticate': 'Bearer realm="Native Index"' }).end();
    return;
  }
  const server = createServer({ siteUrl: process.env.NATIVE_INDEX_SITE_URL, authorize: async () => true });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  response.once('close', () => { void server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(request, response);
  } catch {
    if (!response.headersSent) response.writeHead(500).end();
  }
});
listener.listen(port, '127.0.0.1', () => console.error(`Native Index MCP listening at http://127.0.0.1:${port}/mcp`));
