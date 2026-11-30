import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { createServer } from '../mcp/server.mjs';
import { accountVerifier } from '../mcp/account.mjs';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { compileContributions } from '../scripts/compile-contributions.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));

async function connectProcess(t, entry, env = {}) {
  const client = new Client({ name: 'native-index-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: [entry], cwd: project,
    env: { NATIVE_INDEX_ENABLE_DRAFTS: '0', NATIVE_INDEX_SITE_URL: 'https://index.example.org', ...env },
  });
  t.after(() => client.close());
  await client.connect(transport);
  return client;
}

async function connect(t, { drafts = false, workspace, form, authorize = async () => true } = {}) {
  const client = new Client({ name: 'native-index-test', version: '1.0.0' }, {
    capabilities: form ? { elicitation: { form: {} } } : {},
  });
  if (form) client.setRequestHandler(ElicitRequestSchema, form);
  const [transport, peer] = InMemoryTransport.createLinkedPair();
  const server = createServer({ drafts, workspace, authorize, siteUrl: 'https://index.example.org' });
  t.after(async () => { await client.close(); await server.close(); });
  await server.connect(peer);
  await client.connect(transport);
  return client;
}

async function call(client, name, args = {}) {
  const response = await client.callTool({ name, arguments: args });
  assert(!response.isError, JSON.stringify(response.content));
  return response;
}

