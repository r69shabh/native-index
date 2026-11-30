import indexedApps from './data/material-apps.json' with { type: 'json' };
import indexedMedia from './data/material-media.json' with { type: 'json' };
import curated from './data/material-curation.json' with { type: 'json' };
import indexedIcons from './data/material-icons.json' with { type: 'json' };
import contributions from '../contributions/catalog.json' with { type: 'json' };
import quality from './data/catalog-quality.json' with { type: 'json' };
import { classifyImage, designFor, validRegion, type DesignStyle, type ImageKind, type Region } from './catalog-policy.ts';

export { designStyles } from './catalog-policy.ts';

export type SampleLayout = 'journal' | 'editor' | 'confirmation' | 'weather' | 'player' | 'habits';

export type Capture = {
  id: string;
  title: string;
  description: string;
  theme?: 'Light' | 'Dark';
  source?: string;
  publisherImage?: string;
  tags?: readonly string[];
  capture?: { device: string; version?: string };
  imageKind?: ImageKind;
  origin?: 'publisher-render' | 'publisher-screenshot' | 'emulator' | 'device';
  rights?: { basis: string; credit: string; evidence: string };
  frame?: 'rounded-device';
  regions?: readonly Region[];
  elements: readonly string[];
  media: { kind: 'sample'; layout: SampleLayout } | { kind: 'image'; src: string; width: number; height: number };
};

export type Flow = {
  id: string;
  title: string;
  description: string;
  steps: readonly { screenId: string; action: string }[];
};

export type CatalogApp = {
  id: string;
  name: string;
  description: string;
  category: string;
  design: DesignStyle;
  evidence: string;
  sample: boolean;
  source?: string;
  listing?: string;
  catalogSources?: readonly string[];
  designSource?: string;
  gallery?: readonly Capture[];
  package?: string;
  dynamicColor?: boolean | null;
  classifications?: readonly { category: string; group: string; subcategory: string }[];
  tags?: readonly string[];
  icon?: 'map' | 'weather' | 'audio' | 'habits';
  iconUrl?: string;
  screens: readonly Capture[];
  flows: readonly Flow[];
};

export const sampleCatalog: readonly CatalogApp[] = [
  {
    id: 'fieldnotes',
    name: 'Fieldnotes',
    description: 'A field journal for places, photos, and small observations.',
    category: 'Lifestyle',
    design: 'Material 3 Expressive',
    evidence: 'The Journal pairs a floating toolbar with a segmented list. New entry uses a wide, rounded action group to keep editing controls within reach.',
    sample: true,
    icon: 'map',
    screens: [
      {
        id: 'fieldnotes-journal',
        title: 'Journal',
        description: 'A photo-led journal with grouped entries and a floating toolbar that keeps the primary actions within reach.',
        theme: 'Light',
        elements: ['Floating toolbar', 'Segmented list'],
        media: { kind: 'sample', layout: 'journal' },
      },
      {
        id: 'fieldnotes-new-entry',
        title: 'New entry',
        description: 'An editor with a tonal text field and grouped controls for attaching a photo or pinning a location.',
        theme: 'Light',
        elements: ['Text field', 'Button group'],
        media: { kind: 'sample', layout: 'editor' },
      },
      {
        id: 'fieldnotes-entry-saved',
        title: 'Entry saved',
        description: 'A confirmation screen previews the saved entry and offers a clear way back to the journal.',
        theme: 'Dark',
        elements: ['Success state', 'Card'],
        media: { kind: 'sample', layout: 'confirmation' },
      },
    ],
    flows: [
      {
        id: 'fieldnotes-create-entry',
        title: 'Create a journal entry',
        description: 'Start from the journal, add an observation, and see the saved entry.',
        steps: [
          { screenId: 'fieldnotes-journal', action: 'Tap the add button in the floating toolbar.' },
          { screenId: 'fieldnotes-new-entry', action: 'Add a title and observation, then save the entry.' },
          { screenId: 'fieldnotes-entry-saved', action: 'Review the confirmation and return to the journal.' },
        ],
      },
    ],
  },
  {
    id: 'weatherline', name: 'Weatherline', category: 'Weather', design: 'Material 3 Expressive', sample: true, icon: 'weather',
    description: 'A local forecast with a quick read on what the day will feel like.',
    evidence: 'The forecast uses large display numerals and grouped hourly conditions to establish hierarchy.',
    screens: [{ id: 'weatherline-today', title: 'Today’s forecast', description: 'A temperature-led overview with hourly conditions and a seven-day forecast.', theme: 'Light', elements: ['Card', 'Segmented list'], media: { kind: 'sample', layout: 'weather' } }],
    flows: [],
  },
  {
    id: 'side-a', name: 'Side A', category: 'Music & audio', design: 'Material 3', sample: true, icon: 'audio',
    description: 'A listening room for albums, mixes, and the queue.',
    evidence: 'The player pairs tonal controls with a persistent navigation bar and a conventional progress slider.',
    screens: [{ id: 'side-a-player', title: 'Now playing', description: 'A dark player with large cover art, playback controls, and a track progress slider.', theme: 'Dark', elements: ['Button group', 'Slider', 'Navigation bar'], media: { kind: 'sample', layout: 'player' } }],
    flows: [],
  },
  {
    id: 'small-steps', name: 'Small Steps', category: 'Productivity', design: 'Material 3 Expressive', sample: true, icon: 'habits',
    description: 'A daily checklist for building small, repeatable habits.',
    evidence: 'Daily habits use a segmented list with clear, shape-led completion states.',
    screens: [{ id: 'small-steps-today', title: 'Daily habits', description: 'A checklist with weekly progress and distinct completed and pending states.', theme: 'Light', elements: ['Segmented list', 'Checkbox', 'Card'], media: { kind: 'sample', layout: 'habits' } }],
    flows: [],
  },
];

