# Performance audit – Phase 7

Tool: Lighthouse 12.8.2 (`npx lighthouse@12`), production build (`vite build` + `vite preview` on port 4176), backend on the test database with the demo catalogue (48 products). Admin pages were audited logged in (session cookie set through puppeteer-core, which ships with Lighthouse). Mobile = Lighthouse default (simulated slow 4G, 4× CPU slowdown); desktop = `--preset=desktop`.

**Measurement note:** Lighthouse simulates a slow phone based on the speed of the computer it runs on (its "benchmark index"). The baseline (27 Nov) and the final run (3 Dec, after all fixes) were both taken with a benchmark index of about 2,200–2,600, so they are comparable. A run on 2 Dec was discarded: other programs (an IDE, not part of this project) had filled the memory and CPU, the benchmark index fell to 380–620 and the test backend lost its database connection.

## Final result – mobile performance work (3 Dec 2026, round 2)

**Method (round 2):** single Lighthouse runs on this machine varied by up to ±10 points (benchmark index 1,600–3,500 while other programs were running), so every number below is the **median of 3 runs**, and "before" and "after" were measured **in the same session, alternating runs**: the last commit (`be7b2c1`, built from `git archive` into a temporary folder, served on port 4177) against the new build (port 4176), same backend, same test database. Raw reports: Lighthouse JSON in the session scratchpad (not committed).

| Page (mobile) | Before – performance | **After – performance** | Before → after: LCP · TBT · CLS | Accessibility / Best practices / SEO (after) |
|---|---:|---:|---|---|
| Home | 81 | **94** | 2.5 s → 2.7 s · 304 → 36 ms · 0.171 → **0.000** | 100 / 100 / 100 |
| All products | 76 | **91** | 4.5 s → 3.0 s · 70 → 56 ms · 0.138 → **0.000** | 100 / 100 / 100 |
| Product details | 78 | **91** | 4.3 s → 3.1 s · 70 → 39 ms · 0.138 → **0.000** | 100 / 100 / 100 |
| Price list | 85 | **92** | 2.5 s → 3.0 s · 48 → 47 ms · 0.151 → **0.000** | 100 / 100 / 100 |

Individual runs after the change: Home 93/94/94, All products 91/91/92, Product details 91/92/91, Price list 92/92/92 (before: 81/76/85, 76/76/88, 78/78/78, 85/83/91). Note on Home and Price list LCP: in the "before" runs the Google Fonts stylesheet took several seconds, so text was painted early in the system font and then changed font (the layout shift of 0.15–0.17); the new build paints in the final font straight away.

Desktop (after, single run): Home, All products, Product details, Price list and Admin login **100 / 100 / 100 / 100** (admin login SEO 66 – `noindex` on purpose). Mobile admin login 92. Logged-in admin pages on mobile (14 pages: dashboard, products, new product, billing, bills, inventory, stock history, customers, expenses, reports, staff, settings, content): performance 87–91, **accessibility 100 and best practices 100 on every page**.

**Targets (mobile): Performance 90+ ✅ on all four public pages · Accessibility 95+ ✅ (100) · Best practices 95+ ✅ (100) · SEO 95+ ✅ (100).** Measured locally on `vite preview` (HTTP/1.1, no CDN); to be re-measured on the deployed site in Phase 8 (PageSpeed Insights).

### What was slowing phones down (measured, round 2)

| # | Finding | Evidence |
|---|---|---|
| R1 | **Duplicate API requests** – categories were requested 3× and brands 2× on the same page (header menu, footer and page each asked) | Lighthouse network list: Home made 3 × `/public/categories`, 2 × `/public/brands` |
| R2 | **Waterfall:** the shop settings, banners and lists were requested only after all JavaScript had downloaded and run, so the main text (demo-data notice, hero heading) appeared at 4.1–4.5 s | LCP element = demo-data notice / hero `h1`, "element render delay" 0.7–1.3 s |
| R3 | **Layout shift from the notices:** the page was painted once before the settings arrived; the demo-data notice and announcement bar then pushed everything down | layout-shift sources: `main` moved 16 px |
| R4 | **Layout shift from fonts:** Google Fonts arrived after the first paint; the announcement text re-wrapped and the bar grew | shift sources: `fonts.gstatic.com/…woff2` |
| R5 | Lazy page code started downloading only after the main code had run (one extra round trip) | Price list: page chunk requested after `index.js` finished |
| R6 | The homepage hero heading faded in from `opacity: 0` | LCP counted only after the animation |
| R7 | Main-thread work on the homepage: 2,400 elements (1,410 of them SVG drawings), all styled and laid out at once; ~270 firework-drawing elements created on phones although hidden there | `long-animation-frame` measurements, DOM count by section |
| R8 | An 83 KB extended-Latin font file was downloaded on every page with prices, only for the ₹ sign | network list (`inter-latin-ext`) |

