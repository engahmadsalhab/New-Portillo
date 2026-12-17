# أحمد سلهب — Portfolio & Professional Services

A production-ready, bilingual (Arabic-first / RTL) portfolio and services website for **أحمد سلهب — Ahmad Salhab** and **Tech Hand Services**.

The original single-file website was fully redesigned and rebuilt with a compiled Tailwind CSS design system, modern accessibility, GSAP motion on capable devices, native WhatsApp integration, Telegram integration, and an honest manual ShamCash payment workflow.

---

## 1. Deliverables

| Deliverable | Location |
| --- | --- |
| Source project | repository root |
| Production static build | `dist/` |
| Self-contained single-file edition | `dist/standalone.html` and `standalone.html` |
| Screenshots (desktop, tablet, mobile, dark, English, overlays) | `screenshots/` |
| Test suite | `tests/` |
| QA report and measured results | `QA-REPORT.md`, `qa/perf-results.json` |
| Original uploaded file (reference only) | `_reference/original-index.html` |

Deploy the contents of `dist/` to a static host. It requires **no backend** for the portfolio, navigation, language/theme preferences, WhatsApp/Telegram inquiries, or manual payment instructions.

---

## 2. Stack and architecture

- **HTML5** semantic markup, Arabic RTL by default.
- **Tailwind CSS 4** compiled through `@tailwindcss/vite` (no development CDN).
- **Modern JavaScript (ES modules, ES2020)**.
- **GSAP + ScrollTrigger** for the desktop hero and scroll reveals.
- **Native CSS/IntersectionObserver** on phones and low-power devices (lighter motion).
- **Lucide** icons (ISC) and **Simple Icons** brand glyphs (CC0), compiled into a cached SVG sprite.
- **Tajawal** self-hosted WOFF2 subsets (SIL OFL 1.1; see `public/fonts/OFL.txt`).
- Centralized configuration, translation dictionary, and project data.
- PWA manifest + service worker + offline fallback (HTTPS/localhost only).
- CSP and security headers for static hosts.

Alpine.js was **intentionally omitted**: the few interactive components are handled with native ES modules and ARIA, avoiding an extra dependency and Alpine's CSP `eval` requirements. No duplicate libraries are installed.

```
index.html                  Source entry (Arabic content + i18n keys)
src/styles.css              Design system + compiled Tailwind entry
src/app.js                  UI, navigation, themes, dialogs, motion, icons
src/config.js               Site / WhatsApp / Telegram / ShamCash config
src/translations.js         Translation resolver
src/translations.ar.json    Arabic dictionary (regenerated from HTML)
src/translations.en.json    English dictionary
src/messaging.js            WhatsApp / Telegram message building + clipboard
src/projects.js             Genuine project data (empty by default)
public/                     Fonts, images, icon sprite, manifest, SW, offline
tests/                      Playwright + axe test suite
scripts/                    Build, i18n extraction, QA, perf, screenshots
dist/                       Production build
```

---

## 3. Run, build and test

Requirements: Node.js 20+ (developed with Node 25), npm, Python 3 (only for the test static server), and Google Chrome installed for the Playwright tests.

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # regenerates Arabic keys, builds dist/, writes standalone.html
npm run preview    # http://127.0.0.1:4173 (compressed preview)
npm run test:e2e   # build + Playwright (Chrome channel) + axe checks
```

`npm run test:e2e` starts `python -m http.server 4174` inside `dist/`. If Chrome is not installed, install Playwright Chromium (`npx playwright install chromium`) and change `channel: 'chrome'` to `channel: 'chromium'` in `playwright.config.js`.

The self-contained edition also runs by opening `standalone.html` directly from disk (`file://`). It needs internet only for WhatsApp/Telegram links.

---

## 4. Configuration

All owner-editable values live in **`src/config.js`** (or `window.PORTFOLIO_CONFIG_OVERRIDES` for automated tests only).

### Site, contact, WhatsApp

```js
site: { url, nameAr, nameEn, titleAr, titleEn, email, phone, phoneDisplay,
        locationAr, locationEn, ... },
whatsappNumber: '963940630928',   // international format, digits only
whatsappDisplay: '+963 940 630 928',
telegram: {
  directUrl: 'https://t.me/techhandservices1',
  channelUrl: 'https://t.me/techhandservices',
},
social: { khamsat, mostaql, facebook }
```

- The WhatsApp number is used to build `https://wa.me/963940630928?text=…` links everywhere. Update the number and display value together.
- WhatsApp prefill is supported by WhatsApp click-to-chat and is encoded with `encodeURIComponent()`.
- The site never claims a message was delivered; it only opens the app/chat.

### Telegram

Both official URLs are centralized. Telegram does **not** reliably support prefilled text for user-to-user chats, so actions that need a structured message:

