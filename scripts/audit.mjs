import { chromium } from 'playwright';
import fs from 'node:fs';
const widths = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920, 2560];
const out = 'shots/audit'; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
for (const width of widths) {
  const page = await browser.newPage({ viewport: { width, height: width < 768 ? 844 : 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1200);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(35);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  const metrics = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
    const ignored = new Set(['orb', 'hero-ambient', 'hero-grid', 'telegram-banner-ambient', 'visual-glow', 'media-glow', 'tg-orbit', 'scroll-progress', 'theme-menu']);
    const overflow = [];
    document.querySelectorAll('body *').forEach((el) => {
      if (ignored.has(el.className) || el.closest('.orb, .hero-ambient, .telegram-banner-ambient, .scroll-progress, .theme-menu, .wa-panel, .modal, .drawer-dialog')) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.right > vw + 1.5 || r.left < -1.5) {
        overflow.push({ tag: el.tagName, cls: String(el.className).slice(0,80), ...rect(el), text: (el.textContent||'').trim().slice(0,40) });
      }
    });
    const nav = document.querySelector('.desktop-nav');
    const navStyle = nav ? getComputedStyle(nav) : null;
    const headerKids = [...document.querySelector('.header-inner').children].map((el) => ({ cls: el.className, ...rect(el) }));
    const btnClips = [...document.querySelectorAll('.header-actions .btn, .hero-cta .btn')].filter((el) => el.offsetWidth && el.scrollWidth > el.clientWidth + 2).map((el) => ({ text: el.textContent.trim(), w: el.clientWidth, sw: el.scrollWidth }));
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
    const images = [...document.images].map((img) => ({ src: img.currentSrc.split('/').slice(-1)[0], ok: img.complete && img.naturalWidth > 0, w: img.getBoundingClientRect().width, h: img.getBoundingClientRect().height }));
    const fabs = [...document.querySelectorAll('.fab')].map((el) => ({ cls: el.className, ...rect(el) }));
    const sections = [...document.querySelectorAll('main > section')].map((s) => ({ id: s.id, ...rect(s) }));
    const cardOverflows = [];
    document.querySelectorAll('.service-card, .bento-card, .platform-card, .payment-card, .certificate-card, .modal-card').forEach((card) => {
      if (!card.offsetWidth) return;
      const c = card.getBoundingClientRect();
      [...card.querySelectorAll(':scope > *')].forEach((child) => {
        const s = getComputedStyle(child);
        if (s.position === 'absolute' || s.display === 'none') return;
        const r = child.getBoundingClientRect();
        if (r.width && (r.right > c.right + 6 || r.left < c.left - 6)) cardOverflows.push({ cls: card.className, child: child.className, delta: Math.round(Math.max(r.right-c.right, c.left-r.left)) });
      });
    });
    return {
      vw, vh, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
      overflowCount: overflow.length, overflow: overflow.slice(0, 12),
      navDisplay: navStyle?.display, navWidth: nav ? rect(nav) : null, navScrollW: nav?.scrollWidth,
      headerKids, btnClips, dupIds, images, fabs,
      fabsOverlap: fabs.length === 2 ? !(fabs[0].bottom <= fabs[1].y || fabs[1].bottom <= fabs[0].y || fabs[0].right <= fabs[1].x || fabs[1].right <= fabs[0].x) : null,
      sections: sections.map((s) => ({ id: s.id, w: s.w, h: s.h })),
      cardOverflows,
      menuOpen: document.querySelector('#theme-menu')?.hidden === false,
      heroTitle: rect(document.querySelector('.hero-title')),
      heroVisual: rect(document.querySelector('.hero-visual')),
      bodyOverflowX: getComputedStyle(document.body).overflowX,
    };
  });
  await page.screenshot({ path: `${out}/${width}-top.png` });
  if ([320, 390, 768, 1024, 1440, 1920, 2560].includes(width)) {
    await page.screenshot({ path: `${out}/${width}-full.png`, fullPage: true });
  }
  results.push({ width, errors: [...new Set(errors)], metrics });
  await page.close();
}
fs.writeFileSync('shots/audit.json', JSON.stringify(results, null, 2));
for (const r of results) {
  const m = r.metrics;
  console.log(`\n== ${r.width}px == scrollW ${m.scrollW}/${m.vw} overflow=${m.overflowCount} errors=${r.errors.length} nav=${m.navDisplay} ${m.navWidth ? m.navWidth.w + '/' + m.navScrollW : ''} fabsOverlap=${m.fabsOverlap} cardOverflow=${m.cardOverflows.length} imagesOk=${m.images.filter(i=>i.ok).length}/${m.images.length}`);
  if (r.errors.length) console.log(' errors:', r.errors.slice(0,6));
  if (m.overflow.length) console.log(' overflow:', JSON.stringify(m.overflow.slice(0,4)));
  if (m.btnClips.length) console.log(' btnClips:', JSON.stringify(m.btnClips));
  if (m.fabs.length) console.log(' fabs:', JSON.stringify(m.fabs));
  if (m.cardOverflows.length) console.log(' cardOverflows:', JSON.stringify(m.cardOverflows.slice(0,4)));
  if (m.dupIds.length) console.log(' dupIds:', m.dupIds);
}
await browser.close();
