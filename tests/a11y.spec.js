import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SCENARIOS = [
  { name: 'desktop light Arabic', width: 1440, height: 900, lang: 'ar', theme: 'light' },
  { name: 'desktop dark Arabic', width: 1440, height: 900, lang: 'ar', theme: 'dark' },
  { name: 'mobile light English', width: 390, height: 844, lang: 'en', theme: 'light' },
  { name: 'mobile dark Arabic', width: 390, height: 844, lang: 'ar', theme: 'dark' },
];

async function scan(page) {
  return new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
}

test.describe('accessibility', () => {
  for (const scenario of SCENARIOS) {
    test(`${scenario.name} has no WCAG 2.2 AA violations`, async ({ page }) => {
      await page.setViewportSize({ width: scenario.width, height: scenario.height });
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: scenario.theme });
      await page.addInitScript(({ lang, theme }) => {
        localStorage.setItem('salhab.lang', lang);
        localStorage.setItem('salhab.theme', theme);
      }, { lang: scenario.lang, theme: scenario.theme });
      await page.goto('/');
      const results = await scan(page);
      expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    });
  }

  test('drawer, inquiry modal, theme menu and WhatsApp widget pass an axe scan', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    await page.locator('#mobile-toggle').click();
    let results = await scan(page);
    expect(results.violations).toEqual([]);
    await page.keyboard.press('Escape');

    await page.locator('[data-open-inquiry]').first().click();
    results = await scan(page);
    expect(results.violations).toEqual([]);
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#theme-trigger').click();
    results = await scan(page);
    expect(results.violations).toEqual([]);
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#wa-toggle').click();
    results = await scan(page);
    expect(results.violations).toEqual([]);
  });
});
