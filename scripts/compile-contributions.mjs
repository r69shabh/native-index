import { createHash } from 'node:crypto';
import { lstat, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { approvedSchema, pngDimensions } from '../mcp/contributions.mjs';
import indexedApps from '../src/data/material-apps.json' with { type: 'json' };
import indexedMedia from '../src/data/material-media.json' with { type: 'json' };

const entriesAt = async (directory) => (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const hash = (content) => createHash('sha256').update(content).digest('hex');

export async function compileContributions({ root, check = false }) {
  root = await realpath(root);
  const manifestRoot = path.join(root, 'contributions/apps');
  const knownApps = new Set(indexedApps.map(({ id }) => id));
  const knownScreens = new Set(Object.values(indexedMedia).flatMap(({ screens }) => screens.map(({ id }) => id)));
  const output = path.join(root, 'contributions/catalog.json');
  const entries = [];

  for (const directory of await entriesAt(manifestRoot).catch((error) => error.code === 'ENOENT' ? [] : Promise.reject(error))) {
    if (!directory.isDirectory() || !validSlug.test(directory.name)) throw Error('Invalid contribution directory: ' + directory.name);
    for (const file of await entriesAt(path.join(manifestRoot, directory.name))) {
      if (!file.isFile() || !/^[0-9a-f]{20}\.json$/.test(file.name)) throw Error('Invalid contribution manifest: ' + file.name);
      const entry = approvedSchema.parse(JSON.parse(await readFile(path.join(manifestRoot, directory.name, file.name), 'utf8')));
      if (entry.appId !== directory.name || file.name !== hash(JSON.stringify(entry)).slice(0, 20) + '.json') {
        throw Error('Manifest app ID or content fingerprint does not match ' + file.name);
      }
      entries.push(entry);
    }
  }

  for (const { appId, app } of entries) {
    if (!app) continue;
    if (knownApps.has(appId)) throw Error('Duplicate app ID: ' + appId);
    if (app.design === 'Material 3 Expressive' && !app.designEvidence) throw Error('Missing publisher design evidence: ' + appId);
    knownApps.add(appId);
  }

  for (const { appId, screens } of entries) {
    if (!knownApps.has(appId)) throw Error('Unknown app ID: ' + appId);
    const publicRoot = path.join(root, 'public');
    for (const screen of screens) {
      const expected = `contributed/${appId}/${screen.id}.png`;
      if (screen.file !== expected || knownScreens.has(screen.id)) throw Error('Invalid or duplicate screenshot: ' + screen.id);
      const file = path.join(publicRoot, expected);
      const stat = await lstat(file);
      if (!stat.isFile() || stat.size > 10 * 1024 * 1024 || await realpath(file) !== file) {
        throw Error('Screenshot must be a regular, in-repository PNG under 10 MiB: ' + screen.id);
      }
      const bytes = await readFile(file);
      const size = pngDimensions(bytes);
      if (size.width !== screen.width || size.height !== screen.height ||
          screen.id !== appId + '-' + hash(bytes).slice(0, 16)) throw Error('Screenshot bytes do not match the manifest: ' + screen.id);
      knownScreens.add(screen.id);
    }
  }

  // Load app metadata before later screenshots for the same app.
  entries.sort((first, second) => first.appId.localeCompare(second.appId) || Number(Boolean(second.app)) - Number(Boolean(first.app)));
  const serialized = JSON.stringify(entries, null, 2) + '\n';
  if (check) {
    if (await readFile(output, 'utf8') !== serialized) throw Error('Compiled catalog is stale. Run npm run contribution:compile.');
  } else {
    await writeFile(output, serialized);
  }
  return entries.length;
}

const script = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === script) {
  const count = await compileContributions({
    root: path.resolve(path.dirname(script), '..'),
    check: process.argv.includes('--check'),
  });
  console.log(`Validated ${count} contribution manifests.`);
}