1. copy the prepared message to the clipboard, and
2. open the direct Telegram conversation.

The UI explicitly tells the visitor to paste and send the message. The floating Telegram button and header/footer links open the direct chat directly.

### ShamCash — important

ShamCash is **not configured** in the shipped build by design. No wallet ID, recipient name, currency, QR code, or payment URL was invented.

```js
payment: {
  shamCashEnabled: false,
  shamCashAccountName: '',
  shamCashWalletId: '',
  shamCashQRCode: '',
  supportedCurrencies: [],     // verified codes, e.g. ['SYP']
  officialPaymentUrl: '',      // optional, HTTPS only
}
```

To enable genuine manual payments:

1. Verify the recipient account name, wallet ID, supported currencies, and (if available) a genuine QR image.
2. Put the QR image in `public/assets/images/` and reference it as `/assets/images/your-qr.png` (or use a `data:image/…` URI). The production CSP allows `img-src 'self' data:`; remote `https:` images would be blocked unless you extend `img-src` in both the build CSP and `_headers`.
3. Fill `shamCashAccountName`, `shamCashWalletId`, `supportedCurrencies`, and optionally `officialPaymentUrl`.
4. Set `shamCashEnabled: true` only after the details are verified.
5. Rebuild.

Until all required fields are present, every payment action is visibly disabled, the section shows a “قيد التهيئة” state, and visitors are offered WhatsApp/Telegram inquiry instead. The QR button is disabled when no QR is configured.

The payment modal lets the visitor enter the agreed service, amount, currency, and transfer reference; it then copies/opens a structured confirmation through WhatsApp or Telegram. **Verification is manual.** No transaction is marked paid by the frontend, no API is simulated, and no wallet password, PIN, or one-time code is requested. Never put private API keys, wallet passwords, or payment secrets in this frontend.

The `window.PORTFOLIO_CONFIG_OVERRIDES` hook exists only so the automated test suite can exercise the configured workflow with clearly fake test values. It is not used in production.

### Projects

No projects are shipped because the original site did not include verifiable project data. Add genuine projects in **`src/projects.js`**:

```js
{
  id: 'unique-slug',
  nameAr, nameEn, categoryAr, categoryEn, descriptionAr, descriptionEn,
  technologies: ['React'],
  screenshots: [{ src: '/assets/images/projects/x.webp', altAr, altEn, width, height }],
  driveUrl: 'https://drive.google.com/…',        // optional, genuine only
  telegramPostUrl: 'https://t.me/…',             // optional, genuine only
  liveUrl: 'https://…',                          // optional
  service: 'data-entry'                          // optional request preset
}
```

Project cards, category filters, the details modal, screenshots, and the “Google Drive”, Telegram post, and live demo buttons appear only when the corresponding genuine data exists. Screenshots should be hosted locally (CSP `img-src 'self' data:`). Leave the array empty to show only the existing Khamsat, Mostaql, and Facebook destinations.

### Language, theme and translation

- Arabic is the source language and default; English is a complete secondary dictionary.
- Theme can be `system`, `light`, or `dark`; “system” follows the OS and is re-evaluated live. A tiny external boot script prevents theme flashing.
- Preferences are stored under `salhab.lang` and `salhab.theme`. No sensitive data is stored. `CONFIG.defaults.language` and `CONFIG.defaults.theme` are used when no preference exists; the pre-paint boot uses Arabic/system, so changing these defaults may cause a brief initial swap. `CONFIG.animations.enabled = false` disables motion globally.
- To change Arabic copy, edit the visible text in `index.html` and run `npm run build`. `scripts/extract-i18n.mjs` regenerates `src/translations.ar.json` for `data-i18n` keys and preserves JavaScript-only keys.
- Add the English translation in `src/translations.en.json`. Missing English entries fall back to Arabic rather than showing keys. The build reports missing/unused keys.
- `data-i18n-aria`, `data-i18n-placeholder`, `data-i18n-title`, and `data-i18n-content` cover accessible labels and metadata.

### Animation and accessibility

- `public/theme-init.js` sets a preliminary `data-motion` profile before paint; `src/app.js` refines it using reduced-motion, save-data, CPU/memory, pointer type, and viewport.
- `full`: GSAP hero + scroll reveals + subtle parallax/magnetic effects.
- `lite` (phones/tablets/coarse pointers): lightweight transforms, no ScrollTrigger reveals, deferred off-screen layout.
- `off` (reduced motion/save-data/very low power): no motion; content immediately visible.
- `prefers-reduced-motion` is always respected. CSS animations pause on hidden tabs.
- Accessibility: skip link, semantic landmarks, native `<dialog>` focus management, visible focus, labelled fields, inline errors, ARIA live statuses, keyboard menus, 44 px-class touch targets, and WCAG AA contrast.

---

## 5. WhatsApp, Telegram and payment behavior

