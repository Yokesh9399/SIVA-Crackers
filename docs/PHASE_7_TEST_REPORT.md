# Phase 7 – Test report (27 Nov – 3 Dec 2026)

Environment: Windows 11, Java 25 (target 21), Node 24, MySQL 8 **test database** `siva_crackers_test` (demo catalogue), Chrome-based in-app browser, Lighthouse 12.8.2. A throwaway OWNER (and test manager/cashier/customer accounts) existed only on the test database and were deleted afterwards. The development database was not used.

## 1. Automated tests

| Suite | Before Phase 7 | After Phase 7 | New tests |
|---|---|---|---|
| Backend unit / web (`mvn test`) | 58 / 58 | 58 / 58 | – |
| Backend MySQL integration (`run-integration-tests.ps1`) | 127 / 127 | **130 / 130** | `SeoIT` 3 (robots rules, sitemap content and count, hidden product excluded, Host-header injection) |
| Frontend component (`npm test`) | 65 / 65 | **82 / 82** | `useDocumentTitle.test.jsx` 6 (metadata, canonical, noindex, JSON-LD, single description tag, admin noindex kept); `MobileMenu.test.jsx` 2 (focus into menu / sheet, Tab kept inside, Escape returns focus); `MainLayout.test.jsx` 1 (header/footer stay while a page loads, full-height loader); round 2: `publicCache.test.js` 5 (one request for parallel readers, early request used once, fallback when it failed, failed answer not kept, cache cleared after any change); `useAsync.test.jsx` 3 (loading state, data already available shown at once, newer answer replaces it) |
| `npm run lint` | clean | clean | – |
| `npm run build` | ✓ | ✓ | – |
| `npm audit` | 0 vulnerabilities | 0 vulnerabilities (3 Dec, after adding the two `@fontsource` font packages; dev-only `cross-spawn` updated earlier the same day) | – |
| Maven dependency scan (OSV, 143 dependencies) | not run | **0 known vulnerabilities** (repeated 3 Dec; control `log4j-core` 2.14.1 detected) | – |

Regression tests were checked to fail without their fix (dialog focus, metadata duplicate).

## 2. Browser regression – public website

`frontend/scripts/regression-check.js` (extended in Phase 7 with SEO checks), run in the browser against the **production build** (`vite preview`), logged out:

| Width | Checks | Result |
|---|---|---|
| 1440 px (full: every route, 12 categories, 8 brands, 48 products, links, not-found) | 1078 | **1078 passed** |
| 1366 px (quick) | 307 | 307 passed |
| 768 px (quick) | 307 | 307 passed |
| 390 px (quick) | 307 | 307 passed |
| 320 px (quick) | 307 | 307 passed |
| **Total** | **2306** | **2306 passed** |

Each page: correct path, `h1`, title, meta description (40–220 chars), canonical (public) or noindex (estimate/login/register/account/404), no error state, **no horizontal overflow**, no broken images, demo notice, no online-sale controls (cart/checkout/buy now/pay/book); API data shown (prices, brands, categories, counts); every internal link resolves.

Interactive workflow (production build, by hand in the browser): search "sparkler" → 4 results, sort price low→high (45 / 90 / 180 / 300, sorted), URL keeps `?search=sparkler&sort=price,asc`; pagination page 2; category filter (resets to page 1, "Showing 1–4 of 4"); product details (description, BreadcrumbList); add to estimate list (header count 1, item listed, noindex); price list Print button calls `window.print()` (header/footer hidden on paper, print header present – the print preview itself was not opened); mobile menu at 390 px (opens, links, Escape closes, focus handling – see fixes); skip link is the first Tab stop with a visible focus outline.

**Round 2 re-run (3 Dec, final production build after the performance changes):** 1440 px **1078 / 1078**, 1366 / 768 / 390 / 320 px **307 / 307** each – **2306 / 2306**. The first round-2 run found one failure (P7-20, "price list shows all 48 products") which was fixed before this run. By hand on the same build: search "sparkler" → 4 results, price low→high 45 / 90 / 180 / 300, URL `?search=sparkler&sort=price,asc`; category filter → `?category=flower-pots`, "Showing 1–4 of 4"; page 2 → "Showing 13–24 of 48"; hero: first slide shown at once, next / dot buttons switch and animate; gallery thumbnail 2 selected; add to estimate list → header "1 item"; phone menu (390 px, real key presses): focus to "Close menu", Shift+Tab stays inside, Escape closes and returns focus to "Open menu", Categories tab 12 links, Brands tab 8 links; each public API address requested once per page; no request to Google; print (Chrome print emulation + PDF): homepage sections printed in full, price list 48 rows, site header hidden.