type RetrievedMedia = {
  description?: string;
  store?: string;
  package?: string;
  screens: { id: string; title: string; width: number; height: number; file: string; source: string; url?: string; capture?: Capture['capture']; origin?: string }[];
};

const mediaByApp: Record<string, RetrievedMedia | undefined> = indexedMedia;
const reviewedScreens: Record<string, Record<string, { title: string; theme: string; elements: string[] }> | undefined> = curated.screens;
const reviewedFlows: Record<string, readonly Flow[] | undefined> = curated.flows;
const reviewedCategories: Record<string, string | undefined> = curated.categories;
const iconsByApp: Record<string, { file: string; source: string } | undefined> = indexedIcons;
const mediaReviews = quality.screens as Record<string, {
  kind: ImageKind;
  title?: string;
  theme?: Capture['theme'];
  origin?: 'publisher-screenshot';
  frame?: Capture['frame'];
  regions?: Region[];
} | undefined>;
const reviewedDescriptions: Record<string, string | undefined> = quality.descriptions;
const designReviews = quality.design as Record<string, { style: DesignStyle; source: string; note: string } | undefined>;

const imported = indexedApps.map<CatalogApp>((entry) => {
  const media = mediaByApp[entry.id];
  const category = reviewedCategories[entry.id] ?? entry.classification[0].category;
  const classifications = reviewedCategories[entry.id]
    ? [{ ...entry.classification[0], category }, ...entry.classification]
    : entry.classification;
  const designReview = designReviews[entry.id];
  const design = designReview?.style ?? designFor(entry.sourceTag, false);
  const evidence = [designReview?.note ?? (
    entry.sourceTag === 'MD3E' ? 'The directory reports Material 3 Expressive. Publisher evidence is pending review.' :
    entry.sourceTag === 'MDY' ? 'The directory reports Material 3 with Material You dynamic color.' :
    entry.sourceTag === 'MY' ? 'The directory reports Material You dynamic color.' :
    entry.sourceTag === 'MD' ? 'The directory reports Material 3.' : 'Design style is unclassified.'
  ),
    entry.dynamicColor && designReview?.style === 'Material 3' ? 'The catalog source also reports dynamic color.' : '',
  ].filter(Boolean).join(' ');
  const images = (media?.screens ?? []).map<Capture>((screen) => {
    const review = reviewedScreens[entry.id]?.[screen.id];
    const quality = mediaReviews[screen.id];
    const origin = screen.capture ? 'emulator' : screen.origin === 'publisher-render' ? screen.origin : quality?.origin;
    const imageKind = classifyImage({ source: screen.source, origin }, quality?.kind);
    const regions = imageKind === 'screen' ? quality?.regions?.filter(validRegion) : undefined;
    return {
      id: screen.id,
      title: imageKind === 'screen' ? quality?.title ?? review?.title ?? screen.title : screen.title,
      description: '',
      theme: imageKind === 'screen' ? quality?.theme ?? (review?.theme === 'Light' || review?.theme === 'Dark' ? review.theme : undefined) : undefined,
      elements: imageKind === 'screen' ? [...new Set([...(review?.elements ?? []), ...(regions ?? []).map((region) => region.element)])] : [],
      source: screen.source,
      publisherImage: imageKind === 'screen' ? screen.url : undefined,
      capture: screen.capture,
      imageKind,
      origin,
      frame: quality?.frame,
      regions,
      media: { kind: 'image', src: `/catalog/${screen.file}`, width: screen.width, height: screen.height },
    };
  });
  const screens = images.filter((screen) => screen.imageKind === 'screen');
  return {
    id: entry.id,
    name: entry.name,
    description: reviewedDescriptions[entry.id] ?? media?.description ?? '',
    category,
    design,
    evidence,
    designSource: designReview?.source,
    sample: false,
    iconUrl: iconsByApp[entry.id] ? `/catalog-icons/${iconsByApp[entry.id]?.file}` : undefined,
    source: entry.url,
    listing: media?.store,
    catalogSources: entry.sources,
    package: media?.package,
    dynamicColor: entry.dynamicColor,
    tags: entry.tags,
    classifications,
    screens,
    gallery: images.filter((screen) => screen.imageKind !== 'screen'),
    flows: (reviewedFlows[entry.id] ?? []).filter((flow) => flow.steps.every((step) => screens.some((screen) => screen.id === step.screenId))),
  };
});

