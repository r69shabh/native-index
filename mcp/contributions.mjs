import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { crc32 } from 'node:zlib';
import { z } from 'zod';
import { designStyles, validRegion } from '../src/catalog-policy.ts';

const slug = z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const credit = z.string().trim().min(2).max(300);
const https = z.string().max(1000).refine((value) => {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
}, 'Use a public HTTPS URL.');
const region = z.object({
  element: z.string().trim().min(2).max(72),
  x: z.number(), y: z.number(), width: z.number(), height: z.number(),
}).strict().refine(validRegion, 'The element crop must stay within the screen and isolate one interface element.');
const newApp = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(400),
  category: z.string().trim().min(2).max(72),
  source: https,
  design: z.enum(designStyles),
  designEvidence: https.optional(),
}).strict();
const screen = z.object({
  title: z.string().trim().min(2).max(120),
  file: z.string().min(1).max(350),
  source: https,
  origin: z.enum(['device', 'publisher-render']),
  theme: z.enum(['Light', 'Dark']).optional(),
  capture: z.object({ device: credit, version: z.string().trim().min(1).max(72).optional() }).strict().optional(),
  rights: z.object({
    basis: z.enum(['rights-holder-permission', 'license', 'contributor-owned']),
    credit,
    evidence: https,
  }).strict(),
  tags: z.array(z.string().trim().min(2).max(48)).max(12).refine((tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length, 'Use distinct screen tags.').optional(),
  regions: z.array(region).max(20).default([]),
}).strict();

export const submissionSchema = z.object({
  appId: slug,
  app: newApp.optional(),
  screens: z.array(screen).max(12).default([]),
}).strict().superRefine((value, context) => {
  if (!value.app && !value.screens.length) context.addIssue({ code: 'custom', path: ['screens'], message: 'Supply a new app or at least one real app screen.' });
  if (value.app?.design === 'Material 3 Expressive' && !value.app.designEvidence) {
    context.addIssue({ code: 'custom', path: ['app', 'designEvidence'], message: 'Verified Expressive classification requires publisher documentation.' });
  }
});

const compiledScreen = screen.extend({ id: z.string().max(117).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), width: z.number().int().positive(), height: z.number().int().positive() });
export const approvedSchema = z.object({
  schemaVersion: z.literal(1), appId: slug, app: newApp.optional(), screens: z.array(compiledScreen).max(12),
}).strict();

const digest = (buffer) => createHash('sha256').update(buffer).digest('hex');
const MAX_BYTES = 10 * 1024 * 1024;

export function pngDimensions(buffer) {
  if (buffer.length < 45 || buffer.length > MAX_BYTES ||
      !buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      buffer.readUInt32BE(8) !== 13 || buffer.toString('ascii', 12, 16) !== 'IHDR') {
    throw Error('Supply a genuine PNG screenshot under 10 MiB.');
  }
  const width = buffer.readUInt32BE(16), height = buffer.readUInt32BE(20);
  if (width < 240 || height < 240 || width * height > 16_000_000) throw Error('Screenshot dimensions must be at least 240 px per side and at most 16 megapixels.');
  let offset = 8;
  let hasImage = false;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const tag = buffer.toString('ascii', offset + 4, offset + 8);
    const payloadEnd = offset + length + 8;
    if (payloadEnd + 4 > buffer.length) break;
    if (crc32(buffer.subarray(offset + 4, payloadEnd)) !== buffer.readUInt32BE(payloadEnd)) throw Error('The PNG contains a damaged chunk.');
    offset = payloadEnd + 4;
    if (tag === 'IDAT' && length > 0) hasImage = true;
    if (tag === 'IEND' && length === 0 && offset === buffer.length && hasImage) return { width, height };
  }
  throw Error('The PNG is incomplete.');
}

function inside(base, candidate) {
  const relative = path.relative(base, candidate);
  return relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

async function loadScreenshot(workspace, file) {
  if (path.isAbsolute(file) || !file.toLowerCase().endsWith('.png')) throw Error('Use a PNG path relative to the configured contribution workspace.');
  const absolute = await realpath(path.resolve(workspace, file));
  if (!inside(workspace, absolute)) throw Error('Screenshot path is outside the contribution workspace.');
  const stat = await lstat(absolute);
  if (!stat.isFile() || stat.size > MAX_BYTES) throw Error('The screenshot must be a regular PNG file under 10 MiB.');
  const bytes = await readFile(absolute);
  return { bytes, ...pngDimensions(bytes) };
}

export async function prepareSubmission(input, { workspace, apps }) {
  const submission = submissionSchema.parse(input);
  const exists = apps.some((app) => app.id === submission.appId);
  if (exists && submission.app) throw Error('Use the existing app ID and submit only its new screens.');
  if (!exists && !submission.app) throw Error('This app ID is new. Include the app metadata.');
  const base = await realpath(workspace);
  const assets = new Map();
  const screens = [];
  const ids = new Set(apps.find((app) => app.id === submission.appId)?.screens.map((screen) => screen.id));
  for (const item of submission.screens) {
    const { bytes, width, height } = await loadScreenshot(base, item.file);
    const id = submission.appId + '-' + digest(bytes).slice(0, 16);
    const relative = `contributed/${submission.appId}/${id}.png`;
    if (ids.has(id) || assets.has(relative)) throw Error('This image already appears in the catalog or this submission.');
    assets.set(relative, bytes);
    screens.push({ ...item, id, file: relative, width, height });
  }
  const manifest = approvedSchema.parse({ schemaVersion: 1, appId: submission.appId, app: submission.app, screens });
  return { manifest, assets, draftId: digest(JSON.stringify(manifest)).slice(0, 20) };
}

export async function stageSubmission(prepared, { workspace }) {
  const drafts = path.join(await realpath(workspace), '.native-index-drafts');
  await mkdir(drafts, { recursive: true, mode: 0o700 });
  if (!(await lstat(drafts)).isDirectory() || await realpath(drafts) !== drafts) throw Error('Use a real local draft directory.');
  const { manifest, assets, draftId } = prepared;
  const destination = path.join(drafts, `${manifest.appId}-${draftId}`);
  const staging = await mkdtemp(path.join(drafts, 'pending-'));
  try {
    const folder = path.join(staging, 'contributions', 'apps', manifest.appId);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, `${draftId}.json`), JSON.stringify(manifest, null, 2) + '\n');
    for (const [relative, bytes] of assets) {
      const file = path.join(staging, 'public', relative);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes);
    }
    try { await rename(staging, destination); }
    catch (error) {
      if (!['EEXIST', 'ENOTEMPTY'].includes(error.code)) throw error;
      const manifestFile = path.join(destination, 'contributions', 'apps', manifest.appId, `${draftId}.json`);
      if (await realpath(manifestFile) !== manifestFile) throw Error('The existing draft uses a redirected path.');
      const existing = await readFile(manifestFile, 'utf8');
      if (JSON.stringify(JSON.parse(existing)) !== JSON.stringify(manifest)) throw Error('A different draft already uses this path.');
      for (const [relative, bytes] of assets) {
        const file = path.join(destination, 'public', relative);
        if (await realpath(file) !== file || !(await readFile(file)).equals(bytes)) throw Error('The existing draft screenshot has changed.');
      }
    }
    return { path: destination, draftId, screens: manifest.screens.length, status: 'staged locally for pull request review' };
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
