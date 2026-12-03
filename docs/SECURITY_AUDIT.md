# Security audit – Phase 7 (Nov–Dec 2026)

Scope: Spring Boot backend, React frontend, MySQL schema, dependencies. Method: configuration and code review, automated tests (backend integration tests on the test database, frontend component tests) and live checks against the backend on the **test database** (logged-in calls from the browser, `curl`). No secret value was printed or written to any file in the repository.

## Result summary

| Area | Result | Evidence |
|---|---|---|
| Authentication | ✅ | BCrypt password hashes; staff and customer logins separate; generic "Incorrect email/phone or password." for wrong password, unknown account and deactivated account; 5 failed logins → 15-minute lock (429 + `Retry-After`) – `AuthApiIT` |
| Session cookie | ✅ | `SIVA_SESSION`: HttpOnly, Secure (except local dev), SameSite=Strict, Path=/api, 60 min; never in a response body or browser storage |
| Logout | ✅ fixed (Phase 5/6 verification, B2) | old token refused after logout (token version) – `AuthApiIT.logout`, live check 401 |
| CSRF | ✅ | every POST/PUT/PATCH/DELETE needs `X-XSRF-TOKEN` → 403 without; token refreshed after changes (the app reads it per request) – `CsrfFlowIT`, live checks |
| Authorization | ✅ | URL rules before body validation + `@PreAuthorize`; role table enforced on the server (OWNER / MANAGER / CASHIER / CUSTOMER) – `AdminApiIT`, `BusinessApiIT`, `BillingApiIT`, `StaffApiIT`, live probes of ~20 endpoints per role |
| Privilege escalation | ✅ | no OWNER can be created; nobody can change their own role or deactivate themselves; `role` at sign-up ignored |
| CORS | ✅ | empty by default (`CORS_ALLOWED_ORIGINS`); the website uses the same origin through the proxy |
| Input validation | ✅ | Bean Validation on every request body; field errors without echoing input; money `DECIMAL(12,2)` with ≤ 2 decimals; database CHECK constraints for stock, totals and discounts |
| SQL injection | ✅ | JPA/Specifications and `JdbcTemplate` with bound parameters only; report ORDER BY from a fixed whitelist; SQL-like search text tested harmless (`AdminApiIT`) |
| XSS | ✅ | React escaping; no `dangerouslySetInnerHTML` / `innerHTML` / `eval`; `<b>` typed in a product description shows as text (browser check); JSON-LD built with `JSON.stringify` |
| File uploads | ✅ | content-checked JPEG/PNG/WebP only, ≤ 2 MB (413 above), random names, metadata removed, `nosniff`, fixed folders (unknown → 404) |
| Error responses | ✅ | uniform JSON, generic 500 message, no stack traces / SQL |
| Audit log | ✅ | staff, product, stock (stock history), bill, expense, supplier, customer and payment-method changes with staff name; passwords never logged |
| Security headers (API) | ✅ | `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` (Spring Security defaults) |
| Frontend bundle | ✅ | no secrets, tokens or `.env` values in `dist/`; only `VITE_API_URL`, `VITE_USE_MOCKS`, `VITE_SITE_URL` are read |
| External links | ✅ | the only `target="_blank"` link (WhatsApp) has `rel="noopener noreferrer"` |
| Public data exposure | ✅ | public API and sitemap only list active, website-visible catalogue data; inventory, bills, customers, expenses, staff are admin-only (CUSTOMER and visitors → 403/401) |
| New in Phase 7: `robots.txt` / `sitemap.xml` | ✅ | read-only, public data only; Host header validated against a strict pattern (no markup injection) – `SeoIT` |

## Dependencies

| Check | Result |
|---|---|
| `npm audit` (frontend) | **0 vulnerabilities** (27 Nov 2026). Re-checked 3 Dec 2026: a new advisory for `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m, critical, command injection on Windows) – used only by ESLint (development), not in the website build; updated to 7.1.2 with `npm audit fix` (lock file only) → **0 vulnerabilities**, tests/lint/build pass. Round 2 (3 Dec, after adding `@fontsource-variable/inter` 5.3.0 and `@fontsource/poppins` 5.3.0 – font files only, SIL OFL 1.1, no code): **0 vulnerabilities** (`npm audit` and `npm audit --omit=dev`) |
| npm updates available | patch/minor only (lucide-react 1.81, react-router-dom 7.18.7, vite 8.4, vitest 5.1.2) – not required; can be applied with a test run |
| Maven updates available | Spring Boot 4.1.3 → 4.2.0 (minor), OpenPDF 2.4 → 3.0 (major, package changes), Flyway 12 → 13 (major) – **not upgraded**: no known vulnerability points at the current versions and the major upgrades need code/compatibility work |
| Maven known-vulnerability (CVE) scan | **0 known vulnerabilities** (3 Dec 2026): all 143 resolved dependencies (`mvn dependency:list`, every scope) checked against the OSV database (osv.dev, which includes GitHub advisories and NVD CVEs). Control check: the same scan flags `log4j-core` 2.14.1 with CVE-2021-44228, so the method detects real issues. Repeated 3 Dec 2026 (round 2; backend dependencies unchanged): **0**. Repeat before go-live (Phase 8) and keep Dependabot on |

## Round 2 checks (3 Dec 2026, after the performance changes)

| Area | Result |
|---|---|
| Frontend bundle | no secrets, passwords, keys or test accounts in `dist/` (pattern scan); no `VITE_*` values embedded except the API base `/api` |
| Unsafe HTML | no `dangerouslySetInnerHTML`, `innerHTML =`, `eval` or `new Function` in `src/` |
| External links | the only external `target="_blank"` link (WhatsApp) has `rel="noopener noreferrer"`; the two admin links open the site's own pages |
| Login state | no tokens in `localStorage` / `sessionStorage` (only the browser-only estimate list); session cookie HttpOnly |
| New shared cache | holds **public, read-only** answers only (settings, categories, brands, banners, price list); never account, admin, stock-quantity or bill data; emptied after any change made through the API |
| Early requests in `index.html` | public `GET`s only, skipped on `/admin`, in mock mode and when the API is on another address |
| Third parties | fonts now served from the website – visitors' browsers no longer contact Google Fonts |
| Roles (live, test database) | CASHIER: products / staff / settings / reports / expenses / activity log **403**, void bill **403**, create staff **403**; deactivation ends the open session (**401**); SVG upload refused (400); logout → admin API 401 |
| Backend controls (code + tests) | BCrypt passwords; login lockout (`LoginAttemptService`, 5 attempts / 15 min); CSRF; `include-message` / `include-stacktrace: never`; CORS closed by default; secure, SameSite=Strict session cookie – covered by `AuthApiIT`, `CsrfFlowIT`, `StaffApiIT`, `AdminApiIT`, `BillingApiIT`, `BusinessApiIT` |

## Recommendations for deployment (Phase 8)

1. HTTPS only, `APP_COOKIE_SECURE=true`, HSTS at the web server.
2. A Content-Security-Policy for the website HTML (set by the web host). Fonts are self-hosted since round 2 (no Google Fonts origin needed); the Google Maps embed must be allowed (`frame-src`); the two small inline scripts in `index.html` (early public requests, page-code preload) must be allowed by hash.
3. Forward `/api`, `/uploads`, `/robots.txt` and `/sitemap.xml` to the backend; keep the backend port private.
4. Remove `BOOTSTRAP_OWNER_*` after the owner account is created; strong unique `JWT_SECRET`; database user with least privilege.
5. Back up the database and `APP_UPLOAD_DIR`.
6. Enable Dependabot (npm + Maven) on GitHub.