### WhatsApp

- Every inquiry form offers **“إرسال عبر واتساب”**.
- The message is generated from the entered fields and services, encoded, and opened via click-to-chat.
- Service cards and the floating widget offer contextual messages.
- The widget never sends anything itself; it opens WhatsApp for the visitor to finish.

### Telegram

- Direct chat: `https://t.me/techhandservices1`
- Official channel: `https://t.me/techhandservices`
- Telegram is available in the header, hero, service cards, project details, inquiry forms, payment inquiries, contact section, footer, and floating buttons.
- “Join our Telegram channel”, “Contact us directly”, and the channel preview are included in the dedicated Telegram section.
- Structured messages are copied before Telegram opens; the UI states this and asks the visitor to paste/send.

### ShamCash

The full flow, when configured:

1. Request service → agree on scope and price.
2. Choose ShamCash.
3. Open the payment modal, review recipient details, copy them / show the configured QR.
4. Transfer the agreed amount in the ShamCash app.
5. Enter the transfer reference and send the prepared confirmation via WhatsApp or Telegram (copy-first for Telegram).
6. Wait for manual verification. No frontend state is changed to “paid”.

The manual workflow has no backend and stores no payment data.

---

## 6. PWA and offline

- `manifest.webmanifest`, 192/512/maskable icons, shortcuts, and `service-worker.js` are included.
- The service worker caches the app shell/static assets and serves `offline.html` for uncached navigations while offline.
- PWA install/service worker require **HTTPS** (or `localhost`/`127.0.0.1`). The core site and standalone edition work without PWA.
- Bump `VERSION` in `public/service-worker.js` when deploying asset changes so old caches are replaced.
- No customer inquiries, payment references, or private data are cached or stored by the service worker.

---

## 7. SEO

- Accurate Arabic title/description, canonical URL, Open Graph/Twitter metadata, and a locally generated OG image.
- `Person` and `Service` JSON-LD with real profile links; no fabricated reviews, ratings, prices, or qualifications.
- Semantic headings/landmarks, descriptive alt text, meaningful internal links.
- `robots.txt` and `sitemap.xml`.
- Update `site.url`, canonical tags, sitemap/robots URLs, and OG absolute URLs if the domain is not `https://ahmadsalhab.dev/`.
- Language is switched client-side, so there is one URL rather than separate `ar`/`en` URLs and no `hreflang` pair. This is intentional; add server-side localized routes if multilingual SEO URLs are required.

---

## 8. Security and privacy

- No secrets, API keys, payment credentials, or customer data in the frontend.
- Strict CSP meta in the production build and a full CSP in `public/_headers`.
- External links use `rel="noopener noreferrer"`.
- Forms are handled client-side; data is only used to compose an app message. It is not stored or sent to a server.
- No tracking, analytics, advertising, or unnecessary third-party requests. Fonts, images, and icons are self-hosted.
- `localStorage` contains only language and theme preference.
- Payment QR/screenshots are expected to be same-origin (CSP `img-src 'self' data:`). Use HTTPS-only links externally.
- `form-action 'none'`, `object-src 'none'`, and `frame-ancestors 'none'` (headers) reduce attack surface.

---

## 9. Deployment

### Netlify / Cloudflare Pages

1. `npm install && npm run build`.
2. Upload/deploy `dist/`.
3. `public/_headers` (copied to `dist/_headers`) provides CSP, additional security headers, and caching.
4. Set the custom domain and enable HTTPS.

### Nginx (example)

```nginx
root /var/www/ahmad-salhab/dist;
index index.html;

location = /index.html { add_header Cache-Control "no-cache"; }
location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
location /fonts/  { add_header Cache-Control "public, max-age=31536000, immutable"; }

add_header Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; media-src 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests" always;
add_header X-Content-Type-Options nosniff always;
add_header Referrer-Policy strict-origin-when-cross-origin always;
add_header X-Frame-Options DENY always;
```

If the site is deployed in a subdirectory, asset URLs (`/assets`, `/fonts`, canonical, WhatsApp-independent) need a matching base path. Root deployment is assumed.

### Vercel

Use `vercel.json` to reproduce the `_headers` policy (Vercel does not read Netlify `_headers`). The meta CSP still applies from `dist/index.html`, but `frame-ancestors` requires a header.

### Static file testing

The site can be opened as `dist/standalone.html` or `standalone.html` from disk. Inline CSS/JS/fonts/images make the core site self-contained. Service worker, manifest, and HTTP cache headers only apply on an HTTPS/localhost server.

---

## 10. Performance

Production build (latest measured build):

- `index.html` ≈ 155 KB (≈ 24 KB gzip)
- CSS ≈ 136 KB (≈ 25 KB gzip)
- JS ≈ 224 KB (≈ 76 KB gzip, includes GSAP/ScrollTrigger)
- Standalone edition ≈ 689 KB on disk (all CSS/JS/fonts/images inline)
- Total resource transfer observed under test: ≈ 198.5 KB