## 3. Browser regression – admin

Logged in as the test OWNER on the production build:

- 17 admin pages × 5 widths (1440 / 1366 / 768 / 390 / 320): **no horizontal overflow, no text spilling out** of its box.
- Workflow (same API calls the UI makes, from the logged-in page): create category → edit it; create brand; upload image (PNG); create product with the image; create manager → deactivate; create supplier; stock in 6 from the supplier (0 → 6, movement recorded); create customer; bill of 4 (UPI, paid) → **stock 6 → 2**, bill number issued; PDF invoice (200, `application/pdf`); expense ₹12.25; billing report revenue ₹420 = ₹260 + ₹160 (both bills); billing report PDF; logout → admin API 401. Earlier on the dev server the same flow plus a 10 % discount bill (₹270 − ₹10 = ₹260, change ₹40, stock 15 → 12) passed.
- `noindex, nofollow` present on admin pages; not removed by the page-metadata hook.
- Complete Phase 5/6 browser verification (all roles, every workflow) is in [PHASE_5_6_VERIFICATION.md](PHASE_5_6_VERIFICATION.md).

**Round 2 re-run (3 Dec, after the performance changes; headless Chrome logged in as a throwaway OWNER on the test database, script `admin-regression.js` kept in the session scratchpad):**

- Layout: 17 admin pages × 5 widths = **85 / 85** – page heading present, no horizontal overflow, no clipped text, no redirect to the login.
- Workflow **27 / 27**: dashboard; category create + edit; brand; PNG upload (`/uploads/products/<32 hex>.png`) and **SVG upload refused (400)**; product with the image, hidden → public API 404; stock in 0 → 6 from a supplier; stock out 7 of 6 refused (409, never negative); bill 4 × ₹65.50 with 10 % discount → subtotal 262.00, discount 26.20, **total 235.80, change 64.20** (decimals exact), number `SC-2026-…`; **same request sent twice → one bill, stock 6 → 2 once** (`replayed: true`); bill for more than the stock 409; discount 25 % 400; PDF invoice (`%PDF-`); low-stock alert lists the product; customer purchase history shows the bill, total 235.80; expense +12.25 in the expense report; billing report revenue 235.80; billing CSV + PDF, expenses CSV, low-stock CSV, stock-movements CSV (200, correct types); void → stock 2 → 6 and revenue 235.80 → 0; activity log has BILL_CREATED / CUSTOMER_CREATED / EXPENSE_CREATED / BILL_VOIDED; logout 204 → admin API 401.
- Roles (temporary CASHIER, random password never shown): bills, stock view, customers 200; products, staff, settings, reports, expenses, activity log **403**; void a bill **403**; create staff **403**; after the owner deactivated the cashier, the cashier's open session → **401**. Both temporary cashiers were deactivated; the test database was rebuilt by the integration tests afterwards.

## 4. Security tests

See [SECURITY_AUDIT.md](SECURITY_AUDIT.md). All automated security tests pass (authentication, lockout, CSRF, role matrix, uploads, sessions, logout invalidation, robots/sitemap injection). Dependency scans (3 Dec 2026): Maven 143 dependencies – 0 known vulnerabilities (OSV); `npm audit` 0 after updating the development-only `cross-spawn`.

## 5. Lighthouse

Final run 3 Dec 2026 (production build, normal machine load): **Accessibility 100, Best practices 100, SEO 100** on Home, All products, Product details and Price list (mobile and desktop); desktop performance 93–97, mobile 75–83; admin login 96/99, logged-in dashboard 92/86 with accessibility and best practices 100. Details and the reasons mobile performance stays below 90: [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md).

After the last fixes (loader, contrast, labels) the public regression was run again on the final production build: **1440 px 307/307, 390 px 307/307**.

**Round 2 (mobile performance, 3 Dec):** median of 3 mobile runs, before/after measured in the same session – Home 81 → **94**, All products 76 → **91**, Product details 78 → **91**, Price list 85 → **92**; CLS 0.000 on all four; accessibility, best practices and SEO 100. Desktop 100 on all four and on the admin login. 14 logged-in admin pages (mobile): accessibility 100, best practices 100, performance 87–91. Details: [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md).

## 6. Database checks

Foreign keys (`ON DELETE SET NULL` for history, `RESTRICT` for bills/payment methods), unique keys (slugs, SKUs, emails, phones, bill numbers, request keys), CHECK constraints (stock ≥ 0, movement arithmetic, bill totals and 20 % discount cap, void fields), `DECIMAL(12,2)` money, indexes for every listing (list in PERFORMANCE_AUDIT.md). Stock history chain verified by SQL in Phase 6; exactly-once stock deduction re-verified in Phase 7 (bill of 4 → 6 → 2).

