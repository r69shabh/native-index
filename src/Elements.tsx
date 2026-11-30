import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Component } from 'lucide-react';
import type { CatalogApp, Capture } from './catalog';
import type { Region } from './catalog-policy';
import { captureSource } from './Capture';

export type ElementExample = { app: CatalogApp; screen: Capture; region: Region };
export type ElementGroup = { label: string; examples: ElementExample[] };

const families: Record<string, string[]> = {
  Navigation: ['Navigation bar', 'Floating toolbar', 'Top app bar'],
  Controls: ['Button group', 'Floating action button', 'Filter chip', 'Segmented control', 'Selection tile', 'Slider', 'Playback controls'],
  'Search & input': ['Search bar', 'Text field'],
  'Content & feedback': ['Card', 'Comment thread', 'Segmented list', 'Calendar strip', 'Mini player', 'Progress indicator', 'Bottom sheet'],
};

function ElementCrop({ screen, region }: { screen: Capture; region: Region }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (screen.media.kind !== 'image') return null;
  const { width, height } = screen.media;
  const src = captureSource(screen);
  const ratio = width * region.width / (height * region.height);
  if (!src || failedSrc === src) return <span className="capture-unavailable">Image unavailable</span>;
  return <span className="element-crop" style={{ aspectRatio: ratio, width: `min(100%, ${Math.min(330, ratio * 176)}px)` }}>
    <img src={src} alt="" width={width} height={height} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} style={{
      width: `${100 / region.width}%`,
      insetInlineStart: `${-100 * region.x / region.width}%`,
      top: `${-100 * region.y / region.height}%`,
    }} />
  </span>;
}

export function Elements({ groups, selected, select, open }: {
  groups: ElementGroup[];
  selected?: string;
  select: (value?: string) => void;
  open: (screen: Capture, element: string) => void;
}) {
  if (selected) {
    const group = groups.find((entry) => entry.label === selected);
    const appCount = new Set(group?.examples.map(({ app }) => app.id)).size;
    return <section className="component-detail">
      <button className="text-button" onClick={() => select()}><ArrowLeft /> All UI elements</button>
      <h2>{selected}</h2>
      {appCount > 0 && <p className="component-coverage">{appCount} {appCount === 1 ? 'app' : 'apps'}</p>}
      <div className="element-grid">{group?.examples.map(({ app, screen, region }, index) => <button
        className="element-tile" key={screen.id + index}
        aria-label={`View ${selected} in ${app.name}, ${screen.title}`}
        onClick={() => open(screen, selected)}
      >
        <span className="element-preview"><ElementCrop screen={screen} region={region} /></span>
        <span className="tile-caption"><span><strong>{app.name}</strong><small>{screen.title}</small></span><ArrowUpRight size={18} /></span>
      </button>)}</div>
    </section>;
  }
  const known = new Set(Object.values(families).flat());
  const buckets = Object.entries({ ...families, Other: groups.map(({ label }) => label).filter((label) => !known.has(label)) });
  return <div className="element-index">{buckets.map(([family, labels]) => {
    const items = labels.flatMap((label) => groups.find((group) => group.label === label) ?? []);
    if (!items.length) return null;
    return <section key={family}>
      <h2>{family}</h2>
      <div className="element-grid">{items.map(({ label, examples }) => <button className="element-tile" key={label} onClick={() => select(label)}>
        <span className="element-preview"><ElementCrop screen={examples[0].screen} region={examples[0].region} /></span>
        <span className="tile-caption"><span><strong>{label}</strong><small>{examples.length} {examples.length === 1 ? 'example' : 'examples'}</small></span><Component size={18} /></span>
      </button>)}</div>
    </section>;
  })}</div>;
}
