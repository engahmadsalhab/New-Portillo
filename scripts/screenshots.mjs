import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const out = 'screenshots';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const BASE = 'http://127.0.0.1:4173/';

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = 360;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 190));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1300);
}

async function viewportShot(name, width, height, opts = {}) {
  const context = await browser.newContext({ viewport:{width,height}, deviceScaleFactor: 1, ...opts });
  const page = await context.newPage();
  if (opts.storage) await page.addInitScript((storage) => { for (const [k,v] of Object.entries(storage)) localStorage.setItem(k,v); }, opts.storage);
  await page.goto(BASE, { waitUntil:'networkidle' });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${out}/${name}.png` });
  await context.close();
}

await viewportShot('desktop-1440-light', 1440, 1000);
await viewportShot('desktop-1440-dark', 1440, 1000, { colorScheme:'dark', storage:{ 'salhab.theme':'dark' } });
await viewportShot('desktop-1440-english', 1440, 1000, { storage:{ 'salhab.lang':'en' } });
await viewportShot('tablet-768-light', 768, 1024);
await viewportShot('mobile-390-light', 390, 844);
await viewportShot('mobile-320-light', 320, 700);
await viewportShot('ultrawide-1920-light', 1920, 1080);

// Full pages after reveals
for (const [name, width, height, storage] of [
  ['desktop-1440-full-light', 1440, 1000, null],
  ['desktop-1440-full-dark', 1440, 1000, { 'salhab.theme':'dark' }],
  ['mobile-390-full-light', 390, 844, null],
  ['tablet-768-full-light', 768, 1024, null],
]) {
  const context = await browser.newContext({ viewport:{width,height}, deviceScaleFactor:1, colorScheme: storage?.['salhab.theme'] === 'dark' ? 'dark':'light' });
  const page = await context.newPage();
  if (storage) await page.addInitScript((s) => { for (const [k,v] of Object.entries(s)) localStorage.setItem(k,v); }, storage);
  await page.goto(BASE, { waitUntil:'networkidle' });
  await page.waitForTimeout(1200);
  await scrollThrough(page);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await context.close();
}

// Section/state captures
{
  const context = await browser.newContext({ viewport:{width:1440,height:1000} });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil:'networkidle' });
  await page.waitForTimeout(1500);
  await page.locator('#services').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/section-services-1440.png` });
  await page.locator('[data-service-filter="it"]').click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${out}/state-services-filtered-it-1440.png` });
  await page.locator('[data-service-filter="all"]').click();
  await page.waitForTimeout(300);
  await page.locator('#portfolio').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/section-portfolio-1440.png` });
  await page.locator('#telegram').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/section-telegram-1440.png` });
  await page.locator('#payments').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/section-payments-unconfigured-1440.png` });
  await page.locator('#theme-trigger').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/state-theme-menu-1440.png` });
  await page.keyboard.press('Escape');
  await page.locator('[data-platform-details="khamsat"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.locator('[data-platform-details="khamsat"]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/state-platform-dialog-1440.png` });
  await context.close();
}

{
  const context = await browser.newContext({ viewport:{width:390,height:844} });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil:'networkidle' });
  await page.waitForTimeout(1500);
  await page.locator('#mobile-toggle').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/state-mobile-drawer-390.png` });
  await page.keyboard.press('Escape');
  await page.locator('[data-open-inquiry]').first().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/state-inquiry-dialog-390.png` });
  await page.keyboard.press('Escape');
  await page.locator('#payments').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.locator('[data-payment-info]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/state-payment-unconfigured-390.png` });
  await page.keyboard.press('Escape');
  await page.locator('#wa-toggle').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/state-whatsapp-widget-390.png` });
  await context.close();
}

// Standalone edition
{
  const context = await browser.newContext({ viewport:{width:1280,height:900} });
  const page = await context.newPage();
  await page.goto(pathToFileURL(path.resolve('dist/standalone.html')).href, { waitUntil:'load' });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${out}/standalone-1280.png` });
  await context.close();
}

console.log(fs.readdirSync(out).sort().join('\n'));
await browser.close();