### Changes (round 2)

| Change | Files | Effect |
|---|---|---|
| Shared cache for public reads: one request per address per page, reused for one minute, **cleared automatically after any change made through the API** (admin edits show at once) | `services/publicCache.js` (new), `catalogService.js`, `settingsService.js`, `productService.js` | R1 – each API address now requested once (verified in the browser: settings, categories, brands, banners once each) |
| Early requests: a small script in `index.html` starts the public reads the page needs (settings, categories, brands; banners on Home; price list on the price list) **while the app code downloads**; the app uses each answer once and falls back to a normal request if one fails. Skipped in the admin, in mock mode and when the API is on another address | `index.html`, `publicCache.js` | R2 |
| First paint waits (at most 1 s) only for the shop settings and, on Home, the banners – what decides the layout at the top; data already available is rendered immediately (`useAsync(fn, deps, initialData)`), the first render runs as a React transition (split into short tasks) | `main.jsx`, `context/SettingsContext.jsx`, `hooks/useAsync.js`, `pages/HomePage.jsx`, `PriceListPage.jsx`, `Footer.jsx`, `MobileMenu.jsx`, `CategoriesPage.jsx`, `BrandsPage.jsx` | R2, R3 – CLS 0.000; Home TBT 304 → 36 ms |
| **Self-hosted fonts** (Inter variable + Poppins 500–800, SIL OFL, from the `@fontsource` packages), Latin only, the three first-screen files preloaded by the build; **no request to Google Fonts any more** | `src/fonts.css` (new), `main.jsx`, `index.css`, `index.html`, `vite-route-preload.js` | R4, R8 – no font layout shift; no third-party connection; ₹ uses the device font |
| Build plugin: the page being opened starts downloading its own code together with the main code (`<link rel="modulepreload">` chosen by address) | `vite-route-preload.js` (new), `vite.config.js` | R5 |
| First hero slide shown without the fade-in (later slides still animate) | `HeroCarousel.jsx` | R6 |
| Homepage sections below the first screen use `content-visibility: auto` (`render-later` utility – skipped until near the screen; still in the page for screen readers, search engines, find-in-page and printing); firework drawings are not created on phones, where they were hidden anyway | `index.css`, `HomePage.jsx`, `FireworksBackdrop.jsx`, `hooks/useMediaQuery.js` (new) | R7 |

### Tried and not kept (measured)

| Experiment | Result | Decision |
|---|---|---|
| No font preload (fonts load when first used) | Home 94 → 87, first paint 2.2 → 2.9 s, CLS 0.02 again | preload kept |
| Wait for **all** early requests (incl. categories, brands, price list) before the first paint | no gain on price list; delays first paint when a list is slow | only settings + banners |
| Group shared code into one "common" chunk (Rolldown `codeSplitting.groups`) | either one 58 KB file with admin-only code, or 15 extra tiny icon files preloaded on every page | reverted (default splitting) |
| `content-visibility` on the price list categories | the copied / `innerText` price list missed the categories further down (caught by the regression check "price list shows all 48 products") | removed from the price list – it is a document people copy and print; no score change (92 either way) |

### Remaining (honest limits)

- Mobile **first contentful paint 2.1–2.3 s** and **LCP 2.7–3.1 s** in the simulation: a client-rendered React site has to download and run ~140 KB (gzip) of JavaScript before anything appears. Going further needs pre-rendering / server-side rendering (architecture change, not planned).
- Local preview serves HTTP/1.1 (6 parallel connections); production hosting with HTTP/2 + compression + caching (Phase 8) should do at least as well. Scores must be re-measured on the real domain.
- Lighthouse on this machine varies ±5–10 points between single runs; use medians.
- The two small inline scripts in `index.html` (early requests, page-code preload) must be allowed by hash or nonce if a Content-Security-Policy is added in Phase 8.

## Round 1 – scores baseline (27 Nov) → first fixes (3 Dec, production build)

