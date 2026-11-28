import { ArrowRight, ArrowUpRight, Bookmark, Component, Grid2X2, Images, Route } from 'lucide-react';
import { Appearance } from './Appearance';
import { Capture } from './Capture';
import { appPath } from './App';
import { catalog } from './catalog';
import './landing.css';

const entryPoints = [
  { title: 'Apps', description: 'Browse the Android catalog by category and design style.', href: '/explore', icon: Grid2X2 },
  { title: 'Screens', description: 'Find examples of the screen you’re working on.', href: '/explore?view=screens', icon: Images },
  { title: 'Flows', description: 'Walk through the steps behind a finished interaction.', href: '/explore?view=flows', icon: Route },
  { title: 'UI elements', description: 'See how the same component works in different contexts.', href: '/explore?view=elements', icon: Component },
];
const showcase = [
  { id: 'pixelplayer', title: 'Now playing' },
  { id: 'fern', title: 'System overview', theme: 'Light' },
  { id: 'facedown', title: 'Focus timer' },
];

export function Landing() {
  const previews = showcase.flatMap(({ id, title, theme }) => {
    const app = catalog.find((entry) => entry.id === id);
    const screen = app?.screens.find((entry) => entry.title === title && (!theme || entry.theme === theme));
    return app && screen ? [{ app, screen }] : [];
  });
  return <div className="landing">
    <a href="#home-main" className="skip-link">Skip to main content</a>
    <header className="landing-header"><div className="landing-wrap landing-nav">
      <a className="brand" href="/" aria-label="Native Index home"><img src="/mark.svg" alt="" /><span>Native Index</span></a>
      <nav aria-label="Main navigation"><a href="/explore?view=saved" className="landing-saved" aria-label="Saved"><span>Saved</span><Bookmark size={17} /></a><a href="/explore" className="primary-button">Explore <ArrowUpRight /></a><Appearance /></nav>
    </div></header>
    <main id="home-main">
      <section className="landing-wrap landing-hero">
        <div className="landing-copy">
          <h1>A reference library for native design.</h1>
          <p>Explore Android apps, study Material 3 Expressive patterns, and follow the flows that bring screens together.</p>
          <a href="/explore" className="primary-button">Explore the library <ArrowRight /></a>
          <span className="landing-free">Free to browse</span>
        </div>
        <div className="landing-art">
          <div className="landing-art-phones">
            {previews.map(({ app, screen }) => <a key={app.id} href={appPath(app)} aria-label={`Explore ${app.name}`}><Capture screen={screen} /></a>)}
          </div>
          {previews.length > 0 && <span className="landing-art-note">Verified app screens</span>}
        </div>
      </section>
      <section className="landing-wrap landing-discover">
        <div className="landing-discover-intro"><h2>Find a reference for what you’re building.</h2><p>Start with a whole app, a single screen, or a specific UI pattern.</p></div>
        <div className="landing-paths">{entryPoints.map(({ title, description, href, icon: Icon }) => <a href={href} key={title}>
          <Icon size={22} /><div><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={18} />
        </a>)}</div>
      </section>
    </main>
    <footer className="landing-footer"><div className="landing-wrap"><a className="brand" href="/"><img src="/mark.svg" alt="" /><span>Native Index</span></a><a href="https://github.com/r69shabh/native-index/blob/main/CONTRIBUTING.md" className="text-button">Contribute <ArrowUpRight /></a></div></footer>
  </div>;
}
