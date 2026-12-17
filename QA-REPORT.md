# QA Report — Ahmad Salhab Portfolio v2.1.0

Date: 2026-11-27/28
Environment: Windows, Node.js 25.8.2, Google Chrome 158.0.8127.37, Playwright 1.65.1, axe-core/playwright 4.14.1, GSAP 3.15.1, Tailwind CSS 4.3.5, Vite 7.3.8.

---

## 1. Automated functional suite

Command:

```bash
npm run test:e2e
```

The suite builds the project, starts a local static server (`python -m http.server 4174` in `dist/`), and runs Playwright against Google Chrome.

**Result: 40 / 40 passed.** (See the latest run output; the count includes 5 axe test cases.)

Coverage:

| Area | Checks |
| --- | --- |
| Navigation | Every internal hash resolves; desktop scrollspy; smooth/far anchor landing; mobile drawer opens/closes, ESC, backdrop, focus restoration; active `aria-current`; deep sections (payments) land within the header offset despite deferred layout |
| Preferences | Light/dark/system; OS preference; explicit choice persisted; theme menu keyboard arrows and Escape; AR/EN switching; `dir`/`lang`; title/meta; persistence |
| WhatsApp | Service prefills; required-field validation; generated URLs contain name/service/budget; floating widget quick messages; contact form; generic links |
| Telegram | Direct chat links throughout; channel links; copy-before-open form behavior; clipboard content; all `target="_blank"` links have `noopener noreferrer` |
| Dialogs | Inquiry prefills, validation `aria-invalid`, focus on first invalid, focus visible, modal card scroll, background scroll isolation, backdrop close |
| ShamCash unconfigured | Status “قيد التهيئة”; all payment actions disabled; copy/QR disabled; info modal; no success/verification claims |
| ShamCash configured (test-only override) | Details/currencies render; start enabled; validation; currency options; WhatsApp confirmation URL includes amount/currency/reference; copy details; QR modal; no automatic paid state |
| QR missing | QR actions remain disabled when the account is otherwise configured |
| Portfolio | Real Khamsat/Mostaql/Facebook links; platform detail modal; facts; conditional links; no fabricated project cards or Drive links |
| Services | 11 core + 16 additional micro-service cards; two named groups; category filters (5 categories + Show all); bilingual Audio Transcription label; 27 request actions; 11 WhatsApp/Telegram pairs; 29 grouped options in each of the three forms; old service titles/prices/links absent |
| Responsive | 320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920, 2560 px: no horizontal overflow/scroll, no duplicate IDs, FABs inside viewport/non-overlapping, footer clearance, correct nav mode, brand readable |
| A11y | axe WCAG 2.2 A/AA/21/22: zero violations in desktop/mobile × light/dark × Arabic/English and open drawer/modal/theme menu/widget |
| Standalone | `file://…/standalone.html`: CSS/JS/fonts/images work, language switch works, no console errors, no missing assets |
| PWA | Service worker activates/controls; offline fallback page served for an uncached route while offline |
| Console | No page errors or failed local resource requests in the runs above |
| No-JS | JavaScript-disabled load at 390 px: 10 sections, H1, 11 core + 16 micro cards, no hidden reveals, no horizontal overflow, visible noscript contact note; category filtering and other interactive features correctly require JS |

The payment tests use **fake, explicitly labelled TEST values** injected through `window.PORTFOLIO_CONFIG_OVERRIDES`; the shipped configuration remains empty/disabled.

---

## 2. Accessibility

- **axe-core: 0 violations** for the tag set `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa` in:
  - desktop 1440×900 light Arabic,
  - desktop 1440×900 dark Arabic,
  - mobile 390×844 light English,
  - mobile 390×844 dark Arabic,
  - open mobile drawer, inquiry dialog, theme menu, and WhatsApp widget at 390/1440.
- Manual checks: one H1; semantic landmarks; visible focus; skip link; labelled inputs; error messages linked by `aria-describedby`; native `<dialog>` focus trapping; ESC/backdrop close; focus return; status regions; reduced-motion behavior; 32–44 px target sizing; icon-only controls labelled; content remains available without motion.
- Contrast fixes made during QA: subtle service indices/values and footer text were darkened to meet AA. Full-screen mobile modal blur was removed for performance while keeping a solid backdrop.

---

## 3. Responsive layout

All 11 widths listed above passed automated checks:

- `documentElement.scrollWidth <= viewport width`; `window.scrollX` stays 0 after an attempted horizontal scroll.
- No duplicate IDs; sections count 10; no clipped page containers.
- Floating WhatsApp and Telegram buttons fit inside mobile safe-area spacing, never overlap each other, and clear the footer content at the bottom (≥10 px gap; measured 22–33 px).
- Header switches to drawer below 1180 px; brand text remains available at 320 px (header WhatsApp hides below 400 px in favour of the always-visible floating contact buttons).
- Far anchor navigation (mobile drawer → Payments) re-aligns after deferred sections expand; the section lands just below the sticky header and the payment card is visible.

