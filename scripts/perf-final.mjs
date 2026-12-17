import { chromium } from 'playwright';
import fs from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function run({ mobile, throttle, cacheDisabled }) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (cacheDisabled) await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (throttle) {
    await cdp.send('Network.emulateNetworkConditions', { offline:false, latency:150, downloadThroughput:(1.6*1024*1024)/8, uploadThroughput:(750*1024)/8, connectionType:'cellular3g' });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  await page.addInitScript(() => {
    window.__perf = { lcp:0, cls:0, paints:[], long:[] };
    const observe = (type, cb) => { try { new PerformanceObserver((list) => list.getEntries().forEach(cb)).observe({ type, buffered: true }); } catch {} };
    observe('largest-contentful-paint', (e) => { window.__perf.lcp = Math.max(window.__perf.lcp, e.startTime); });
    observe('layout-shift', (e) => { if (!e.hadRecentInput) window.__perf.cls += e.value; });
    observe('longtask', (e) => { window.__perf.long.push(e.duration); });
    observe('paint', (e) => { window.__perf.paints.push({ name:e.name, start:Math.round(e.startTime) }); });
  });
  await page.goto('http://127.0.0.1:4173/', { waitUntil:'load', timeout:120000 });
  await page.waitForTimeout(5000);
  const data = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    return {
      lcp: Math.round(window.__perf.lcp),
      cls: +window.__perf.cls.toFixed(4),
      fcp: window.__perf.paints.find((p) => p.name === 'first-contentful-paint')?.start || 0,
      ttfb: Math.round(nav.responseStart),
      domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
      load: Math.round(nav.loadEventEnd),
      longTaskTotal: Math.round(window.__perf.long.reduce((a,b)=>a+b,0)),
      longTaskMax: Math.round(Math.max(0, ...window.__perf.long)),
      longTaskCount: window.__perf.long.length,
      transferKB: +(resources.reduce((a,r)=>a+(r.transferSize||0),0) / 1024).toFixed(1),
      domNodes: document.getElementsByTagName('*').length,
    };
  });
  await context.close();
  return data;
}

const runs = {};
for (const profile of [
  ['mobile-throttled', { mobile:true, throttle:true, cacheDisabled:true }],
  ['mobile-fast', { mobile:true, throttle:false, cacheDisabled:true }],
  ['desktop-fast', { mobile:false, throttle:false, cacheDisabled:true }],
]) {
  const [name, opts] = profile;
  runs[name] = [];
  for (let i=0;i<3;i++) runs[name].push(await run(opts));
}
const median = (values) => { const s=[...values].sort((a,b)=>a-b); return s[Math.floor(s.length/2)]; };
const summary = {};
for (const [name, values] of Object.entries(runs)) {
  summary[name] = {};
  for (const key of ['lcp','fcp','cls','ttfb','domContentLoaded','load','longTaskTotal','longTaskMax','transferKB','domNodes']) {
    summary[name][key] = key === 'cls' ? +median(values.map(v=>v[key])).toFixed(4) : median(values.map(v=>v[key]));
  }
  summary[name].runs = values;
}
fs.mkdirSync('qa', { recursive: true });
fs.writeFileSync('qa/perf-results.json', JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
await browser.close();