const contributed = contributions as unknown as { appId: string; app?: { name: string; description: string; source: string; category: string; design: DesignStyle; designEvidence?: string }; screens: { id: string; title: string; theme?: Capture['theme']; capture?: Capture['capture']; tags?: string[]; rights: Capture['rights']; origin: 'device' | 'publisher-render'; source: string; file: string; width: number; height: number; regions: Region[] }[] }[];
const byApp = new Map(imported.map((app) => [app.id, app]));
for (const entry of contributed) {
  const existing = byApp.get(entry.appId);
  const app = existing ?? (entry.app && { ...entry.app, id: entry.appId, sample: false, evidence: entry.app.designEvidence ? 'A publisher source documents the submitted design style.' : 'The design classification was submitted by a contributor.', designSource: entry.app.designEvidence, flows: [], screens: [], gallery: [] });
  if (!app) continue;
  const screens = entry.screens.map<Capture>((screen) => ({
    ...screen, imageKind: 'screen', description: '',
    elements: [...new Set(screen.regions.map((region) => region.element))],
    media: { kind: 'image', src: '/' + screen.file, width: screen.width, height: screen.height },
  }));
  byApp.set(entry.appId, { ...app, screens: [...app.screens, ...screens] });
}

export const catalog: readonly CatalogApp[] = [...byApp.values()].sort((first, second) =>
  Number(second.screens.length > 0) - Number(first.screens.length > 0) ||
  second.flows.length - first.flows.length ||
  second.screens.length - first.screens.length ||
  Number(Boolean(reviewedScreens[second.id])) - Number(Boolean(reviewedScreens[first.id])) ||
  first.name.localeCompare(second.name),
);

export const categories = [...new Set(catalog.flatMap((app) => app.classifications?.map((entry) => entry.category) ?? [app.category]))].sort();
export const elements = [...new Set(catalog.flatMap((app) => app.screens.flatMap((screen) => screen.regions?.map((region) => region.element) ?? [])))].sort();

export function matches(query: string, ...values: string[]) {
  const haystack = values.join(' ').toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every((term) => haystack.includes(term));
}
