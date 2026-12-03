import { StrictMode, startTransition } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { cachedGet } from './services/publicCache.js';
// Fonts are served from this website (no request to Google Fonts): Inter for text, Poppins for headings.
import './fonts.css';
import './index.css';

const root = createRoot(document.getElementById('root'));
// The first render runs as a transition: React splits the work into short pieces instead of one long task, so the
// phone stays responsive while the page is built (Lighthouse "total blocking time").
const render = () =>
  startTransition(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );

// Public pages: index.html already started the shared reads while this code was downloading. Before the first paint
// we wait – at most 1 second – only for what decides the layout at the top of the page: the shop settings (demo-data
// notice, announcement bar) and, on the homepage, the hero banners. The page then appears complete instead of
// placeholders that are replaced a moment later (no layout shift). Other early reads (categories, brands, price list)
// do not hold up the first paint; they are picked up when they arrive.
const early = window.__SIVA_PREFETCH__;
const firstPaint = ['/public/settings', '/public/banners'].filter((path) => early?.[path]);
if (firstPaint.length) {
  const answers = Promise.all(firstPaint.map((path) => cachedGet(path).catch(() => null)));
  Promise.race([answers, new Promise((resolve) => setTimeout(resolve, 1000))]).then(render);
} else {
  render();
}
