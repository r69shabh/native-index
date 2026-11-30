import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { verifyAccount } from './account.mjs';
import { contributionForm } from './contribution-form.mjs';
import { catalog, categories, designStyles, matches } from '../src/catalog.ts';
import { prepareSubmission, stageSubmission, submissionSchema } from './contributions.mjs';

const assets = new URL('../public/', import.meta.url);
const project = fileURLToPath(new URL('../', import.meta.url));
const appById = new Map(catalog.map((app) => [app.id, app]));
const screenList = catalog.flatMap((app) => app.screens.map((screen) => ({ app, screen })));
const screenById = new Map(screenList.map((entry) => [entry.screen.id, entry]));
const flowList = catalog.flatMap((app) => app.flows.map((flow) => ({ app, flow })));
const flowById = new Map(flowList.map((entry) => [entry.flow.id, entry]));
const regionList = screenList.flatMap(({ app, screen }) => (screen.regions ?? []).map((region) => ({ app, screen, region })));

const query = z.string().trim().max(180).optional();
const category = z.string().trim().max(100).optional();
const design = z.enum(designStyles).optional();
const id = z.string().max(150).regex(/^[a-z0-9-]+$/);
const paging = { page: z.number().int().min(1).max(10000).default(1), limit: z.number().int().min(1).max(24).default(10) };
const readOnly = { readOnlyHint: true, openWorldHint: false };
function paginate(values, { page, limit }) {
  return { total: values.length, page, limit, hasMore: page * limit < values.length, results: values.slice((page - 1) * limit, page * limit) };
}

function reply(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data };
}
function errorReply(error) {
  return { isError: true, content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }] };
}

function categoryMatches(app, category) {
  return !category || [app.category, ...(app.classifications ?? []).map(({ category }) => category)].some((value) => value.toLowerCase() === category.toLowerCase());
}
function categoryInfo(app) {
  return { id: app.id, name: app.name, category: app.category, design: app.design, verifiedScreens: app.screens.length, sourceImages: app.gallery?.length ?? 0 };
}
function screenInfo(app, screen) {
  const origins = {
    'publisher-render': 'publisher UI test render',
    'publisher-screenshot': 'visually reviewed publisher screenshot',
    emulator: 'emulator capture',
    device: 'device capture',
  };
  return {
    id: screen.id, appId: app.id, appName: app.name, title: screen.title, design: app.design, theme: screen.theme, elements: screen.elements,
    tags: screen.tags ?? [], regions: screen.regions ?? [], origin: origins[screen.origin] ?? 'reviewed app capture',
    viewport: screen.frame === 'rounded-device' ? { cornerRadiusX: 0.116, cornerRadiusY: 0.052 } : undefined,
    source: screen.source, capture: screen.capture, rights: screen.rights,
    asset: screen.media.kind === 'image' ? { width: screen.media.width, height: screen.media.height, resourceUri: `native-index://screens/${screen.id}`, publisherImageUrl: screen.publisherImage } : undefined,
  };
}
function flowInfo(app, flow) {
  return { id: flow.id, title: flow.title, description: flow.description, appId: app.id, appName: app.name, design: app.design, steps: flow.steps, basis: 'illustrated walkthrough using verified app screens' };
}

async function imageContent(screen) {
  if (screen.media.kind !== 'image' || !/^\/(catalog|contributed)\/[a-z0-9/-]+\.(webp|png)$/i.test(screen.media.src)) return undefined;
  const file = new URL(screen.media.src.substring(1), assets);
  const size = await stat(file).catch(() => undefined);
  if (!size?.isFile() || size.size > 2 * 1024 * 1024) return undefined;
  const bytes = await readFile(file);
  return { type: 'image', data: bytes.toString('base64'), mimeType: file.pathname.endsWith('.png') ? 'image/png' : 'image/webp' };
}

