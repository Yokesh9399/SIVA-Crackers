# Phase 7 – Test report (27 Nov – 3 Dec 2026)

Environment: Windows 11, Java 25 (target 21), Node 24, MySQL 8 **test database** `siva_crackers_test` (demo catalogue), Chrome-based in-app browser, Lighthouse 12.8.2. A throwaway OWNER (and test manager/cashier/customer accounts) existed only on the test database and were deleted afterwards. The development database was not used.

## 1. Automated tests

| Suite | Before Phase 7 | After Phase 7 | New tests |
|---|---|---|---|
| Backend unit / web (`mvn test`) | 58 / 58 | 58 / 58 | – |
| Backend MySQL integration (`run-integration-tests.ps1`) | 127 / 127 | **130 / 130** | `SeoIT` 3 (robots rules, sitemap content and count, hidden product excluded, Host-header injection) |
| Frontend component (`npm test`) | 65 / 65 | **74 / 74** | `useDocumentTitle.test.jsx` 6 (metadata, canonical, noindex, JSON-LD, single description tag, admin noindex kept); `MobileMenu.test.jsx` 2 (focus into menu / sheet, Tab kept inside, Escape returns focus); `MainLayout.test.jsx` 1 (header/footer stay while a page loads, full-height loader) |
| `npm run lint` | clean | clean | – |
| `npm run build` | ✓ | ✓ | – |
| `npm audit` | 0 vulnerabilities | 0 vulnerabilities | – |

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

## 3. Browser regression – admin

Logged in as the test OWNER on the production build:

- 17 admin pages × 5 widths (1440 / 1366 / 768 / 390 / 320): **no horizontal overflow, no text spilling out** of its box.
- Workflow (same API calls the UI makes, from the logged-in page): create category → edit it; create brand; upload image (PNG); create product with the image; create manager → deactivate; create supplier; stock in 6 from the supplier (0 → 6, movement recorded); create customer; bill of 4 (UPI, paid) → **stock 6 → 2**, bill number issued; PDF invoice (200, `application/pdf`); expense ₹12.25; billing report revenue ₹420 = ₹260 + ₹160 (both bills); billing report PDF; logout → admin API 401. Earlier on the dev server the same flow plus a 10 % discount bill (₹270 − ₹10 = ₹260, change ₹40, stock 15 → 12) passed.
- `noindex, nofollow` present on admin pages; not removed by the page-metadata hook.
- Complete Phase 5/6 browser verification (all roles, every workflow) is in [PHASE_5_6_VERIFICATION.md](PHASE_5_6_VERIFICATION.md).

## 4. Security tests

See [SECURITY_AUDIT.md](SECURITY_AUDIT.md). All automated security tests pass (authentication, lockout, CSRF, role matrix, uploads, sessions, logout invalidation, robots/sitemap injection). Dependency scans (3 Dec 2026): Maven 143 dependencies – 0 known vulnerabilities (OSV); `npm audit` 0 after updating the development-only `cross-spawn`.

## 5. Lighthouse

Final run 3 Dec 2026 (production build, normal machine load): **Accessibility 100, Best practices 100, SEO 100** on Home, All products, Product details and Price list (mobile and desktop); desktop performance 93–97, mobile 75–83; admin login 96/99, logged-in dashboard 92/86 with accessibility and best practices 100. Details and the reasons mobile performance stays below 90: [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md).

After the last fixes (loader, contrast, labels) the public regression was run again on the final production build: **1440 px 307/307, 390 px 307/307**.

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

No critical issues were found. Phase 5/6 browser verification had already fixed 13 issues (incl. the logout-session security issue).

## 8. Not verified

- Real print preview of the price list / estimate list / PDFs (print dialog not opened; PDF text verified).
- Lighthouse on the real hosting (Phase 8) – local production preview only.
- Waiting 60 minutes for session expiry (covered by automated tests).