Measured in this environment (Chrome 158, Vite preview with compression, yield-oriented `PerformanceObserver` runs):

| Profile | Latest 3-run median | LCP across repeated runs | CLS |
| --- | ---: | ---: | ---: |
| Mobile, 4× CPU + 1.6 Mbps / 150 ms | **4.42 s** | 1.34 s – 5.58 s | 0.00 |
| Mobile, unthrottled localhost | **0.49 s** | 0.17 s – 0.57 s | 0.00 |
| Desktop, unthrottled localhost | **0.93 s** | 0.27 s – 1.32 s | < 0.001 |

The 4× CPU simulation ran on a shared Windows desktop with other Chrome processes; results were not stable enough to claim a guaranteed 2.5 s LCP. CLS remained zero in every run, TTFB was ~155 ms in the throttled runs, and the synthetic profile is harsher than a typical mobile device. The unthrottled numbers are stable. Full runs and methodology are in `QA-REPORT.md` and `qa/perf-results.json`.

**Lighthouse was not completed in this environment.** Lighthouse 13.6 repeatedly terminated with `Connection closed` / `Target closed` against Chrome 158; no scores are claimed or fabricated. Core Web Vitals above were measured directly with `PerformanceObserver` and Chrome DevTools Protocol throttling. Run Lighthouse on your deployment for an official report.

Optimizations include: compiled CSS, no CDN, deferred JS, self-hosted font subsets, preloaded critical fonts, lazy/deferred icon hydration, critical icons inline, SVG sprite cached separately, `content-visibility` on low-power/mobile layouts, no full-screen blur on phones, `fetchpriority="low"` on the non-critical about image, reduced motion support, and PWA runtime caching.

---

## 11. Accessibility

- WCAG 2.2 AA target; **axe reports zero violations** across desktop/mobile, light/dark, Arabic/English, and open drawer/modal/menu/widget states.
- One H1, semantic landmarks, labelled forms, native dialogs, focus trapping/restoration, ESC/backdrop behavior, visible focus rings, skip link, screen-reader statuses, 44 px-class targets.
- No animation is required to reveal essential content; reduced motion removes motion and defers off-screen layout safely.
- Icons are decorative (`aria-hidden`); icon-only controls have accessible names.

---

## 12. Testing

See **`QA-REPORT.md`** for the full report.

```bash
npm run test:e2e
```

Coverage includes: navigation and far anchor landing, theme/language persistence, RTL/LTR, mobile drawer and keyboard, WhatsApp URL generation, Telegram copy+open, form validation, modal focus/scroll isolation, configured/unconfigured ShamCash states, copy/QR/confirmation, platform portfolio links, no fabricated projects, 11 responsive widths, axe WCAG 2.2 AA, `file://` standalone, service worker/offline, and no horizontal overflow.

---

## 13. Known limitations

- ShamCash is intentionally unconfigured; payment actions stay disabled until verified owner data is supplied. No automated payment API is implemented.
- Telegram cannot reliably prefill user-chat messages; the site copies the message and opens the chat. WhatsApp uses the supported `?text=` prefill.
- Email opens the visitor's mail app; there is no email backend and the site does not claim to send email.
- No genuine project entries or certificate files were in the original content; no project cards or certificate preview/download buttons are fabricated. Add genuine ones through `src/projects.js` or HTML.
- Project screenshots and the ShamCash QR must be hosted same-origin (or as data URIs) to satisfy the CSP.
- Client-side language switching uses one URL; no separate `/ar` and `/en` URLs or hreflang pairs.
- Lighthouse scores are not reported because the tool failed in this environment.
- Browser automation ran on Google Chrome. Microsoft Edge could not connect to the local HTTP test server in this environment, but the self-contained file was verified in Edge (RTL, CSS, sections, language switching, no errors). Firefox/Safari were not available. Run the suite in those browsers on your deployment.
- Screenshots were captured for review; automated geometry, contrast, axe, overflow, and interaction checks were used. A final human visual pass on the production domain is recommended.
- PWA install and service worker require HTTPS/localhost. The self-contained file works without them.
- The `_headers` file is Netlify/Cloudflare-Pages syntax; other hosts need equivalent header configuration.

---

## 14. Third-party notices

See **`THIRD_PARTY_NOTICES.md`** and `public/fonts/OFL.txt`.

Original personal details, qualification statements, education, certificates, languages, and platform links were preserved. The Services section was replaced with the owner-provided list; the former service prices, tech tags, and per-service external links were removed because the new list did not provide replacement prices or matching links. No achievements, reviews, statistics, wallet data, certificates, or prices were invented.
