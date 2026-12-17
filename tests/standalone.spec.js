import { test, expect } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

test.describe('self-contained edition and offline support', () => {
  test('standalone HTML works from file:// with no missing assets', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const url = pathToFileURL(path.resolve('standalone.html')).href;
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(1200);

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('.hero-title')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.site-header')).position)).toBe('sticky');
    expect(await page.evaluate(() => document.fonts.check('16px Tajawal'))).toBe(true);
    const imageLoaded = await page.evaluate(() => {
      const image = document.querySelector('.about-media img');
      return Boolean(image && image.complete && image.naturalWidth > 0);
    });
    expect(imageLoaded).toBe(true);
    await page.locator('#lang-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(errors).toEqual([]);
  });

  test('service worker controls the page and serves the offline fallback', async ({ page, context }) => {
    await page.goto('/');
    const ready = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 12000)),
      ]);
      return Boolean(registration?.active);
    });
    test.skip(!ready, 'Service workers are unavailable in this environment.');
    await page.reload({ waitUntil: 'networkidle' });
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    await context.setOffline(true);
    let sawOffline = false;
    try {
      await page.goto('/offline-uncached-route', { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForTimeout(500);
      sawOffline = (await page.locator('body').innerText()).includes('لا يوجد اتصال');
    } catch {
      sawOffline = false;
    } finally {
      await context.setOffline(false);
    }
    expect(sawOffline).toBe(true);
  });
});
