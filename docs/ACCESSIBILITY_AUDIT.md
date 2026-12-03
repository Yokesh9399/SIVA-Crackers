# Accessibility audit – Phase 7

Tools: Lighthouse 12.8.2 accessibility (axe-core rules) on public and logged-in admin pages; a source scan for images without `alt` and buttons without a name; contrast ratios calculated for every changed colour; keyboard checks in the browser; existing component tests (Testing Library queries by role and label).

## Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| A1 | High | White text on the brand orange button `#F26A1B` – 3.06:1 (all pages) | Buttons and badges with white text use `#C04A0C` (4.97:1); hover `#A33F0A` |
| A2 | High | Orange links `#D9560C` – 3.97:1 on white, 3.76:1 on cream | Text orange `#C04A0C` (4.97:1 / 4.71:1) |
| A3 | High | Grey secondary text (MRP strike-through, counts, meta) `#90A1B9` – 2.63:1 | `slate-400` token `#64748B` (4.76:1 white, 4.51:1 cream) |
| A4 | Medium | Section eyebrows and small labels in brand orange on cream – 2.9:1 | Same text orange as A2 |
| A5 | Medium | Logo link named "SIVA Crackers home" while showing "SIVA Crackers Eachanari · Coimbatore" (WCAG 2.5.3) | Name now comes from the visible text plus a hidden "– home" |
| A6 | Medium | Homepage slider dots 8 × 8 px (WCAG 2.5.8) | 24 × 24 px buttons around the same visual dot |
| A7 | Low | Product cards (`h3`) directly after the page `h1` on catalogue pages | Hidden "Products" `h2` before the grid |
| A8 | Low | About page colour swatch with white text on brand orange | Navy text (5.8:1) |
| A9 | Medium | Phone menu and filter sheet did not move keyboard focus into the panel, keep it there or return it | Shared `useDialogFocus` hook (tests + browser check) |
| A10 | Medium | Section eyebrow on the dark "Popular brands" band in the new text orange – 3.57:1 on navy | Gold on dark sections (10:1) |
| A11 | Low | "Out of stock" badge grey on light grey – 4.34:1 | Darker text (slate-700) |
| A12 | Low | Pagination button shows "Prev" but is named "Previous page" (WCAG 2.5.3) | Visible text "Previous" |
| A13 | Low | "1 products / 1 items" wording on brand strip, category cards, brands page, estimate list, header label | Singular for one |
| (Phase 5/6) | High | New-customer dialog inside the bill form | Dialogs render on `<body>` |

The brand orange `#F26A1B` is kept for decoration (dots, rings, focus outline, the colour swatch), so the look of the site is unchanged apart from slightly deeper orange buttons and links.

## Checked and fine

- Every `<img>` has `alt` (decorative images `alt=""`); every icon-only button has `aria-label` (source scan of all `.jsx`).
- Landmarks: header, `<main id="main">`, footer; skip links on the website ("Skip to content") and in the admin.
- Forms: visible labels bound to inputs, errors linked with `aria-describedby`, `aria-invalid` on invalid fields, messages in text (not colour only).
- Dialogs (`Modal`, filter sheet, mobile menus, image viewer): `role="dialog"`, `aria-modal`, labelled; Escape closes; the admin dialog keeps focus inside and returns it afterwards.
- Focus is visible (`:focus-visible` outline in brand orange).
- Tables (price list, admin) use `<th scope="col">`; admin lists switch to cards on phones.
- Motion: `prefers-reduced-motion` disables animations.

## Results

Lighthouse accessibility before → after (final run 3 Dec 2026): Home 92 → **100**, All products 94 → **100**, Product details 96 → **100**, Price list 96 → **100**, Admin login 95 → **100**, logged-in admin dashboard **100** (mobile and desktop). See [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md).

### Round 2 (3 Dec 2026, after the performance changes)

- Lighthouse accessibility **100** on Home, All products, Product details and Price list (mobile, 3 runs each, and desktop) and on **14 logged-in admin pages** (dashboard, products, new product, billing, bills, inventory, stock history, customers, expenses, reports, staff, settings, content, plus the admin login logged out).
- Real keyboard input at 390 px: "Open menu" → focus moves to "Close menu"; Shift+Tab stays inside the menu; Escape closes it and returns focus to "Open menu"; the menu's Categories and Brands tabs list all 12 / 8 entries.
- The homepage sections that now use `content-visibility: auto` stay in the accessibility tree (Chrome keeps skipped content available to assistive technology and find-in-page) and print in full; the price list does **not** use it, so its full text can be copied.
- The first hero slide no longer fades in; later slides still animate, and every animation is still switched off for `prefers-reduced-motion`.
- Not done: testing with screen-reader software (NVDA, TalkBack) – recommended once on the deployed site.