Screenshots: `screenshots/desktop-1440-light.png`, `desktop-1440-dark.png`, `desktop-1440-english.png`, `desktop-1440-full-light.png`, `desktop-1440-full-dark.png`, `tablet-768-light.png`, `tablet-768-full-light.png`, `mobile-390-light.png`, `mobile-390-full-light.png`, `mobile-320-light.png`, `ultrawide-1920-light.png`, `section-*.png`, `state-*.png` (including `state-services-filtered-it-1440.png`), `standalone-1280.png`.

---

## 4. Performance measurements

Method: Chrome 158 headless via Playwright, fresh context, service workers blocked, cache disabled, Vite preview (with compression), Core Web Vitals collected with `PerformanceObserver`, CPU/network throttled through CDP. Three runs per profile. The host was not isolated: other Chrome processes were running.

Repeated measurement sessions produced **unstable throttled results**:

| Profile | LCP (latest 3-run median) | LCP across repeated runs | CLS | Latest FCP | TTFB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mobile: 4× CPU, 1.6 Mbps, 150 ms RTT | **4.42 s** | **1.34 s – 5.58 s** | **0.00** | 4.42 s | 157 ms |
| Mobile: localhost fast | **0.49 s** | 0.17 – 0.57 s | **0.00** | 0.49 s | 20 ms |
| Desktop: localhost fast | **0.93 s** | 0.27 – 1.32 s | **< 0.001** | 0.93 s | 17 ms |

A quieter session measured a 1.42 s throttled median, but the latest session measured 4.42 s (individual runs 3.81/4.42/5.58 s). This spread is dominated by host CPU contention under 4× throttling and is not stable enough to claim a guaranteed 2.5 s LCP. CLS remained zero in every run; TTFB was stable at ~157 ms throttled. Unthrottled results are stable and fast. See `qa/perf-results.json` for the latest raw runs.

Observed resource transfer total: **≈ 198.5 KB** (CSS, JS, fonts, about image, icon sprite, manifest, etc.; the first document is not included in the resource sum).

Measured long-task total under the harsh mobile profile varies with host load (latest median ≈ 4.38 s; a quieter session ≈ 0.55 s). This is **not** a Lighthouse TBT score.

### Lighthouse

Lighthouse 13.6.0 was installed and attempted repeatedly against both its own Chrome and a Chrome CDP endpoint. Every run terminated with `Connection closed` / `Target closed` (`IO.close`) before a report could be produced. This appears to be an environment/Chrome-158 compatibility problem, not a page error. **No Lighthouse score is reported.** Do not treat any score as measured; run Lighthouse against the deployed HTTPS site for an official audit.

### Asset sizes

From the production build:

- HTML ≈ 155 KB (≈ 24 KB gzip)
- CSS ≈ 136 KB (≈ 25 KB gzip)
- JS ≈ 224 KB (≈ 76 KB gzip, includes GSAP + ScrollTrigger)
- Standalone ≈ 689 KB on disk
- Fonts: four self-hosted WOFF2 subsets (OFL)
- About image: responsive WebP/JPEG at 960/1440, lazy, low fetch priority
- Icon sprite: external cached SVG asset; only 13 critical icons remain inline; the rest hydrate on intersection

---

## 5. Browser coverage

| Browser | Result |
| --- | --- |
| Google Chrome 158 headless (Playwright) | Full 40-test suite, axe, screenshots, performance, standalone, service worker/offline |
| Microsoft Edge 158 | Local HTTP connections were blocked in this environment (navigation to the test server timed out, while Chrome and PowerShell fetched the same assets). The **self-contained file:// edition was verified in Edge**: title, Arabic RTL, 10 sections, compiled CSS, no console errors, and AR→EN switching all worked. |
| Firefox / Safari | Not installed in this environment; not tested. |
| `file://` standalone | Verified in Chrome |

---

## 6. Issues found and corrected during QA

