import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope/wght.css';
import { App } from './App';
import { Landing } from './Landing';
import './style.css';

const Settings = lazy(() => import('./Settings').then(({ Settings }) => ({ default: Settings })));
const isSettings = location.pathname.replace(/\/$/, '') === '/settings';
const isLanding = location.pathname === '/' && !location.search;
if (!isLanding && location.pathname === '/') {
  history.replaceState(history.state, '', '/explore' + location.search + location.hash);
}
createRoot(document.getElementById('root')!).render(isSettings ? <Suspense fallback={null}><Settings /></Suspense> : isLanding ? <Landing /> : <App />);