## 7. Issues found in Phase 7

| # | Severity | Issue | Status |
|---|---|---|---|
| P7-1 | High | Low colour contrast (white on brand orange 3.1:1, orange links 4.0:1, grey text 2.6:1) – fails WCAG AA | Fixed |
| P7-2 | High | No robots.txt / sitemap; same description on every page; no canonical / Open Graph | Fixed |
| P7-3 | Medium | Phone menu and filter sheet did not move keyboard focus into the panel, did not keep it there or give it back | Fixed + tests |
| P7-4 | Medium | Google Fonts blocked the first paint (~2 s on mobile) | Fixed |
| P7-5 | Medium | Logo link name did not contain its visible text; slider dots 8 px | Fixed |
| P7-6 | Medium | Duplicate `<meta name="description">` (index.html + page) – search engines read the generic one | Fixed + test |
| P7-7 | Low | 404, login, register, account, estimate pages indexable | Fixed (noindex) |
| P7-8 | Low | Heading order on catalogue pages (h1 → h3) | Fixed |
| P7-9 | Low | Regression script timing (demo notice checked before its API answered) | Fixed in the script |
| P7-10 | High | **Large layout shift on first visits** (product details CLS 0.877 on desktop): the loading boundary wrapped the whole site, so a cold visit showed only a spinner and then the header, notices and page all at once | Fixed: loader inside `<main>` (header/footer stay) and full screen height (footer below the fold); hero placeholder as tall as the carousel → cold-load CLS 0.048–0.094 (headless Chrome, 1350 px) + `MainLayout.test.jsx` |
| P7-12 | Medium | Section eyebrow on the dark brands band 3.57:1; "Out of stock" badge 4.34:1; pagination "Prev" vs "Previous page" | Fixed (accessibility 100 on all audited pages) |
| P7-13 | Low | "1 products / 1 items" on brand strip, category cards, brands page, estimate list | Fixed |
| P7-14 | Low | Remaining shift ≈ 0.05 from the demo-data notice / announcement bar appearing after the settings request; Products filter panel ≈ 0.05 | Not fixed – the demo notice disappears with real data (documented) |
| P7-11 | Info | Unknown URLs return HTTP 200 from a static host (SPA) | Phase 8 server rule (documented) |
| P7-15 | High | **Mobile performance below target** (75–83 single runs; median before round 2: 81 / 76 / 78 / 85) | Fixed – 94 / 91 / 91 / 92 (median, same-session before/after) |
| P7-16 | Medium | Duplicate API requests: categories 3×, brands 2× per page (round 1 had wrongly reported "no duplicates") | Fixed (shared cache, cleared after any change) + `publicCache.test.js` |
| P7-17 | Medium | Main text waited for all JavaScript before its data was even requested (LCP 4.3–4.5 s on phones) | Fixed (early requests in `index.html`, first paint with data) |
| P7-18 | Medium | Layout shift 0.14–0.17 on every public page: notices and web fonts arriving after the first paint | Fixed – CLS 0.000 (self-hosted, preloaded fonts; first paint waits ≤ 1 s for the settings) |
| P7-19 | Low | Website loaded fonts from Google (third-party request with the visitor's IP; an 83 KB extra font for the ₹ sign) | Fixed – fonts self-hosted, Latin only |
| P7-20 | Medium | (introduced and caught during round 2) `content-visibility` on the price list left categories further down out of copied text | Fixed before release (not used on the price list); caught by the regression script |
| P7-21 | Low | Hero heading faded in from transparent on first load (later LCP) | Fixed (first slide shown at once) |

No critical issues were found. All high-severity issues are fixed. Phase 5/6 browser verification had already fixed 13 issues (incl. the logout-session security issue).

## 8. Not verified

- The browser's own print dialog was not opened (round 2 checked printing with Chrome's print emulation and a generated PDF of the homepage and price list; invoice / report PDFs verified by content).
- Lighthouse on the real hosting (Phase 8) – local production preview only (HTTP/1.1, no CDN).
- Real phones on a real mobile network (Lighthouse simulates a slow phone; not the same as a field measurement).
- Waiting 60 minutes for session expiry (covered by automated tests).
- Screen-reader software (NVDA / TalkBack) was not run; accessibility was checked with Lighthouse (axe rules), the accessibility tree and real keyboard input.