| Page | Mobile before | **Mobile final** | **Desktop final** |
|---|---|---|---|
| Home | P 75 · A 92 · BP 100 · SEO 91 | P 82 · A 100 · BP 100 · SEO 100 | P 97 · A 100 · BP 100 · SEO 100 |
| All products | P 90 · A 94 · BP 100 · SEO 91 | P 75 · A 100 · BP 100 · SEO 100 | P 96 · A 100 · BP 100 · SEO 100 |
| Product details | P 86 · A 96 · BP 100 · SEO 91 | P 83 · A 100 · BP 100 · SEO 100 | P 97 · A 100 · BP 100 · SEO 100 |
| Price list | P 85 · A 96 · BP 100 · SEO 91 | P 81 · A 100 · BP 100 · SEO 100 | P 93 · A 100 · BP 100 · SEO 100 |
| Admin login | P 92 · A 95 · BP 100 · SEO 54* | P 96 · A 100 · BP 100 · SEO 66* | P 99 · A 100 · BP 100 · SEO 66* |
| Admin dashboard (logged in) | – | P 92 · A 100 · BP 100 · SEO 69* | P 86 · A 100 · BP 100 · SEO 69* |
| Admin billing (logged in, 3 Dec run before the last fix) | – | P 89 · A 100 · BP 100 | P 99 · A 100 · BP 100 |

P = Performance, A = Accessibility, BP = Best practices. \* Admin pages are deliberately `noindex, nofollow` and disallowed in robots.txt, so Lighthouse's "blocked from indexing" check fails by design.

After round 1, mobile performance was 75–83 (single runs) – below the 90 target; round 2 (above) closed that gap. The round-1 explanation ("the demo-data notice is the largest element and can only appear after the settings request") was correct about the element, but the delay could be removed without touching the notice: its data is now requested early and the first paint includes it. The notice is unchanged and stays visible while demo data is shown.

## Improvements made (round 1)

| Item | Effect |
|---|---|
| Google Fonts CSS loaded without blocking rendering (`preload` → stylesheet, `<noscript>` fallback) | Home first contentful paint 2.7 s → 2.0 s, speed index 6.6 s → 2.3 s, LCP 4.3 s → 2.6 s (mobile, same machine speed) – Home performance 75 → 87 (superseded in round 2: fonts are now self-hosted and preloaded) |
| **Layout shift on first visits** – the loading boundary wrapped the whole site; a cold visit to a lazy page showed only a spinner, then the header, notices, page and footer at once | Loader moved inside `<main>` (header and footer stay), full screen height (footer below the fold), hero placeholder as tall as the carousel. Cold-load CLS measured in headless Chrome at 1350 px: Product details **0.877 → 0.048**, Price list 0.048, Products 0.786 → 0.094, Home 0.151 → 0.050 |
| Accessibility / SEO fixes | see ACCESSIBILITY_AUDIT.md and SEO_AUDIT.md |

## Checked – already good, no change needed

| Area | Finding |
|---|---|
| Code splitting | every page except Home is lazy-loaded; the admin is a separate chunk never loaded by visitors; main bundle 329 KB (104 KB gzip) = React + router + axios + Home |
| Compression | assets served gzipped (`transferSize` ≈ 30 % of resource size) |
| Images | uploaded photos stored as uploaded (JPEG/PNG/WebP, ≤ 2 MB, metadata stripped); product images lazy-loaded; demo products use inline SVG illustrations |
| Map | Google Maps iframe `loading="lazy"` |
| API calls | round 1 found no duplicates – **wrong**: round 2 found categories requested 3× and brands 2× per page (fixed with the shared cache); `useAsync` ignores stale responses |
| Backend response times | 50–210 ms locally for every listed endpoint (dashboard 0.21 s with 28 small count queries) |
| N+1 queries | none: SQL statements per request stay the same for 12 and 48 products, and for lists of bills / movements / expenses (`default_batch_fetch_size: 50`, entity graphs) |
| Indexes | indexes exist for every listing, filter and report (products listing/category/brand/price/name/created, stock movements by product/supplier/time/bill, bills by status/customer/date, expenses by category/status/date, audit by entity/time); unique keys for slugs, SKUs, bill numbers, request keys |
| Transactions | billing and stock changes lock product rows in id order; exactly-once deduction re-verified (bill of 4 → stock 6 → 2) |

## Not changed (with reason)

| Item | Reason |
|---|---|
| Remaining ~41 KB "unused JavaScript" in the main bundle | it is React/router code needed for navigation; splitting further adds complexity for little gain |
| Layout shift from the notices and fonts | **fixed in round 2** (CLS 0.000 on all four pages) |
| Total blocking time | round 2: 36–56 ms on the four public pages (median, mobile simulation) |
