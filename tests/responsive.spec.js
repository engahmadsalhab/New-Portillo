import { test, expect } from '@playwright/test';

const WIDTHS = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920, 2560];

test.describe('responsive architecture', () => {
  for (const width of WIDTHS) {
    test(`${width}px has no horizontal overflow or broken layout`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await page.waitForTimeout(250);

      const metrics = await page.evaluate(() => {
        const fabs = [...document.querySelectorAll('.fab')].map((element) => {
          const rect = element.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        });
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          scrollX: (() => {
            window.scrollTo(500, 0);
            const value = window.scrollX;
            window.scrollTo(0, 0);
            return value;
          })(),
          sections: document.querySelectorAll('main > section').length,
          duplicateIds: (() => {
            const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
            return ids.filter((id, index) => ids.indexOf(id) !== index);
          })(),
          fabsInside: fabs.every((rect) => rect.left >= 0 && rect.right <= window.innerWidth + 0.5),
          fabsOverlap: fabs.length === 2
            ? !(fabs[0].bottom <= fabs[1].top || fabs[1].bottom <= fabs[0].top)
            : false,
          heroVisible: document.querySelector('.hero-title')?.getBoundingClientRect().height > 0,
          navVisible: getComputedStyle(document.querySelector('.desktop-nav')).display !== 'none',
          menuVisible: getComputedStyle(document.querySelector('.mobile-toggle')).display !== 'none',
          brandTextVisible: document.querySelector('.brand-text')?.getBoundingClientRect().width > 0,
        };
      });

      expect(metrics.scrollWidth).toBeLessThanOrEqual(width);
      expect(metrics.scrollX).toBe(0);
      expect(metrics.sections).toBe(10);
      expect(metrics.duplicateIds).toEqual([]);
      expect(metrics.fabsInside).toBe(true);
      expect(metrics.fabsOverlap).toBe(false);
      expect(metrics.heroVisible).toBe(true);
      expect(metrics.brandTextVisible).toBe(true);
      if (width >= 1180) {
        expect(metrics.navVisible).toBe(true);
        expect(metrics.menuVisible).toBe(false);
      } else {
        expect(metrics.navVisible).toBe(false);
        expect(metrics.menuVisible).toBe(true);
      }

      await page.evaluate(async () => {
        const step = Math.max(400, window.innerHeight * 0.7);
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await page.waitForTimeout(600);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      const clearance = await page.evaluate(() => {
        const fabs = document.querySelector('.fab-stack').getBoundingClientRect();
        const bottom = document.querySelector('.footer-bottom').getBoundingClientRect();
        return {
          overlap: !(fabs.bottom <= bottom.top || bottom.bottom <= fabs.top || fabs.right <= bottom.left || bottom.right <= fabs.left),
          gap: Math.round(fabs.top - bottom.bottom),
        };
      });
      expect(clearance.overlap).toBe(false);
      expect(clearance.gap).toBeGreaterThanOrEqual(10);
    });
  }
});