function png() {
  function chunk(type, bytes) {
    const tag = Buffer.from(type);
    const result = Buffer.alloc(bytes.length + 12);
    result.writeUInt32BE(bytes.length);
    tag.copy(result, 4);
    bytes.copy(result, 8);
    result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4);
    return result;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(240);
  header.writeUInt32BE(300, 4);
  header[8] = 8;
  header[9] = 2;
  const rows = Buffer.alloc((240 * 3 + 1) * 300);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

test('authenticated discovery links verified captures, components, and flows', async (t) => {
  const client = await connect(t);
  assert.equal(client.getServerVersion().name, 'native-index');
  const { tools } = await client.listTools();
  assert(!tools.some(({ name }) => ['stage_submission', 'validate_submission'].includes(name)));
  const filters = (await call(client, 'list_catalog_filters')).structuredContent;
  assert(filters.designStyles.includes('Material You'));
  assert(filters.designStyles.includes('Material 3 Expressive'));
  assert.equal((await call(client, 'contribution_requirements')).structuredContent.stagingEnabled, false);

  const ranked = (await call(client, 'search_apps', { limit: 5 })).structuredContent;
  assert(ranked.results.every((app) => app.verifiedScreens > 0));
  const blockit = (await call(client, 'get_app', { appId: 'blockit' })).structuredContent;
  assert.equal(blockit.verifiedScreens, 0);
  assert(blockit.sourceImages > 0);
  assert.equal((await call(client, 'search_screens', { appId: 'blockit' })).structuredContent.total, 0);
  const expressive = (await call(client, 'search_apps', { design: 'Material 3 Expressive' })).structuredContent;
  assert(!expressive.results.some(({ id }) => id === 'blockit' || id === 'boxlore'));

  const boxlore = (await call(client, 'get_app', { appId: 'boxlore' })).structuredContent;
  assert(boxlore.screens.every(({ origin }) => origin === 'publisher UI test render'));
  assert.equal(new URL(boxlore.screens[0].asset.publisherImageUrl).protocol, 'https:');
  const result = await call(client, 'get_screen', { screenId: boxlore.screens[0].id, includeImage: true });
  assert.equal(result.structuredContent.url, 'https://index.example.org/apps/boxlore?screen=' + boxlore.screens[0].id);
  if (existsSync(path.join(project, 'public/catalog/boxlore'))) {
    assert(result.content.some(({ type }) => type === 'image'));
    const resource = await client.readResource({ uri: result.structuredContent.asset.resourceUri });
    assert(resource.contents[0].blob);
  }

  const crops = (await call(client, 'browse_ui_elements', { element: 'Floating toolbar' })).structuredContent;
  assert(crops.total > 0);
  assert(crops.results.every(({ crop, url }) => crop.element === 'Floating toolbar' && crop.width * crop.height < 0.75 && new URL(url).searchParams.has('focus')));
  const flows = (await call(client, 'search_flows')).structuredContent;
  assert(flows.total > 0);
  const flow = (await call(client, 'get_flow', { flowId: flows.results[0].id })).structuredContent;
  assert(flow.steps.length > 1 && flow.steps.every(({ url, source }) => url && source));
});

test('authenticated contribution validates paths, provenance, and staging retries', async (t) => {
  const workspace = await mkdtemp(path.join(os.tmpdir(), 'native-index-test-'));
  const external = await mkdtemp(path.join(os.tmpdir(), 'native-index-external-'));
  t.after(() => Promise.all([workspace, external].map((directory) => rm(directory, { recursive: true, force: true }))));
  const bytes = png();
  await writeFile(path.join(workspace, 'capture.png'), bytes);
  await writeFile(path.join(workspace, 'incomplete.png'), bytes.subarray(0, -12));
  await writeFile(path.join(external, 'outside.png'), bytes);
  await symlink(path.join(external, 'outside.png'), path.join(workspace, 'redirect.png'));
  const client = await connect(t, { drafts: true, workspace });
  assert.equal(client.getServerVersion().name, 'native-index-contribute');
  const fallback = (await call(client, 'open_contribution_form', { appId: 'algidy' })).structuredContent;
  assert.equal(fallback.status, 'form unavailable');
  const available = (await client.listTools()).tools.map(({ name }) => name);
  assert(available.includes('stage_submission') && available.includes('validate_submission'));
  const image = {
    file: 'capture.png', title: 'Inventory', tags: ['Empty state'], source: 'https://publisher.example.org/app', origin: 'device',
    rights: { basis: 'contributor-owned', credit: 'Example publisher', evidence: 'https://publisher.example.org/permission' },
    regions: [{ element: 'Top app bar', x: 0, y: 0.05, width: 1, height: 0.12 }],
  };
  const submission = { appId: 'algidy', screens: [image] };
  assert((await call(client, 'validate_submission', { submission })).structuredContent.valid);
  const first = (await call(client, 'stage_submission', { submission })).structuredContent;
  const second = (await call(client, 'stage_submission', { submission })).structuredContent;
  assert.deepEqual(first, second);
  const manifest = JSON.parse(await readFile(path.join(first.path, 'contributions/apps/algidy', first.draftId + '.json'), 'utf8'));
  assert.equal(manifest.screens[0].height, 300);
  assert.deepEqual(manifest.screens[0].tags, ['Empty state']);
  assert((await readFile(path.join(first.path, 'public', manifest.screens[0].file))).equals(bytes));

  for (const screens of [
    [{ ...image, file: 'redirect.png' }], [{ ...image, file: 'incomplete.png' }],
    [{ ...image, tags: ['Empty state', 'empty state'] }], [{ ...image, origin: 'promo' }], [{ ...image, rights: undefined }], [image, image],
    [{ ...image, regions: [{ ...image.regions[0], x: 1 }] }],
  ]) assert((await client.callTool({ name: 'validate_submission', arguments: { submission: { ...submission, screens } } })).isError);
  const app = { name: 'Test app', description: 'A verified test description.', source: image.source, category: 'Tools', design: 'Material 3 Expressive' };
  const newApp = { appId: 'native-index-test-entry', app, screens: [] };
  assert((await client.callTool({ name: 'validate_submission', arguments: { submission: newApp } })).isError);
  const accepted = { ...newApp, app: { ...app, designEvidence: image.source } };
  const added = (await call(client, 'stage_submission', { submission: accepted })).structuredContent;
  for (const draft of [first, added]) {
    await cp(path.join(draft.path, 'contributions'), path.join(workspace, 'contributions'), { recursive: true });
  }
  await cp(path.join(first.path, 'public'), path.join(workspace, 'public'), { recursive: true });
  assert.equal(await compileContributions({ root: workspace }), 2);
  assert.equal(await compileContributions({ root: workspace, check: true }), 2);
  const compiled = JSON.parse(await readFile(path.join(workspace, 'contributions/catalog.json'), 'utf8'));
  assert.deepEqual(compiled.map(({ appId }) => appId), ['algidy', 'native-index-test-entry']);
  await writeFile(path.join(workspace, 'contributions/catalog.json'), '[]');
  await assert.rejects(compileContributions({ root: workspace, check: true }), /stale/);
  await writeFile(path.join(workspace, 'public', manifest.screens[0].file), bytes.subarray(0, -1));
  await assert.rejects(compileContributions({ root: workspace }), /incomplete/);
});

test('both actual stdio entry points deny all catalog access without a verified account', async (t) => {
  for (const [entry, drafts] of [['mcp/design.mjs', false], ['mcp/contribute.mjs', true]]) {
    const client = await connectProcess(t, entry, { NATIVE_INDEX_ENABLE_DRAFTS: '1', NATIVE_INDEX_ACCESS_TOKEN: '' });
    const { tools } = await client.listTools();
    assert.equal(tools.some(({ name }) => name === 'stage_submission'), drafts);
    assert.equal((await client.callTool({ name: 'list_catalog_filters', arguments: {} })).isError, true);
    await assert.rejects(client.readResource({ uri: 'native-index://screens/algidy-b2ac75cb9bd9b76f' }), /Sign in/);
  }
});

test('Firebase verification binds the token to the project and checks the current account', async () => {
  const projectId = 'native-index-test';
  const makeToken = (provider = 'github.com', claims = {}) => [
    'header',
    Buffer.from(JSON.stringify({
      aud: projectId, iss: 'https://securetoken.google.com/' + projectId,
      sub: 'account', exp: Math.floor(Date.now() / 1000) + 3600, firebase: { sign_in_provider: provider }, ...claims,
    })).toString('base64url'),
    'signature',
  ].join('.');
  let account = { localId: 'account' };
  let requests = 0;
  const verify = accountVerifier({
    projectId, key: 'web-key',
    fetchUser: async (url, options) => {
      requests++;
      assert.equal(url.href, 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=web-key');
      assert.equal(options.method, 'POST');
      assert.match(JSON.parse(options.body).idToken, /^header\..+\.signature$/);
      assert.equal(options.redirect, 'error');
      return account ? Response.json({ users: [account] }) : new Response(null, { status: 401 });
    },
  });
  assert(await verify(makeToken()));
  assert(!await verify(makeToken('google.com')));
  assert(!await verify(makeToken('github.com', { aud: 'another-project' })));
  assert(!await verify(makeToken('github.com', { exp: 0 })));
  assert(!await verify(undefined));
  assert.equal(requests, 1);
  assert(!await verify(makeToken('password')));
  account.emailVerified = true;
  assert(await verify(makeToken('password')));
  account.disabled = true;
  assert(!await verify(makeToken()));
  account = undefined;
  assert(!await verify(makeToken()));
});

test('a capable IDE receives a contribution form and can accept or decline it', async (t) => {
  const workspace = await mkdtemp(path.join(os.tmpdir(), 'native-index-form-'));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await writeFile(path.join(workspace, 'actual.png'), png());
  let decision = 'decline';
  let authorized = true;
  let shown = 0;
  const client = await connect(t, { drafts: true, workspace, authorize: async () => authorized, form: async ({ params }) => {
    shown++;
    assert.equal(params.mode, 'form');
    assert(params.requestedSchema.required.includes('rightsEvidence'));
    if (decision === 'decline') return { action: 'decline' };
    return { action: 'accept', content: {
      screenFile: 'actual.png', title: 'Library', screenSource: 'https://publisher.example.org/app',
      origin: 'device', credit: 'Publisher', rightsBasis: 'license',
      rightsEvidence: 'https://publisher.example.org/rights', tags: 'Library, Empty state',
    }};
  } });
  const request = { name: 'open_contribution_form', arguments: { appId: 'algidy' } };
  assert.equal((await client.callTool(request)).structuredContent.status, 'decline');
  decision = 'accept';
  const draft = (await client.callTool(request)).structuredContent;
  assert.equal(draft.screens, 1);
  assert.equal(shown, 2);
  authorized = false;
  assert((await client.callTool(request)).isError);
  assert.equal(shown, 2);
});
