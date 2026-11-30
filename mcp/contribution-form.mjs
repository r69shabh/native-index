import { designStyles } from '../src/catalog-policy.ts';

const field = (title) => ({ title, type: 'string' });
const choice = (title, values) => ({ ...field(title), enum: values });
const rights = ['rights-holder-permission', 'license', 'contributor-owned'];

export async function contributionForm(server, appId, existing, options) {
  const capabilities = server.getClientCapabilities()?.elicitation;
  if (!capabilities || (!capabilities.form && capabilities.url)) {
    return { status: 'form unavailable', next: 'Collect the details in chat using contribution_requirements, then call validate_submission and stage_submission.' };
  }
  const appFields = {
    name: field('App name'), description: field('Short description'), category: field('Category'),
    appSource: field('Official app URL'), design: choice('Design family', designStyles),
    designEvidence: field('Publisher link for design evidence'),
  };
  const properties = {
    ...(existing ? {} : appFields),
    screenFile: field('PNG path relative to the contribution workspace'),
    title: field('Screen title'), screenSource: field('Screen source URL'),
    origin: choice('Capture method', ['device', 'publisher-render']),
    theme: choice('Screen theme', ['Light', 'Dark']),
    device: field('Device or emulator'), version: field('App version'),
    credit: field('Image credit'), rightsBasis: choice('Image permission', rights),
    rightsEvidence: field('Public link confirming permission'),
    tags: field('Screen tags, separated by commas'),
  };
  const required = existing ? ['screenFile', 'title', 'screenSource', 'origin', 'credit', 'rightsBasis', 'rightsEvidence']
    : ['name', 'description', 'category', 'appSource', 'design'];
  const result = await server.elicitInput({
    mode: 'form',
    message: `Contribute to Native Index for ${appId}. Submit this form to validate and create a local draft.`,
    requestedSchema: { type: 'object', properties, required },
  }, { ...options, timeout: 180000 });
  if (result.action !== 'accept') return { status: result.action };
  const values = result.content ?? {};
  const app = existing ? undefined : {
    name: values.name, description: values.description, category: values.category,
    source: values.appSource, design: values.design, designEvidence: values.designEvidence || undefined,
  };
  const screens = values.screenFile ? [{
    file: values.screenFile, title: values.title, source: values.screenSource, origin: values.origin,
    theme: values.theme || undefined,
    capture: values.device ? { device: values.device, version: values.version || undefined } : undefined,
    rights: { credit: values.credit, basis: values.rightsBasis, evidence: values.rightsEvidence },
    tags: values.tags ? [...new Set(values.tags.split(',').map((tag) => tag.trim()).filter(Boolean))] : undefined,
  }] : [];
  return { status: 'accepted', submission: { appId, app, screens } };
}
