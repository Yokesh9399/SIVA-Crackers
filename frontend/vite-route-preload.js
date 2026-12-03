/**
 * Vite build plugin (Phase 7 performance): start downloading the code of the page being opened right away.
 *
 * Pages other than Home are lazy-loaded, so normally the browser downloads the main code, runs it, and only then
 * learns which page file it needs – one extra network round trip before the page can appear (slow on phones).
 * This plugin adds a tiny script to index.html with a list "address pattern → files of that page". When the HTML
 * loads, the script adds <link rel="modulepreload"> for the files of the current address, so they download in
 * parallel with the main code. Nothing else changes: React still loads the page the normal way, now from cache.
 *
 * The admin is deliberately left out (it is never preloaded for website visitors).
 *
 * It also preloads the self-hosted Latin font files used on the first screen (Inter for text, Poppins bold and
 * extra-bold for headings), so text is drawn in its final font straight away instead of changing (and moving) later.
 */
const PRELOAD_FONTS = [/inter-latin-wght-normal/, /poppins-latin-700-normal/, /poppins-latin-800-normal/];
const ROUTES = [
  ['^/products/?$', 'src/pages/ProductsPage.jsx'],
  ['^/products/[^/]+/?$', 'src/pages/ProductDetailPage.jsx'],
  ['^/categories/?$', 'src/pages/CategoriesPage.jsx'],
  ['^/categories/[^/]+/?$', 'src/pages/CategoryProductsPage.jsx'],
  ['^/brands/?$', 'src/pages/BrandsPage.jsx'],
  ['^/brands/[^/]+/?$', 'src/pages/BrandProductsPage.jsx'],
  ['^/price-list/?$', 'src/pages/PriceListPage.jsx'],
  ['^/estimate/?$', 'src/pages/EstimatePage.jsx'],
  ['^/about/?$', 'src/pages/AboutPage.jsx'],
  ['^/contact/?$', 'src/pages/ContactPage.jsx'],
  ['^/safety/?$', 'src/pages/SafetyPage.jsx'],
  ['^/legal/[^/]+/?$', 'src/pages/LegalPage.jsx'],
  ['^/login/?$', 'src/pages/LoginPage.jsx'],
  ['^/register/?$', 'src/pages/RegisterPage.jsx'],
  ['^/account/?$', 'src/pages/AccountPage.jsx'],
];

export default function routePreload() {
  let base = '/';
  return {
    name: 'siva-route-preload',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        const chunks = Object.values(bundle).filter((c) => c.type === 'chunk');
        const entry = chunks.find((c) => c.isEntry);
        // Files the main entry already loads (Vite preloads them itself).
        const withEntry = new Set([entry.fileName, ...entry.imports]);
        const pageFiles = (chunk) => {
          const files = [];
          const walk = (c) => {
            if (!c || files.includes(c.fileName) || withEntry.has(c.fileName)) return;
            files.push(c.fileName);
            c.imports.forEach((f) => walk(bundle[f]));
          };
          walk(chunk);
          return files;
        };
        const map = ROUTES.map(([pattern, module]) => {
          const chunk = chunks.find((c) => c.facadeModuleId?.replace(/\\/g, '/').endsWith(module));
          if (!chunk) this.error?.(`route-preload: no chunk for ${module}`);
          return chunk ? [pattern, pageFiles(chunk)] : null;
        }).filter(Boolean);

        const script =
          `(function(){var m=${JSON.stringify(map)},p=location.pathname;` +
          'for(var i=0;i<m.length;i++){if(new RegExp(m[i][0]).test(p)){' +
          `m[i][1].forEach(function(f){var l=document.createElement('link');l.rel='modulepreload';l.href=${JSON.stringify(base)}+f;document.head.appendChild(l);});` +
          'break;}}})();';
        const fonts = Object.values(bundle)
          .filter((a) => a.type === 'asset' && a.fileName.endsWith('.woff2') && PRELOAD_FONTS.some((re) => re.test(a.fileName)))
          .map((a) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + a.fileName, crossorigin: '' },
            injectTo: 'head',
          }));
        if (fonts.length !== PRELOAD_FONTS.length) this.error?.('route-preload: expected font files not found');
        return [...fonts, { tag: 'script', children: script, injectTo: 'head' }];
      },
    },
  };
}
