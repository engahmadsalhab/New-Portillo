import { test, expect } from '@playwright/test';

test.describe('navigation, theme and language', () => {
  test('every internal link points to an existing section', async ({ page }) => {
    await page.goto('/');
    const missing = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="#"]')]
        .map((anchor) => anchor.getAttribute('href'))
        .filter((href) => href && href.length > 1)
        .filter((href) => !document.querySelector(href)),
    );
    expect(missing).toEqual([]);
  });

  test('desktop navigation scrolls and highlights the active section', async ({ page }) => {
    await page.goto('/');
    await page.locator('.desktop-nav a[data-nav="services"]').click();
    await page.waitForTimeout(1200);
    await expect(page).toHaveURL(/#services$/);
    const geometry = await page.evaluate(() => ({
      top: document.getElementById('services').getBoundingClientRect().top,
      header: document.getElementById('site-header').getBoundingClientRect().height,
      active: document.querySelector('.nav-link[data-nav="services"]')?.classList.contains('is-active'),
      current: document.querySelector('.nav-link[data-nav="services"]')?.getAttribute('aria-current'),
    }));
    expect(geometry.top).toBeGreaterThan(0);
    expect(geometry.top).toBeLessThan(geometry.header + 60);
    expect(geometry.active).toBe(true);
    expect(geometry.current).toBe('location');
  });

  test('mobile drawer is keyboard accessible and closes after navigation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#mobile-toggle').click();
    const drawer = page.locator('#mobile-drawer');
    await expect(drawer).toHaveAttribute('open', '');
    expect(await drawer.locator('.drawer-nav a').count()).toBe(10);
    await expect(page.locator('#mobile-toggle')).toHaveAttribute('aria-expanded', 'true');
    await drawer.locator('.drawer-nav a[href="#payments"]').click();
    await page.waitForTimeout(2200);
    await expect(drawer).not.toHaveAttribute('open', '');
    await expect(page).toHaveURL(/#payments$/);
    const landing = await page.evaluate(() => {
      const section = document.getElementById('payments').getBoundingClientRect();
      const card = document.querySelector('.payment-card').getBoundingClientRect();
      return { top: section.top, cardTop: card.top, header: document.getElementById('site-header').getBoundingClientRect().height };
    });
    expect(landing.top).toBeGreaterThan(landing.header - 2);
    expect(landing.top).toBeLessThan(landing.header + 60);
    expect(landing.cardTop).toBeLessThan(844);
    await page.locator('#mobile-toggle').click();
    await page.keyboard.press('Escape');
    await expect(drawer).not.toHaveAttribute('open', '');
  });

  test('theme selector follows the system and persists an explicit choice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
    await page.locator('#theme-trigger').click();
    await page.locator('#theme-menu [data-set-theme="light"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'light');
    expect(await page.evaluate(() => localStorage.getItem('salhab.theme'))).toBe('light');
  });

  test('language switch updates direction, copy, metadata and persists', async ({ page }) => {
    await page.goto('/');
    await page.locator('#lang-toggle').click();
    await page.waitForTimeout(300);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('.desktop-nav a[data-nav="home"]')).toHaveText('Home');
    await expect(page.locator('.hero-cta .btn-primary')).toHaveText(/Request a service now/);
    expect(await page.title()).toContain('Ahmad Salhab');
    expect(await page.evaluate(() => localStorage.getItem('salhab.lang'))).toBe('en');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await page.locator('#lang-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('.desktop-nav a[data-nav="home"]')).toHaveText('الرئيسية');
  });

  test('theme menu supports arrow keys and Escape', async ({ page }) => {
    await page.goto('/');
    await page.locator('#theme-trigger').click();
    await expect(page.locator('#theme-trigger')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(page.locator('#theme-trigger')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#theme-trigger')).toBeFocused();
  });
});
