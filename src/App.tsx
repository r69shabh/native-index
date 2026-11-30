import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, CloudSun, Command, Headphones, Info, ListChecks, Link2, Map as MapIcon, X } from 'lucide-react';
import { Bookmark, Component, Grid2X2, Images, Route, Search, SlidersHorizontal, Smartphone, Person, Folder, Git, Copy } from './Icons';
import { Capture } from './Capture';
import { Appearance } from './Appearance';
import { Dropdown } from './Dropdown';
import { Elements } from './Elements';
import { catalog, categories, designStyles, elements, matches, sampleCatalog, type Capture as Screen, type CatalogApp, type Flow } from './catalog';

const tabs = [
  { id: 'apps', label: 'Apps', icon: Grid2X2 },
  { id: 'screens', label: 'Screens', icon: Images },
  { id: 'flows', label: 'Flows', icon: Route },
  { id: 'elements', label: 'UI elements', icon: Component },
] as const;
type View = (typeof tabs)[number]['id'] | 'saved';
type Target = { type: 'screen' | 'flow'; id: string };
type SaveKey = `screen:${string}` | `flow:${string}`;
type Toast = { text: string; undo?: { key: SaveKey; value: boolean } };
const collectionStorage = 'native-index-collections';
type SavedCollection = { id: string; name: string; references: SaveKey[] };
function readCollections(): SavedCollection[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(collectionStorage) ?? '[]');
    return Array.isArray(data) ? data.filter((item): item is SavedCollection =>
      item && typeof item.id === 'string' && typeof item.name === 'string' && Array.isArray(item.references)) : [];
  } catch { return []; }
}
const savedStorage = 'native-index-saved';
const allScreens = catalog.flatMap((app) => app.screens.map((screen) => ({ app, screen })));
const allFlows = catalog.flatMap((app) => app.flows.map((flow) => ({ app, flow })));
const referencePages = [...catalog, ...sampleCatalog];
const screensById = new Map(referencePages.flatMap((app) => [...app.screens, ...(app.gallery ?? [])].map((screen) => [screen.id, { app, screen }] as const)));
const flowsById = new Map([...allFlows, ...sampleCatalog.flatMap((app) => app.flows.map((flow) => ({ app, flow })))].map((entry) => [entry.flow.id, entry]));
const pageSize = 24;
const appPageSize = 12;
const featuredStyles = ['Material You', 'Material 3', 'Material 3 Expressive'] as const;
const appAvailability = [
  { value: 'screens', label: 'With screens' },
  { value: 'all', label: 'All apps' },
  { value: 'gallery', label: 'Source only' },
] as const;
const screenThemes = ['Light', 'Dark'];
const noFilters = { design: '', category: '', theme: '', element: '' };
const categoryOptions = filterOptions('All categories', categories);
const sortOptions = [{ label: 'Featured', value: '' }, { label: 'Name A–Z', value: 'name' }];
const filterFields = [
  { key: 'design', label: 'Design style', options: filterOptions('All styles', designStyles.filter((style) => catalog.some((app) => app.design === style))) },
  { key: 'category', label: 'Category', options: categoryOptions },
  { key: 'theme', label: 'Screen theme', options: filterOptions('Any theme', screenThemes) },
  { key: 'element', label: 'UI element', options: filterOptions('All elements', elements) },
] as const;

function filterOptions(all: string, values: readonly string[]) {
  return [{ label: all, value: '' }, ...values.map((value) => ({ value, label: value }))];
}

function readSaved() {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(savedStorage) ?? '[]');
    return new Set<SaveKey>(Array.isArray(items) ? items.filter((item): item is SaveKey =>
      typeof item === 'string' && /^(screen|flow):/.test(item),
    ) : []);
  } catch {
    return new Set<SaveKey>();
  }
}

function readUrl() {
  return new URLSearchParams(window.location.search);
}

function locationFor(params: URLSearchParams) {
  return window.location.pathname + (params.size ? '?' + params.toString() : '');
}

export function appPath(app: CatalogApp) { return '/apps/' + encodeURIComponent(app.id); }
function screenTarget(screen: Screen): Target { return { type: 'screen', id: screen.id }; }
function flowTarget(flow: Flow): Target { return { type: 'flow', id: flow.id }; }

