import { ArrowOut as ArrowUpRight, ArrowRight, Bookmark, Component, Grid2X2, Images, Route, Person } from './Icons';
import { Appearance } from './Appearance';
import { Capture } from './Capture';
import { appPath } from './App';
import { catalog } from './catalog';
import './landing.css';

const entryPoints = [
  { title: 'Apps', description: 'Browse native Android apps.', href: '/explore', icon: Grid2X2 },
  { title: 'Screens', description: 'Find a screen by pattern.', href: '/explore?view=screens', icon: Images },
  { title: 'Flows', description: 'Follow an interaction step by step.', href: '/explore?view=flows', icon: Route },
  { title: 'UI elements', description: 'Compare component examples.', href: '/explore?view=elements', icon: Component },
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
      <nav aria-label="Main navigation"><a href="/explore?view=saved" className="landing-saved" aria-label="Saved"><span>Saved</span><Bookmark size={17} /></a><a href="/explore" className="primary-button landing-explore" aria-label="Explore"><span>Explore</span><ArrowUpRight /></a><Appearance /><a className="icon-button settings-link" href="/settings" aria-label="Account settings"><Person size={23} /></a></nav>
    </div></header>
    <main id="home-main">
      <section className="landing-wrap landing-hero">
        <div className="landing-copy">
          <h1>A reference library for native design.</h1>
          <p>Real Android screens, flows, and Material design patterns.</p>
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
        <div className="landing-discover-intro"><h2>Find a reference for what you’re building.</h2><p>Apps, screens, flows, and components.</p></div>
        <div className="landing-paths">{entryPoints.map(({ title, description, href, icon: Icon }) => <a href={href} key={title}>
          <Icon size={22} /><div><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={18} />
        </a>)}</div>
      </section>
    </main>
    <footer className="landing-footer"><div className="landing-wrap"><a className="brand" href="/"><img src="/mark.svg" alt="" /><span>Native Index</span></a><a href="https://github.com/r69shabh/native-index/blob/main/CONTRIBUTING.md" className="text-button">Contribute <ArrowUpRight /></a></div></footer>
  </div>;
}
