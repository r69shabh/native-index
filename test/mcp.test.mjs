import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { compileContributions } from '../scripts/compile-contributions.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));

async function connect(t, env = {}) {
  const client = new Client({ name: 'native-index-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['mcp/stdio.mjs'], cwd: project,
    env: { NATIVE_INDEX_ENABLE_DRAFTS: '0', NATIVE_INDEX_SITE_URL: 'https://index.example.org', ...env },
  });
  t.after(() => client.close());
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

test('discovery over stdio links verified captures, components, and flows', async (t) => {
  const client = await connect(t);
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

test('the contribution transport validates paths, provenance, and staging retries', async (t) => {
  const workspace = await mkdtemp(path.join(os.tmpdir(), 'native-index-test-'));
  const external = await mkdtemp(path.join(os.tmpdir(), 'native-index-external-'));
  t.after(() => Promise.all([workspace, external].map((directory) => rm(directory, { recursive: true, force: true }))));
  const bytes = png();
  await writeFile(path.join(workspace, 'capture.png'), bytes);
  await writeFile(path.join(workspace, 'incomplete.png'), bytes.subarray(0, -12));
  await writeFile(path.join(external, 'outside.png'), bytes);
  await symlink(path.join(external, 'outside.png'), path.join(workspace, 'redirect.png'));
  const client = await connect(t, { NATIVE_INDEX_ENABLE_DRAFTS: '1', NATIVE_INDEX_WORKSPACE: workspace });
  const available = (await client.listTools()).tools.map(({ name }) => name);
  assert(available.includes('stage_submission') && available.includes('validate_submission'));
  const image = {
    file: 'capture.png', title: 'Inventory', source: 'https://publisher.example.org/app', origin: 'device',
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
  assert((await readFile(path.join(first.path, 'public', manifest.screens[0].file))).equals(bytes));

  for (const screens of [
    [{ ...image, file: 'redirect.png' }], [{ ...image, file: 'incomplete.png' }],
    [{ ...image, origin: 'promo' }], [{ ...image, rights: undefined }], [image, image],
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
