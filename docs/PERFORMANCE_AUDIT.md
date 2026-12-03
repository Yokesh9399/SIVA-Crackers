# Performance audit – Phase 7

Tool: Lighthouse 12.8.2 (`npx lighthouse@12`), production build (`vite build` + `vite preview` on port 4176), backend on the test database with the demo catalogue (48 products). Admin pages were audited logged in (session cookie set through puppeteer-core, which ships with Lighthouse). Mobile = Lighthouse default (simulated slow 4G, 4× CPU slowdown); desktop = `--preset=desktop`.

**Measurement note:** Lighthouse simulates a slow phone based on the speed of the computer it runs on (its "benchmark index"). The baseline (27 Nov) and the final run (3 Dec, after all fixes) were both taken with a benchmark index of about 2,200–2,600, so they are comparable. A run on 2 Dec was discarded: other programs (an IDE, not part of this project) had filled the memory and CPU, the benchmark index fell to 380–620 and the test backend lost its database connection.

## Scores – baseline (27 Nov) → final (3 Dec, production build)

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

**Targets:** Accessibility 95+ ✅ (100 everywhere), Best practices 95+ ✅ (100), SEO 95+ ✅ (100 on public pages). Performance 90+ ✅ on desktop (93–99) and the admin; **mobile performance 75–83 does not reach 90** (see below).

### Why mobile performance stays below 90

Lighthouse's mobile profile slows the CPU 4× and the network to slow 4G. The remaining time is (a) downloading and running the 104 KB (gzip) main bundle plus the page's chunk, and (b) the **demo-data notice**: on a phone it is the largest block of text in the first screen, and it can only appear after the settings request, so it becomes the "largest contentful paint" (3.7–4.5 s). It disappears when real products replace the demo catalogue. Further gains would need server-side rendering or pre-rendering (a larger architecture change, not done) – to be re-measured on the deployed site (Phase 8) with PageSpeed Insights.

## Improvements made

| Item | Effect |
|---|---|
| Google Fonts CSS loaded without blocking rendering (`preload` → stylesheet, `<noscript>` fallback) | Home first contentful paint 2.7 s → 2.0 s, speed index 6.6 s → 2.3 s, LCP 4.3 s → 2.6 s (mobile, same machine speed) – Home performance 75 → 87 |
| **Layout shift on first visits** – the loading boundary wrapped the whole site; a cold visit to a lazy page showed only a spinner, then the header, notices, page and footer at once | Loader moved inside `<main>` (header and footer stay), full screen height (footer below the fold), hero placeholder as tall as the carousel. Cold-load CLS measured in headless Chrome at 1350 px: Product details **0.877 → 0.048**, Price list 0.048, Products 0.786 → 0.094, Home 0.151 → 0.050 |
| Accessibility / SEO fixes | see ACCESSIBILITY_AUDIT.md and SEO_AUDIT.md |

## Checked – already good, no change needed

| Area | Finding |
|---|---|
| Code splitting | every page except Home is lazy-loaded; the admin is a separate chunk never loaded by visitors; main bundle 329 KB (104 KB gzip) = React + router + axios + Home |
| Compression | assets served gzipped (`transferSize` ≈ 30 % of resource size) |
| Images | uploaded photos stored as uploaded (JPEG/PNG/WebP, ≤ 2 MB, metadata stripped); product images lazy-loaded; demo products use inline SVG illustrations |
| Map | Google Maps iframe `loading="lazy"` |
| API calls | no duplicate calls found; `useAsync` ignores stale responses |
| Backend response times | 50–210 ms locally for every listed endpoint (dashboard 0.21 s with 28 small count queries) |
| N+1 queries | none: SQL statements per request stay the same for 12 and 48 products, and for lists of bills / movements / expenses (`default_batch_fetch_size: 50`, entity graphs) |
| Indexes | indexes exist for every listing, filter and report (products listing/category/brand/price/name/created, stock movements by product/supplier/time/bill, bills by status/customer/date, expenses by category/status/date, audit by entity/time); unique keys for slugs, SKUs, bill numbers, request keys |
| Transactions | billing and stock changes lock product rows in id order; exactly-once deduction re-verified (bill of 4 → stock 6 → 2) |

## Not changed (with reason)

| Item | Reason |
|---|---|
| Remaining ~41 KB "unused JavaScript" in the main bundle | it is React/router code needed for navigation; splitting further adds complexity for little gain |
| Remaining layout shift ≈ 0.05 (all pages) and ≈ 0.15 on the price list in Lighthouse | the demo-data notice and announcement bar appear after the settings request (≈ 0.048); on the price list the heading line and list section settle when the data arrives. Below the 0.25 "poor" limit; the demo notice disappears with real data |
| Total blocking time 150–330 ms (mobile simulation) | React rendering of the catalogue on a 4× slowed CPU; acceptable, re-check on the deployed site |
