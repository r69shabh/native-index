import { createRoot } from 'react-dom/client';
import '@fontsource-variable/roboto-flex';
import { App } from './App';
import { Landing } from './Landing';
import './style.css';

const isLanding = location.pathname === '/' && !location.search;
if (!isLanding && location.pathname === '/') {
  history.replaceState(history.state, '', '/explore' + location.search + location.hash);
}
createRoot(document.getElementById('root')!).render(isLanding ? <Landing /> : <App />);