1. **Duplicate i18n key** (`actions.requestService` used for both “اطلب خدمة” and “اطلب خدمة الآن”) causing the hero CTA label to be overwritten. Split into two keys.
2. **Horizontal overflow / phantom scroll width** from the primary button’s shimmer pseudo-element, clipped decorative glows, and the hero ring. Added overflow containment/paint containment and button clipping; document scroll width now stays within the viewport at every tested width.
3. **Header actions overflow** at 1280 px caused by the button shimmer; fixed and re-audited.
4. **Header brand/accessibility names**: removed a mismatched `aria-label`, added a screen-reader home suffix, made icon-only WhatsApp controls labelled, and kept the brand visible at 320 px.
5. **Language toggle accessible-name mismatch**: combined the visible `EN`/`ع` label with the translated action in the accessible name.
6. **Contrast failures**: decorative service indices/values and footer bottom text were below AA; corrected. axe then reported zero violations.
7. **Footer/floating button collision**: increased footer clearance and verified 22–33 px clearance at scroll bottom.
8. **Small touch targets**: footer links, text links, and service “view” links enlarged to practical targets.
9. **Scroll reveals could hide content from assistive technology**: switched reveal animation to opacity (not visibility) and added a focus reveal fallback.
10. **Potential blank anchors with deferred layout**: payments and other far sections could land in empty space while `content-visibility` sections expanded. Added robust same-page anchor scrolling with repeated re-alignment, plus a far-anchor regression test.
11. **ScrollTrigger vs `content-visibility`**: ScrollTrigger positions became stale when deferred sections changed height on desktop, leaving sections blank. `content-visibility` is now limited to `lite`/`off` motion profiles where ScrollTrigger reveals are disabled; desktop full-motion layouts are fully measured.
12. **Modal open performance**: a full-document body scroll lock on a long page forced a large style/layout recalculation, and mobile modal blur was expensive. Body locking is now drawer-only; modal backdrop scrolling is blocked without reflowing the page; mobile modal backdrop blur/entrance animation is removed.
13. **SVG icon cost**: 205 inline SVG `<use>` instances and a 45 KB inline sprite delayed first paint. Critical contact/theme icons stay inline; the sprite is external and cacheable; the rest hydrate in small batches on intersection.
14. **Clipboard failed inside native dialogs** because the document outside a modal is inert. Copy helper is now mounted inside the open dialog and restores focus; verified.
15. **Initial Arabic translation pass** rewrote hundreds of identical text nodes on load. Skipped on the Arabic default path; dynamic links/payment/project state are still initialized.
16. **Modal backdrop scrolling**: wheel over the backdrop scrolled the page behind the modal. Added a contained wheel path that scrolls the modal content and blocks the document; verified.
17. **Payments screenshot/nav blanking**: fixed by the motion-scoped content visibility and anchor re-alignment.
18. **Lighthouse/test flakiness**: WhatsApp popup network requests can produce `chrome-error://` in this environment; the payment test now records the outgoing anchor URL instead of depending on the external site loading.
19. **PWA/offline** verified; stale caches are versioned.
20. **Theme flash** prevented by the pre-paint boot script.

---

## 7. Newly implemented features

- Full premium redesign: bento layouts, glass surfaces, gradients, animated borders, hover micro-interactions, ambient backgrounds, consistent radii/shadows, fluid type.
- Sticky glass navigation with scroll progress, active section, mobile drawer, theme selector (system/light/dark), AR/EN selector, WhatsApp CTA, Telegram action.
- Hero with rotating roles based on existing skills, animated visual, real CTAs, WhatsApp/Telegram links, tech badges, location/work facts.
- About bento with biography, workspace image, location/work/education/language facts, six values, print/save-PDF action.
- 27 services in two groups (11 core + 16 additional micro-services) with SVG icons and short descriptions, using the owner-provided list. The two forms of audio label are kept, all 27 request actions are wired, and no prices or external service links were invented because the new list supplied neither. Category filters with live counts and a “Show all” reset make the longer list easy to browse.
- Validated service inquiry modal with WhatsApp/Telegram submission, budget/date/communication/payment preferences.
- Advanced floating WhatsApp widget with quick messages, custom message, WhatsApp and Telegram send, close/minimize, safe-area and keyboard handling.
- Telegram integration throughout header, hero, services, portfolio/projects, forms, contact, payment, footer, and floating buttons; dedicated official channel section with the exact copy and links.
- ShamCash section/card with honest disabled states until configured, recipient/currency details, copy, QR, inquiry, and manual confirmation workflow.
- Config-driven manual payment modal with service/amount/currency/reference validation, copied details, QR, WhatsApp/Telegram confirmation, and an explicit no-auto-verification policy.
- Portfolio platform bento for Khamsat/Mostaql/Facebook with details modals and real links; conditional project renderer (filters, screenshots, Drive/Telegram/live links, request service) ready for genuine data.
- Skills bento with the original percentages, tools, soft skills; education timeline; languages; certificates.
- Contact bento with channels, social/platform links, accessible service form, WhatsApp/Telegram, mailto/tel, and payment inquiry.
- PWA manifest, installable icons, service worker, versioned runtime cache, offline page.
- Centralized config, i18n dictionaries, project schema, CSP/security headers, SEO metadata/JSON-LD/robots/sitemap.
- Self-contained HTML edition.
- Responsive + reduced-motion + touch/mobile optimizations, lazy icon hydration, deferred off-screen layout.

---

## 8. Remaining limitations

- ShamCash data is deliberately blank; no payment is possible until the owner supplies verified details. No automated payment API, verification, or simulated success exists.
- Telegram user chats cannot be reliably prefilled; the interface copies the message and opens the chat. WhatsApp uses supported prefilled text.
- No email backend; `mailto:` opens the visitor’s mail application.
- No genuine project records or certificate files were present in the original content, so none are displayed; adding project data enables the gallery and conditional links.
- Payment QR and project screenshots should be same-origin/data URIs (CSP).
- Single URL for both languages; no server-side localized routes/hreflang.
- Lighthouse scores were not obtained in this environment (tool/Chrome failure); Core Web Vitals were measured directly.
- Edge/Firefox/Safari were not tested here; Chrome coverage is complete.
- Automated visual checks (geometry, overflow, contrast, axe) were performed and screenshots captured; a human visual review on the production domain remains advisable.
- PWA/service worker require HTTPS/localhost; the standalone file does not use them.
- `_headers` is Netlify/Cloudflare Pages syntax; configure equivalents on other hosts.
