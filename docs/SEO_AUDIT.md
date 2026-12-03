# SEO audit – Phase 7

## Before (27 Nov 2026)

- One site-wide `<title>` pattern and the same meta description on every page.
- No canonical URLs, no Open Graph / social tags, no structured data.
- No `robots.txt`, no sitemap.
- The 404 page, login, register, account and estimate pages could be indexed.
- Lighthouse SEO 91 on public pages (robots.txt missing).

## Changes

| Item | Implementation |
|---|---|
| Titles | "<page> \| SIVA Crackers" on every page; product, category, brand and legal pages use their own name |
| Descriptions | one per page, written from facts only (no hours, phone numbers, ratings, GST or licences); product pages: name, category, brand, indicative price; the description in `index.html` is **updated**, never duplicated (regression check) |
| Canonical | absolute URL without query string (`VITE_SITE_URL` in production, otherwise the current origin) |
| Social | `og:site_name`, `og:type`, `og:title`, `og:description`, `og:url`, `og:image` (product photo or logo), `twitter:card` |
| noindex | login, register, account, estimate, 404 (`noindex, follow`, no canonical); the admin keeps `noindex, nofollow` and is disallowed in robots.txt |
| robots.txt | `/robots.txt` from the backend: allows the website, disallows `/admin`, `/account`, `/login`, `/register`, `/estimate`, `/api/`; points to the sitemap |
| Sitemap | `/sitemap.xml` from the backend: 11 public pages + every active category and brand + every product shown on the website, with `lastmod`; hidden/inactive products, admin and private pages never included (79 URLs with the demo catalogue) |
| Structured data | `Store` on the homepage from Business Settings fields that are filled in (name, address parts; phone/email only if saved); `BreadcrumbList` on product pages. No reviews, ratings or opening hours |
| Status codes / 404 | unknown product → not-found page; unknown routes → 404 page with `noindex`. **Limitation:** a single-page app served as static files returns HTTP 200 for unknown paths; a real 404 status needs server rules (Phase 8) |
| Clean URLs | `/products/<slug>`, `/categories/<slug>`, `/brands/<slug>`, `/legal/<slug>` (unchanged) |
| Images | every `<img>` has `alt` (scan) |

## Verification

- `SeoIT` (backend): robots rules and sitemap link, URL count = pages + active categories + active brands + visible products, hidden product removed, spoofed Host header cannot inject markup.
- `useDocumentTitle.test.jsx` (frontend): title, description, canonical, Open Graph, noindex, JSON-LD, single description tag, admin noindex never removed.
- Browser regression (`frontend/scripts/regression-check.js`) on every public route: description present (40–220 characters), canonical on public pages, noindex on private pages, different descriptions on the main pages.
- Lighthouse SEO (final run, 3 Dec 2026): Home, All products, Product details and Price list **91 → 100** on mobile and desktop. Admin pages stay low on purpose (noindex).

## For Phase 8

Set `APP_PUBLIC_SITE_URL` (backend) and `VITE_SITE_URL` (frontend build) to the real domain; forward `/robots.txt` and `/sitemap.xml` to the backend; submit the sitemap in Google Search Console; configure real 404 responses for unknown paths if the host supports it.

## Round 2 (3 Dec 2026, after the performance changes)

- Lighthouse SEO **100** on Home, All products, Product details and Price list (mobile and desktop); admin pages stay `noindex, nofollow` (66 by design).
- Public regression on the final build: **2306 / 2306** (titles, descriptions 40–220 characters, canonical on public pages, `noindex` on private ones, unique descriptions, every internal link resolves, 404 page).
- The price list keeps its full text in the page (no deferred rendering there), so search engines and copy-paste see every product.
- Faster pages help Google's page-experience signals; the real measurement is PageSpeed Insights on the live domain (Phase 8).