function Modal({ label, className, dismiss, onStep, portal, children }: {
  label: string;
  className: string;
  dismiss: () => void;
  onStep?: (amount: number) => void;
  portal?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return <dialog
    ref={dialog}
    className={className}
    aria-label={label}
    onCancel={(event) => { event.preventDefault(); dismiss(); }}
    onClick={(event) => { if (event.target === dialog.current) dismiss(); }}
    onKeyDown={(event) => {
      if (onStep && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        onStep(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}
  ><div className="dialog-inner">{children}</div>{portal && <div ref={portal} />}</dialog>;
}

export function AppMark({ icon, src }: { icon?: CatalogApp['icon']; src?: string }) {
  const Icon = icon ? { map: MapIcon, weather: CloudSun, audio: Headphones, habits: ListChecks }[icon] : Smartphone;
  const [failedSrc, setFailedSrc] = useState<string>();
  return <span className={`app-mark app-mark--${icon ?? 'android'}`}>{src && failedSrc !== src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(src)} /> : <Icon size={24} />}</span>;
}

function PhoneStrip({ screens, onOpen }: { screens: readonly Screen[]; onOpen: (screen: Screen) => void }) {
  const [active, setActive] = useState(0);
  if (!screens.length) return null;
  const index = Math.min(active, screens.length - 1);
  return <div className="strip">
    <div className="strip-phones">
      {screens.slice(0, 3).map((screen, i) => <button
        className={`strip-screen ${i === index ? 'strip-screen--active' : ''}`}
        key={screen.id}
        aria-label={`Inspect ${screen.title}`}
        onClick={() => onOpen(screen)}
      ><Capture screen={screen} /><span>{screen.title}</span></button>)}
    </div>
    {screens.length > 1 && <div className="strip-nav">
      <button className="icon-button" aria-label="Previous preview" disabled={index === 0} onClick={() => setActive(index - 1)}><ChevronLeft /></button>
      <span aria-live="polite">{index + 1} / {Math.min(screens.length, 3)}</span>
      <button className="icon-button" aria-label="Next preview" disabled={index >= Math.min(screens.length, 3) - 1} onClick={() => setActive(index + 1)}><ChevronRight /></button>
    </div>}
  </div>;
}

function AppCard({ app, open }: { app: CatalogApp; open: (target: Target) => void }) {
  const [evidence, setEvidence] = useState(false);
  return <article className={`app-card ${app.screens.length ? '' : 'app-card--without-media'}`} aria-label={app.name}>
    <div className="app-summary">
      <AppMark icon={app.icon} src={app.iconUrl} />
      <div className="app-heading"><h1>{app.name}</h1>{app.sample && <span className="sample-label">Sample app</span>}</div>
      {app.description && <p className="app-description">{app.description}</p>}
      <button className="evidence-trigger" aria-expanded={evidence} onClick={() => setEvidence(!evidence)}><span>{app.design}</span><Info size={15} /></button>
      {evidence && <p className="evidence-note">{app.evidence}{(app.designSource ?? app.catalogSources?.[0]) && <> <a href={app.designSource ?? app.catalogSources?.[0]} target="_blank" rel="noreferrer">Design source</a></>}</p>}
      {app.classifications && <div className="app-classifications" aria-label="Categories">{app.classifications.map((entry) => <a
        className="chip" href={`/explore?${new URLSearchParams({ category: entry.category })}`}
        key={[entry.group, entry.category, entry.subcategory].join(':')}
        title={[entry.group, entry.category, entry.subcategory].filter(Boolean).join(' / ')}
      >{entry.subcategory || entry.category}</a>)}</div>}
      <div className="app-meta"><span><Smartphone /> {app.screens.length ? `${app.screens.length} app ${app.screens.length === 1 ? 'screen' : 'screens'}` : 'App screens pending'}</span>{app.flows.length > 0 && <span><Route /> {app.flows.length} {app.flows.length === 1 ? 'flow' : 'flows'}</span>}</div>
      <div className="app-actions">
        {app.screens.length > 0 && <a className="secondary-button" href={appPath(app) + '#app-screens'}>Browse screens <ArrowRight /></a>}
        {app.flows[0] && <button className="primary-button" onClick={() => open(flowTarget(app.flows[0]))}>View flow <ArrowRight /></button>}
        {app.source && <a className="text-button" href={app.source} rel="noreferrer" target="_blank">App source <ArrowUpRight /></a>}
        {app.listing && app.listing !== app.source && <a className="text-button" href={app.listing} rel="noreferrer" target="_blank">Store listing <ArrowUpRight /></a>}
      </div>
    </div>
    <PhoneStrip screens={app.screens} onOpen={(screen) => open(screenTarget(screen))} />
  </article>;
}

function CatalogTile({ app }: { app: CatalogApp }) {
  const cover = app.screens[0];
  return <a href={appPath(app)} className="catalog-tile" aria-label={`Open ${app.name}`}>
    <div className="catalog-cover" aria-hidden="true">
      {cover ? <Capture screen={cover} /> : <AppMark icon={app.icon} src={app.iconUrl} />}
    </div>
    <div className="catalog-meta">
      <AppMark icon={app.icon} src={app.iconUrl} />
      <div><h3>{app.name}</h3><p>{app.category}</p></div>
      <ArrowUpRight className="catalog-arrow" size={18} />
    </div>
    <div className="catalog-card-footer"><span>{app.design}</span><span className="media-status">{app.screens.length ? `${app.screens.length} ${app.screens.length === 1 ? 'screen' : 'screens'}` : app.gallery?.length ? 'Source gallery only' : 'Screens pending'}</span></div>
  </a>;
}

function ScreenTile({ app, screen, open }: { app: CatalogApp; screen: Screen; open: (target: Target) => void }) {
  const status = screen.imageKind === 'promo' ? 'Publisher preview' : screen.imageKind === 'unreviewed' ? 'Awaiting review' : undefined;
  return <button className="screen-tile" onClick={() => open(screenTarget(screen))}>
    <span className="tile-media"><Capture screen={screen} /></span>
    <span className="tile-caption"><span><strong>{screen.title}</strong><small>{status ?? [app.name, screen.theme].filter(Boolean).join(' · ')}</small></span><ArrowUpRight size={18} /></span>
  </button>;
}

function FlowTile({ app, flow, open }: { app: CatalogApp; flow: Flow; open: (target: Target) => void }) {
  const previews = flow.steps.slice(0, 3).flatMap((step) => app.screens.find((screen) => screen.id === step.screenId) ?? []);
  return <button className="flow-tile" onClick={() => open(flowTarget(flow))}>
    <span className="flow-tile-previews">{previews.map((screen, i) => <Capture screen={screen} key={screen.id + i} />)}</span>
    <span className="tile-caption"><span><strong>{flow.title}</strong><small>{app.name} · {flow.steps.length} steps</small></span><ArrowUpRight size={18} /></span>
  </button>;
}

export function App() {
  const [params, setParams] = useState(readUrl);
  const [saved, setSaved] = useState(readSaved);
  const [collections, setCollections] = useState(readCollections);
  const [collectionName, setCollectionName] = useState('');
  const activeCollection = collections.find((entry) => entry.id === params.get('collection'));
  function writeCollections(next: SavedCollection[]) {
    setCollections(next);
    try { localStorage.setItem(collectionStorage, JSON.stringify(next)); } catch { /* Keep edits for this visit. */ }
  }
  function addCollection(name: string, reference?: SaveKey) {
    const existing = collections.find((entry) => entry.name.toLowerCase() === name.toLowerCase());
    const entry = existing ?? { id: crypto.randomUUID(), name, references: [] };
    if (reference && !entry.references.includes(reference)) {
      const updated = { ...entry, references: [...entry.references, reference] };
      writeCollections(existing ? collections.map((item) => item.id === entry.id ? updated : item) : [...collections, updated]);
      if (!saved.has(reference)) changeSave(reference, true);
      setToast({ text: 'Added to ' + entry.name });
    } else if (!existing) writeCollections([...collections, entry]);
    return entry.id;
  }
  function collectionPicker(reference: SaveKey) {
    return <details className="collection-picker"><summary><Folder size={18} /> Save to collection</summary>
      <form onSubmit={(event) => {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get('name')?.toString().trim();
        if (name) { addCollection(name, reference); event.currentTarget.reset(); }
      }}>
        {collections.length > 0 && <select aria-label="Choose a collection" defaultValue="" onChange={(event) => {
          const entry = collections.find((item) => item.id === event.target.value);
          if (entry) addCollection(entry.name, reference);
          event.target.value = '';
        }}><option value="" disabled>Choose a collection</option>{collections.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select>}
        <input name="name" aria-label="New collection name" placeholder="New collection name" maxLength={50} required />
        <button className="secondary-button">Create and save</button>
      </form>
    </details>;
  }
  const [toast, setToast] = useState<Toast>();
  const [draftFilters, setDraftFilters] = useState<typeof noFilters | null>(null);
  const filterPortal = useRef<HTMLDivElement>(null);
  const [appSearch, setAppSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncUrl = () => { setParams(readUrl()); setDraftFilters(null); };
    const syncSaved = (event: StorageEvent) => { if (event.key === savedStorage || event.key === null) setSaved(readSaved()); };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('popstate', syncUrl);
    window.addEventListener('storage', syncSaved);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('popstate', syncUrl);
      window.removeEventListener('storage', syncSaved);
      window.removeEventListener('keydown', shortcut);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 7000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function update(changes: Record<string, string | undefined>, mode: 'push' | 'replace' = 'push', overlay = false) {
    const next = readUrl();
    if (Object.keys(changes).some((key) => ['view', 'q', 'sort', 'media', 'component', ...Object.keys(noFilters)].includes(key))) next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const url = locationFor(next);
    if (url === locationFor(readUrl())) return;
    if (mode === 'replace') history.replaceState(history.state, '', url);
    else history.pushState({ nativeIndexOverlay: overlay }, '', url);
    setParams(next);
  }

  function open(target: Target, step?: number, focus?: string) {
    update({ screen: undefined, flow: undefined, [target.type]: target.id, step: step ? String(step + 1) : undefined, focus }, 'push', true);
  }

  function close() {
    if (history.state?.nativeIndexOverlay) history.back();
    else update({ screen: undefined, flow: undefined, step: undefined, focus: undefined }, 'replace');
  }

  function changeSave(key: SaveKey, value: boolean, announce = true) {
    const next = new Set(saved);
    if (value) next.add(key);
    else next.delete(key);
    setSaved(next);
    try { localStorage.setItem(savedStorage, JSON.stringify([...next])); } catch { /* Keep saves for this visit. */ }
    setToast(announce ? { text: value ? 'Added to Saved' : 'Removed from Saved', undo: { key, value: !value } } : { text: 'Change undone' });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      setToast({ text: 'Link copied' });
    } catch {
      setToast({ text: 'Copy the link from your address bar' });
    }
  }

  async function copyScreenImage(screen: Screen) {
    if (screen.media.kind !== 'image' || !('ClipboardItem' in window)) {
      setToast({ text: 'Image clipboard is unavailable' });
      return;
    }
    const src = screen.media.src;
    const png = async () => {
      const response = await fetch(src);
      if (!response.ok) throw Error('Image missing');
      const image = await createImageBitmap(await response.blob());
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        if (!context) throw Error('Could not copy image');
        context.drawImage(image, 0, 0);
        return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(Error('Could not copy image')), 'image/png'));
      } finally { image.close(); }
    };
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
      setToast({ text: 'Screen copied' });
    } catch { setToast({ text: 'Could not copy this screen' }); }
  }

  const rawView = params.get('view');
  const view: View = rawView === 'saved' ? 'saved' : tabs.find((tab) => tab.id === rawView)?.id ?? 'apps';
  const query = params.get('q') ?? '';
  const design = designStyles.find((style) => style === params.get('design'));
  const category = categories.find((value) => value === params.get('category'));
  const theme = screenThemes.find((value) => value === params.get('theme'));
  const element = elements.find((value) => value === params.get('element'));
  const component = elements.find((value) => value === params.get('component'));
  const media = appAvailability.find(({ value }) => value === params.get('media'))?.value ?? (query.trim() ? 'all' : 'screens');
  const appliedFilters = { design: design ?? '', category: category ?? '', theme: theme ?? '', element: element ?? '' };
  const filters = Object.values(appliedFilters).filter(Boolean).length;
  const appMatches = (app: CatalogApp) => (!design || app.design === design) &&
    (!category || app.category === category || app.classifications?.some((entry) => entry.category === category));
  const screenMatches = (screen: Screen) => (!theme || screen.theme === theme) && (!element || screen.elements.includes(element));
  const filteredApps = catalog.filter((app) => appMatches(app) && (!theme && !element || app.screens.some(screenMatches)) &&
    (media === 'all' || (media === 'screens' ? app.screens.length > 0 : !app.screens.length && Boolean(app.gallery?.length))) &&
    matches(query, app.name, app.description, app.design, app.category, app.package ?? '', ...(app.tags ?? []),
      ...(app.classifications ?? []).flatMap(({ group, category, subcategory }) => [group, category, subcategory]),
      ...app.screens.flatMap((screen) => [...screen.elements, ...(screen.tags ?? [])])));
  if (params.get('sort') === 'name') filteredApps.sort((first, second) => first.name.localeCompare(second.name));
  const filteredScreens = allScreens.filter(({ app, screen }) => appMatches(app) && screenMatches(screen) &&
    matches(query, app.name, screen.title, screen.description, ...screen.elements, ...(screen.tags ?? [])));
  const filteredFlows = allFlows.filter(({ app, flow }) => {
    const screens = app.screens.filter((screen) => flow.steps.some((step) => step.screenId === screen.id));
    return appMatches(app) && (!theme && !element || screens.some(screenMatches)) &&
      matches(query, app.name, flow.title, flow.description, ...screens.flatMap((screen) => [screen.title, ...screen.elements]));
  });
  const groups = view === 'elements' ? elements.filter((label) => (!component || component === label) && (!element || element === label)).map((label) => ({
    label,
    examples: allScreens.flatMap(({ app, screen }) => appMatches(app) && (!theme || screen.theme === theme) && matches(query, label, app.name, screen.title)
      ? (screen.regions ?? []).filter((region) => region.element === label).map((region) => ({ app, screen, region }))
      : []),
  })).filter((group) => group.examples.length) : [];
  const visibleSavedScreens = [...screensById.values()].filter(({ app, screen }) =>
    (screen.imageKind === 'screen' || app.sample) && saved.has(`screen:${screen.id}`) && (!activeCollection || activeCollection.references.includes(`screen:${screen.id}`)) && matches(query, app.name, screen.title, ...screen.elements, ...(screen.tags ?? [])));
  const visibleSavedFlows = [...flowsById.values()].filter(({ app, flow }) => saved.has(`flow:${flow.id}`) && (!activeCollection || activeCollection.references.includes(`flow:${flow.id}`)) && matches(query, app.name, flow.title));
  const count = { apps: filteredApps.length, screens: filteredScreens.length, flows: filteredFlows.length, elements: component ? (groups[0]?.examples.length ?? 0) : groups.length, saved: visibleSavedScreens.length + visibleSavedFlows.length }[view];
  const countLabel = { apps: 'app', screens: 'screen', flows: 'flow', elements: component ? 'example' : 'UI element', saved: 'reference' }[view];
  const appRoute = location.pathname.startsWith('/apps/');
  const rowsPerPage = view === 'apps' ? appPageSize : pageSize;
  const pages = Math.max(1, Math.ceil(count / rowsPerPage));
  const page = Math.min(Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1), pages);
  const showPage = <T,>(items: readonly T[]) => items.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const appDetail = referencePages.find((app) => appRoute ? appPath(app) === location.pathname.replace(/\/$/, '') : app.id === params.get('app'));
  const section = params.get('section');
  const appSection = section === 'flows' && appDetail?.flows.length ? 'flows'
    : section === 'gallery' && appDetail?.gallery?.length ? 'gallery' : 'screens';
  const pageLabel = appDetail?.name ?? (appRoute ? 'App not found' : view === 'saved' ? 'Saved references' : 'Explore Android design');
  useEffect(() => { document.title = `${pageLabel} — Native Index`; }, [pageLabel]);
  const screenDetail = screensById.get(params.get('screen') ?? '');
  const screenLabels = [...new Set([...(screenDetail?.screen.elements ?? []), ...(screenDetail?.screen.tags ?? [])])];
  const isGalleryImage = screenDetail?.screen.imageKind === 'promo' || screenDetail?.screen.imageKind === 'unreviewed';
  const focusedRegion = screenDetail?.screen.regions?.find((region) => region.element === params.get('focus'));
  const flowDetail = flowsById.get(params.get('flow') ?? '');
  const flowIndex = Math.min(Math.max(0, (Number.parseInt(params.get('step') ?? '1', 10) || 1) - 1), Math.max(0, (flowDetail?.flow.steps.length ?? 0) - 1));
  const activeStep = flowDetail?.flow.steps[flowIndex];
  const activeScreen = flowDetail?.app.screens.find((screen) => screen.id === activeStep?.screenId);
  const relatedFlows = screenDetail?.app.flows.filter((flow) => flow.steps.some((step) => step.screenId === screenDetail.screen.id)) ?? [];
  const clearFilters = () => update(noFilters);
  const setStep = (index: number) => {
    if (flowDetail && index >= 0 && index < flowDetail.flow.steps.length) {
      update({ step: index ? String(index + 1) : undefined }, 'replace');
    }
  };

  function saveButton(key: SaveKey) {
    const isSaved = saved.has(key);
    return <button className="primary-button" aria-pressed={isSaved} onClick={() => changeSave(key, !isSaved)}>
      <Bookmark fill={isSaved ? 'currentColor' : 'none'} /> {isSaved ? 'Saved' : 'Save reference'}
    </button>;
  }

  function toastContent() {
    return toast && <aside className="toast">
      <span role="status"><Check size={16} /> {toast.text}</span>
      {toast.undo && <button onClick={() => toast.undo && changeSave(toast.undo.key, toast.undo.value, false)}>Undo</button>}
    </aside>;
  }

  return <>
    <a href="#catalog" className="skip-link">Skip to library</a>
    <header className="topbar"><div className="topbar-inner">
      <a className="brand" href="/" aria-label="Native Index home"><img src="/mark.svg" alt="" /><span>Native Index</span></a>
      <form className="search-box" role="search" action="/explore" onSubmit={appDetail || appRoute ? undefined : (event) => event.preventDefault()}>
        <Search size={19} />
        <input name="q" ref={searchRef} value={appDetail || appRoute ? appSearch : query} aria-label="Search references" placeholder={view === 'apps' ? 'Search apps' : 'Search references'} onChange={(event) => appDetail || appRoute ? setAppSearch(event.target.value) : update({ q: event.target.value }, 'replace')} />
        {(appDetail || appRoute ? appSearch : query) ? <button type="button" className="icon-button clear-search" aria-label="Clear search" onClick={() => { if (appDetail || appRoute) setAppSearch(''); else update({ q: undefined }, 'replace'); searchRef.current?.focus(); }}><X size={16} /></button> : <kbd><Command size={12} /> K</kbd>}
      </form>
      <nav className="library-nav" aria-label="Library navigation">
        <a href="/explore" className="saved-button" aria-current={!appDetail && !appRoute && view !== 'saved' ? 'page' : undefined}>Explore</a>
        <a href="/explore?view=saved" className="saved-button" aria-current={view === 'saved' ? 'page' : undefined}><Bookmark size={18} /><span>Saved</span>{saved.size > 0 && <span className="saved-count">{saved.size}</span>}</a>
      </nav>
      <div className="topbar-tools"><Appearance /><a className="icon-button settings-link" href="/settings" aria-label="Account settings"><Person size={23} /></a></div>
    </div></header>

    {appDetail ? <main id="catalog" className="shell app-page">
      <a className="text-button library-back" href="/explore"><ArrowLeft /> Explore apps</a>
      <AppCard app={appDetail} open={open} />
      <nav className="view-nav app-view-switch" aria-label="App references">
        <button aria-current={appSection === 'screens' ? 'page' : undefined} onClick={() => update({ section: undefined })}><Images size={19} /> Screens</button>
        {appDetail.flows.length > 0 && <button aria-current={appSection === 'flows' ? 'page' : undefined} onClick={() => update({ section: 'flows' })}><Route size={19} /> Flows</button>}
        {Boolean(appDetail.gallery?.length) && <button aria-current={appSection === 'gallery' ? 'page' : undefined} onClick={() => update({ section: 'gallery' })}><Folder size={19} /> Source gallery</button>}
      </nav>
      {appSection === 'screens' && <section className="app-page-section" id="app-screens"><div className="catalog-heading"><h2>Screens</h2><span>{appDetail.screens.length}</span></div>
        {appDetail.screens.length ? <div className="screen-grid">{appDetail.screens.map((screen) => <ScreenTile key={screen.id} app={appDetail} screen={screen} open={open} />)}</div> : <div className="media-notice"><Info size={19} /><div><strong>No verified app screens yet</strong>{Boolean(appDetail.gallery?.length) && <p><button className="text-button" onClick={() => update({ section: 'gallery' })}>View source gallery <ArrowRight /></button></p>}</div></div>}
      </section>}
      {appSection === 'flows' && appDetail.flows.length > 0 && <section className="app-page-section"><div className="catalog-heading"><h2>Flows</h2><span>{appDetail.flows.length}</span></div>
        <div className="flow-grid">{appDetail.flows.map((flow) => <FlowTile key={flow.id} app={appDetail} flow={flow} open={open} />)}</div>
      </section>}
      {appSection === 'gallery' && Boolean(appDetail.gallery?.length) && <section className="app-page-section">
        <div className="catalog-heading"><h2>Source gallery</h2><span>{appDetail.gallery?.length}</span></div>
        <div className="screen-grid source-gallery">{appDetail.gallery?.map((screen) => <ScreenTile key={screen.id} app={appDetail} screen={screen} open={open} />)}</div>
      </section>}
    </main> : appRoute ? <main id="catalog" className="shell"><section className="empty-state"><Search /><h1>App not found</h1><p>This app could not be found in the library.</p><a className="primary-button" href="/explore">Explore apps</a></section></main> : <main id="catalog" className="shell">
      <div className="page-heading">
        <div><h1>{view === 'saved' ? 'Saved references' : 'Explore Android design'}</h1></div>
        {view !== 'saved' && <span className="platform"><Smartphone size={16} /> Android</span>}
      </div>

      {view === 'saved' ? <div className="return-row"><button className="text-button" onClick={() => update({ view: undefined, q: undefined })}><ArrowLeft /> Back to library</button><span>{count} {countLabel}{count === 1 ? '' : 's'}</span></div> : <>
        <nav className="view-nav" aria-label="Browse by reference type">
          {tabs.map(({ id, label, icon: Icon }) => <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => update({ view: id === 'apps' ? undefined : id, component: undefined })}><Icon size={17} />{label}</button>)}
        </nav>
        <div className="filter-row">
          <div className="filter-controls">
            {featuredStyles.map((style) => <button key={style} className={`chip ${design === style ? 'chip--selected' : ''}`} aria-pressed={design === style} onClick={() => update({ design: design === style ? undefined : style })}>
              {design === style && <Check size={16} />} {style}
            </button>)}
            <Dropdown label="Category" value={appliedFilters.category} className={`chip ${category ? 'chip--selected' : ''}`} options={categoryOptions} onChange={(value) => update({ category: value })} />
            <button className={`chip ${filters ? 'chip--selected' : ''}`} onClick={() => setDraftFilters(appliedFilters)}><SlidersHorizontal size={16} /> Filters{filters ? ` (${filters})` : ''}</button>
            {filters > 0 && <button className="text-button reset-button" onClick={clearFilters}>Clear filters</button>}
          </div>
          <span className="result-count" role="status">{count.toLocaleString('en-US')} {countLabel}{count === 1 ? '' : 's'}</span>
        </div>
      </>}
      {view === 'apps' && <div className="catalog-heading catalog-browse">
        <div className="catalog-scope" role="group" aria-label="App coverage">
          {appAvailability.map(({ value, label }) => <button key={value} className="catalog-scope-option" aria-pressed={media === value} onClick={() => update({ media: value })}>{label}</button>)}
        </div>
        <div className="catalog-sort"><span>Sort</span><Dropdown label="Sort apps" className="sort-trigger" value={params.get('sort') === 'name' ? 'name' : ''} options={sortOptions} onChange={(value) => update({ sort: value })} /></div>
      </div>}

      {view === 'saved' && <div className="collection-toolbar">
        <label><Folder size={19} /><select aria-label="Saved collection" value={activeCollection?.id ?? ''} onChange={(event) => update({ collection: event.target.value })}>
          <option value="">All saved</option>{collections.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select></label>
        <form onSubmit={(event) => {
          event.preventDefault();
          const name = collectionName.trim();
          if (name) { update({ collection: addCollection(name) }); setCollectionName(''); }
        }}><input aria-label="Collection name" placeholder="New collection" maxLength={50} value={collectionName} onChange={(event) => setCollectionName(event.target.value)} required />
          <button className="secondary-button">Create</button></form>
      </div>}
      <div id="catalog-results">
      {count === 0 ? <section className="empty-state">
        {view === 'saved' && !query ? <Bookmark /> : <Search />}
        <h2>{view === 'saved' && !query ? 'Nothing saved yet' : view === 'flows' && !allFlows.length ? 'No recorded flows yet' : view === 'elements' && !elements.length ? 'No UI element tags yet' : 'No matching references'}</h2>
        <p>{view === 'saved' && !query ? 'Save a screen or flow to find it here later.' : view === 'flows' && !allFlows.length || view === 'elements' && !elements.length ? 'Browse the screenshot library in the meantime.' : 'Try another search or clear your filters.'}</p>
        <button className="primary-button" onClick={() => view === 'saved' && !query ? update({ view: undefined }) : view === 'apps' && media === 'screens' ? update({ media: 'all' }) : view === 'flows' && !allFlows.length || view === 'elements' && !elements.length ? update({ view: 'screens', q: undefined, ...noFilters }) : update({ q: undefined, component: undefined, ...noFilters })}>
          {view === 'saved' && !query ? 'Browse the library' : view === 'apps' && media === 'screens' ? 'Search all apps' : view === 'flows' && !allFlows.length || view === 'elements' && !elements.length ? 'Browse screens' : 'Reset search'}
        </button>
      </section> : <>
        {view === 'apps' && <section aria-label="App results">
          <div className="catalog-grid">{showPage(filteredApps).map((app) => <CatalogTile key={app.id} app={app} />)}</div>
        </section>}
        {view === 'screens' && <div className="screen-grid">{showPage(filteredScreens).map(({ app, screen }) => <ScreenTile key={screen.id} app={app} screen={screen} open={open} />)}</div>}
        {view === 'flows' && <div className="flow-grid">{showPage(filteredFlows).map(({ app, flow }) => <FlowTile key={flow.id} app={app} flow={flow} open={open} />)}</div>}
        {view === 'elements' && <Elements groups={groups} selected={component} select={(value) => update({ component: value, element: undefined })} open={(screen, label) => open(screenTarget(screen), undefined, label)} />}
        {view === 'saved' && <>
          {visibleSavedScreens.length > 0 && <section className="saved-section"><h2>Screens</h2><div className="screen-grid">{visibleSavedScreens.map(({ app, screen }) => <ScreenTile key={screen.id} app={app} screen={screen} open={open} />)}</div></section>}
          {visibleSavedFlows.length > 0 && <section className="saved-section"><h2>Flows</h2><div className="flow-grid">{visibleSavedFlows.map(({ app, flow }) => <FlowTile key={flow.id} app={app} flow={flow} open={open} />)}</div></section>}
        </>}
      </>}

      {pages > 1 && (view === 'apps' || view === 'screens' || view === 'flows') && <nav className="catalog-pages" aria-label="Results pages">
        <button className="secondary-button" disabled={page === 1} onClick={() => { update({ page: page > 2 ? String(page - 1) : undefined }); document.getElementById('catalog-results')?.scrollIntoView(); }}><ChevronLeft /> Previous</button>
        <span>Page {page} of {pages}</span>
        <button className="secondary-button" disabled={page === pages} onClick={() => { update({ page: String(page + 1) }); document.getElementById('catalog-results')?.scrollIntoView(); }}>Next <ChevronRight /></button>
      </nav>}
      </div>
      {view === 'apps' && elements.length > 0 && count > 0 && !query && !filters && <section className="pattern-section">
        <h2>Browse by UI element</h2>
        <div className="pattern-links">{elements.slice(0, 4).map((label) => <button key={label} onClick={() => update({ view: 'elements', component: label })}><Component size={19} /><span>{label}</span><ArrowUpRight size={16} /></button>)}</div>
      </section>}
    </main>}

    {draftFilters && <Modal label="Filters" className="filter-dialog" portal={filterPortal} dismiss={() => setDraftFilters(null)}>
      <div className="dialog-head"><h2>Filters</h2><button className="icon-button" aria-label="Close filters" onClick={() => setDraftFilters(null)}><X /></button></div>
      <div className="filter-fields">
        {filterFields.map(({ key, label, options }) => <div className="filter-field" key={key}>
          <label htmlFor={`filter-${key}`}>{label}</label>
          <Dropdown id={`filter-${key}`} label={label} className="field-trigger" value={draftFilters[key]} options={options} portal={filterPortal} onChange={(value) => setDraftFilters({ ...draftFilters, [key]: value })} />
        </div>)}
      </div>
      <div className="dialog-actions"><button className="text-button" disabled={!Object.values(draftFilters).some(Boolean)} onClick={() => setDraftFilters(noFilters)}>Clear filters</button><button className="primary-button" onClick={() => { update(draftFilters); setDraftFilters(null); }}>Show results</button></div>
    </Modal>}

    {(screenDetail || flowDetail) && <Modal
      key={flowDetail?.flow.id ?? screenDetail?.screen.id}
      label={flowDetail?.flow.title ?? screenDetail?.screen.title ?? 'Reference'}
      className={flowDetail ? 'detail-dialog flow-dialog' : 'detail-dialog'}
      dismiss={close}
      onStep={flowDetail ? (amount) => setStep(flowIndex + amount) : undefined}
    >
      <div className="dialog-head"><span>{flowDetail ? 'Flow' : isGalleryImage ? 'Source image' : focusedRegion?.element ?? 'Screen'}</span><button className="icon-button" aria-label="Close details" onClick={close}><X /></button></div>
      {screenDetail && <div className="detail-body">
        <h2>{screenDetail.screen.title}</h2><a className="text-button detail-app-link" href={appPath(screenDetail.app)}>{screenDetail.app.name} <ArrowUpRight /></a>
        {isGalleryImage && <p>{screenDetail.screen.imageKind === 'promo' ? 'Publisher preview from the source gallery.' : 'This source image is awaiting review.'}</p>}
        <div className="detail-media"><Capture screen={screenDetail.screen} region={focusedRegion} /></div>
        {screenDetail.screen.capture && <p>{screenDetail.screen.capture.device}{screenDetail.screen.capture.version && ` · Version ${screenDetail.screen.capture.version}`}</p>}
        {screenDetail.screen.origin === 'publisher-render' && <p>Publisher UI test render with sample content.</p>}
        {screenDetail.screen.origin === 'publisher-screenshot' && <p>Reviewed screenshot from the app publisher.</p>}
        {screenDetail.screen.rights && <p>Image credit: <a href={screenDetail.screen.rights.evidence} target="_blank" rel="noreferrer">{screenDetail.screen.rights.credit}</a></p>}
        {screenDetail.screen.description && <p>{screenDetail.screen.description}</p>}
        {screenLabels.length > 0 && <div className="element-tags">{screenLabels.map((label) => <span key={label}>{label}</span>)}</div>}
        <div className="detail-actions">{!isGalleryImage && saveButton(`screen:${screenDetail.screen.id}`)}<button className="icon-button" aria-label="Copy link" title="Copy link" onClick={copyLink}><Link2 size={18} /></button>
          {!isGalleryImage && screenDetail.screen.media.kind === 'image' && <button className="icon-button" aria-label="Copy screenshot" title="Copy screenshot" onClick={() => void copyScreenImage(screenDetail.screen)}><Copy size={18} /></button>}
          {screenDetail.screen.source && <a className="text-button" href={screenDetail.screen.source} target="_blank" rel="noreferrer"><Git size={17} />{screenDetail.screen.source.startsWith('https://github.com/') ? 'Source repository' : 'Screenshot source'} <ArrowUpRight /></a>}</div>
        {!isGalleryImage && collectionPicker(`screen:${screenDetail.screen.id}`)}
        {relatedFlows.length > 0 && <><h3>Appears in</h3>{relatedFlows.map((flow) => <button className="related-flow" key={flow.id} onClick={() => open(flowTarget(flow), flow.steps.findIndex((step) => step.screenId === screenDetail.screen.id))}><Route />{flow.title}<ChevronRight /></button>)}</>}
      </div>}
      {flowDetail && <div className="detail-body flow-body">
        <div className="flow-description"><h2>{flowDetail.flow.title}</h2><p>{flowDetail.app.name} · {flowDetail.flow.steps.length} steps{!flowDetail.app.sample && ' · Illustrated walkthrough'}</p></div>
        <div className="flow-view">
          <div className="detail-media">{activeScreen && <Capture screen={activeScreen} />}</div>
          <div className="flow-controls">
            <span className="step-count">Step {flowIndex + 1} of {flowDetail.flow.steps.length}</span>
            <h3>{activeScreen?.title}</h3>
            <p aria-live="polite">{activeStep?.action}</p>
            <div className="step-controls">
              <button className="secondary-button" disabled={flowIndex === 0} onClick={() => setStep(flowIndex - 1)}><ChevronLeft /> Previous</button>
              <button className="secondary-button" disabled={flowIndex === flowDetail.flow.steps.length - 1} onClick={() => setStep(flowIndex + 1)}>Next <ChevronRight /></button>
            </div>
            <ol className="steps">{flowDetail.flow.steps.map((step, index) => <li key={index}><button aria-current={index === flowIndex ? 'step' : undefined} onClick={() => setStep(index)}><span>{index + 1}</span>{flowDetail.app.screens.find((screen) => screen.id === step.screenId)?.title}</button></li>)}</ol>
            <div className="detail-actions">{saveButton(`flow:${flowDetail.flow.id}`)}<button className="secondary-button" onClick={copyLink}><Link2 /> Copy link</button></div>
          </div>
        </div>
        {collectionPicker(`flow:${flowDetail.flow.id}`)}
      </div>}
      {toastContent()}
    </Modal>}
    {!screenDetail && !flowDetail && toastContent()}
  </>;
}