export function createServer({ drafts = false, workspace = project, siteUrl = 'http://127.0.0.1:4173', authorize = verifyAccount } = {}) {
  const server = new McpServer({ name: drafts ? 'native-index-contribute' : 'native-index', version: '0.1.0' }, {
    instructions: drafts
      ? 'Research Android apps and prepare reproducible catalog contributions. Use contribution_requirements, validate_submission, and stage_submission. Staged drafts can be submitted for GitHub review.'
      : 'Find verified Android app screens, annotated components, and illustrated flows to inform native interface design. Inspect images and provenance, then adapt relevant patterns to the design brief. Identify publisher test renders when citing references.',
  });
  const signIn = new URL('/settings', siteUrl).href;
  const denied = () => `Sign in to Native Index and copy a current MCP access token in Settings. ${signIn}`;
  const register = (name, config, handler) => server.registerTool(name, config, async (...args) =>
    await authorize() ? handler(...args) : errorReply(denied()));
  const appLink = (app) => new URL('/apps/' + app.id, siteUrl).href;
  const screenLink = (app, screen, focus) => {
    const link = new URL(appLink(app));
    link.searchParams.set('screen', screen.id);
    if (focus) link.searchParams.set('focus', focus);
    return link.href;
  };

  register('list_catalog_filters', {
    description: 'List Android categories, design families, component names, and coverage for verified screens and flows.',
    annotations: readOnly,
  }, async () => reply({
    platform: 'android', categories, designStyles, elements: [...new Set(regionList.map(({ region }) => region.element))].sort(),
    totals: { apps: catalog.length, appsWithScreens: catalog.filter((app) => app.screens.length).length, screens: screenList.length, flows: flowList.length },
  }));

  register('search_apps', {
    description: 'Find Android apps by name, category, design family, package, or tags. Apps with verified screens rank first.',
    inputSchema: { query, category, design, verifiedOnly: z.boolean().default(false), ...paging },
    annotations: readOnly,
  }, async ({ query = '', category, design, verifiedOnly, ...pagination }) => {
    const results = catalog.filter((app) => (!design || app.design === design) && categoryMatches(app, category) &&
      (!verifiedOnly || app.screens.length > 0) && matches(query, app.name, app.category, app.package ?? '', app.description, app.design, ...(app.tags ?? [])))
      .map((app) => ({ ...categoryInfo(app), url: appLink(app), source: app.source }));
    return reply(paginate(results, pagination));
  });

  register('get_app', {
    description: 'Read one app’s design evidence, verified screens, flow index, and source gallery counts.',
    inputSchema: { appId: id }, annotations: readOnly,
  }, async ({ appId }) => {
    const app = appById.get(appId);
    if (!app) return errorReply('App not found. Search by app name first.');
    return reply({
      ...categoryInfo(app), url: appLink(app), description: app.description, source: app.source, designEvidence: app.evidence,
      evidenceSource: app.designSource ?? app.catalogSources?.[0], dynamicColor: app.dynamicColor,
      screens: app.screens.map((screen) => ({ ...screenInfo(app, screen), url: screenLink(app, screen) })),
      flows: app.flows.map((flow) => ({ id: flow.id, title: flow.title, steps: flow.steps.length })),
    });
  });

  register('search_screens', {
    description: 'Find verified in-app captures by app, screen title, design family, theme, visible UI element, or screen tag. Store galleries are excluded.',
    inputSchema: { query, category, design, appId: id.optional(), theme: z.enum(['Light', 'Dark']).optional(), element: z.string().max(72).optional(), ...paging },
    annotations: readOnly,
  }, async ({ query = '', category, design, appId, theme, element, ...pagination }) => {
    const found = screenList.filter(({ app, screen }) => (!appId || app.id === appId) && (!design || app.design === design) &&
      categoryMatches(app, category) && (!theme || screen.theme === theme) &&
      (!element || screen.elements.some((value) => value.toLowerCase() === element.toLowerCase())) &&
      matches(query, app.name, screen.title, ...screen.elements, ...(screen.tags ?? [])));
    return reply(paginate(found.map(({ app, screen }) => ({ ...screenInfo(app, screen), url: screenLink(app, screen) })), pagination));
  });

  register('get_screen', {
    description: 'Return a verified screen, provenance, crop metadata, and an optional inline local image preview.',
    inputSchema: { screenId: id, includeImage: z.boolean().default(false) }, annotations: readOnly,
  }, async ({ screenId, includeImage }) => {
    const found = screenById.get(screenId);
    if (!found) return errorReply('Verified screen not found.');
    const { app, screen } = found;
    const content = includeImage ? await imageContent(screen) : undefined;
    const result = reply({ ...screenInfo(app, screen), url: screenLink(app, screen), imageIncluded: Boolean(content) });
    if (content) result.content.push(content);
    return result;
  });

  register('browse_ui_elements', {
    description: 'Discover interface elements. With a component name, return its annotated crops and links to the full screens.',
    inputSchema: { element: z.string().trim().max(72).optional(), query, design, ...paging }, annotations: readOnly,
  }, async ({ element, query = '', design, ...pagination }) => {
    const found = regionList.filter(({ app, screen, region }) => (!design || app.design === design) &&
      (!element || region.element.toLowerCase() === element.toLowerCase()) && matches(query, region.element, app.name, screen.title));
    if (element) return reply(paginate(found.map(({ app, screen, region }) => ({
      ...screenInfo(app, screen), crop: region, url: screenLink(app, screen, region.element),
    })), pagination));
    const grouped = new Map();
    for (const { region } of found) grouped.set(region.element, (grouped.get(region.element) ?? 0) + 1);
    return reply(paginate([...grouped].sort(([a], [b]) => a.localeCompare(b)).map(([name, examples]) => ({ name, examples })), pagination));
  });

  register('search_flows', {
    description: 'Search the catalog’s illustrated Android walkthroughs.',
    inputSchema: { query, appId: id.optional(), design, ...paging }, annotations: readOnly,
  }, async ({ query = '', appId, design, ...pagination }) => reply(paginate(
    flowList.filter(({ app, flow }) => (!appId || app.id === appId) && (!design || app.design === design) && matches(query, app.name, flow.title, flow.description))
      .map(({ app, flow }) => flowInfo(app, flow)), pagination,
  )));

  register('get_flow', {
    description: 'Read a walkthrough in step order, with source links to the verified screens in context.',
    inputSchema: { flowId: id }, annotations: readOnly,
  }, async ({ flowId }) => {
    const found = flowById.get(flowId);
    if (!found) return errorReply('Walkthrough not found.');
    const { app, flow } = found;
    return reply({
      ...flowInfo(app, flow), steps: flow.steps.map((step) => {
        const { screen } = screenById.get(step.screenId);
        return { ...step, title: screen.title, url: screenLink(app, screen), source: screen.source };
      }),
    });
  });

  server.registerResource('Verified screen image', new ResourceTemplate('native-index://screens/{screenId}', { list: undefined }),
    { description: 'Locally available image bytes for a verified Android screen.' },
    async (uri, { screenId }) => {
      if (!await authorize()) throw Error(denied());
      const screen = screenById.get(screenId)?.screen;
      const asset = screen && await imageContent(screen);
      if (!asset) throw Error('Verified image bytes are unavailable in this checkout. Use get_screen for provenance.');
      return { contents: [{ uri: uri.href, mimeType: asset.mimeType, blob: asset.data }] };
    });

  register('contribution_requirements', {
    description: 'Explain how to submit a new app or verified screen to the open-source catalog.',
    annotations: readOnly,
  }, async () => reply({
    workflow: 'Gather publisher facts and screenshot permissions, validate and stage a local draft, then open a reviewed GitHub pull request.',
    existingApp: 'Search for the existing app ID and submit screens without repeating app metadata.',
    newApp: ['App ID', 'Name', 'Brief original description', 'Category', 'Publisher URL', 'Design style', 'Publisher evidence for Material 3 Expressive'],
    screenshot: ['Unframed PNG', 'Title', 'Source URL', 'Device or publisher UI test render', 'Credit and rights evidence', 'Optional version, device, theme, screen tags, and element crops'],
    crop: 'Use normalized x, y, width, and height based on the full image. Annotate one visible element.',
    stagingEnabled: drafts, schema: z.toJSONSchema(submissionSchema, { io: 'input' }),
  }));

  if (drafts) {
    register('open_contribution_form', {
      description: 'Open a native IDE form to review and stage one app or screenshot contribution. Use the catalog app ID.',
      inputSchema: { appId: id }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, async ({ appId }, context) => {
      try {
        const form = await contributionForm(server.server, appId, appById.has(appId), { signal: context.signal, relatedRequestId: context.requestId });
        if (!form.submission) return reply(form);
        if (!await authorize()) return errorReply(denied());
        return reply(await stageSubmission(await prepareSubmission(form.submission, { workspace, apps: catalog }), { workspace }));
      } catch (error) { return errorReply(error); }
    });
    const inputSchema = { submission: submissionSchema };
    register('validate_submission', {
      description: 'Validate app metadata, rights references, crop bounds, and local PNGs without writing files.',
      inputSchema, annotations: readOnly,
    }, async ({ submission }) => {
      try {
        const prepared = await prepareSubmission(submission, { workspace, apps: catalog });
        return reply({ valid: true, id: prepared.draftId, appId: prepared.manifest.appId, screens: prepared.manifest.screens.length });
      } catch (error) { return errorReply(error); }
    });
    register('stage_submission', {
      description: 'Create a local draft containing reviewed-format manifests and PNGs. The draft does not make a commit or publish anything.',
      inputSchema, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, async ({ submission }) => {
      try {
        const prepared = await prepareSubmission(submission, { workspace, apps: catalog });
        return reply(await stageSubmission(prepared, { workspace }));
      } catch (error) { return errorReply(error); }
    });
  }
  return server;
}
