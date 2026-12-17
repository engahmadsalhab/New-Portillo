import { test, expect } from '@playwright/test';

const PLATFORM_URLS = {
  khamsat: 'https://khamsat.com/user/zakria_naser/services',
  mostaql: 'https://mostaql.com/u/Zakria_Naser',
  facebook: 'https://www.facebook.com/tech.hand.as',
};

test.describe('portfolio and Telegram', () => {
  test('platform cards link to the real profiles and open genuine details', async ({ page }) => {
    await page.goto('/');
    await page.locator('#portfolio').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    for (const [key, url] of Object.entries(PLATFORM_URLS)) {
      const card = page.locator(`[data-platform-details="${key}"]`).locator('xpath=ancestor::article[1]');
      const external = card.locator(`a[href="${url}"]`);
      await expect(external).toHaveCount(1);
      await expect(external).toHaveAttribute('target', '_blank');
      await expect(external).toHaveAttribute('rel', /noopener noreferrer/);
    }

    await page.locator('[data-platform-details="mostaql"]').click();
    await expect(page.locator('#platform-dialog')).toHaveAttribute('open', '');
    await expect(page.locator('#platform-dialog-title')).toHaveText('Mostaql — مستقل');
    await expect(page.locator('[data-platform-facts] li')).toHaveCount(3);
    await expect(page.locator('[data-platform-link]')).toHaveAttribute('href', PLATFORM_URLS.mostaql);
    await expect(page.locator('[data-platform-wa]')).toHaveAttribute('href', /wa\.me\/963940630928/);
    await expect(page.locator('[data-platform-tg]')).toHaveAttribute('href', 'https://t.me/techhandservices1');
    await page.keyboard.press('Escape');
  });

  test('no fabricated projects are rendered', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-projects-block]')).toBeHidden();
    await expect(page.locator('[data-project-open]')).toHaveCount(0);
    await expect(page.locator('a[href*="drive.google.com"]')).toHaveCount(0);
  });

  test('Telegram channel and direct links are present throughout the page', async ({ page }) => {
    await page.goto('/');
    const direct = await page.locator('a[href="https://t.me/techhandservices1"]').count();
    const channel = await page.locator('a[href="https://t.me/techhandservices"]').count();
    expect(direct).toBeGreaterThanOrEqual(5);
    expect(channel).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.fab-tg')).toHaveAttribute('href', 'https://t.me/techhandservices1');
    await expect(page.locator('#telegram .telegram-join')).toHaveAttribute('href', 'https://t.me/techhandservices');
    await expect(page.locator('#telegram .telegram-join')).toContainText('انضم إلى قناتنا على تيليجرام');
    await expect(page.locator('#telegram .telegram-copy .btn-glass')).toHaveAttribute('href', 'https://t.me/techhandservices1');
  });

  test('core service cards expose direct WhatsApp and Telegram inquiry actions', async ({ page }) => {
    await page.goto('/');
    const coreServices = ['data-entry', 'wordpress-data', 'ai-image', 'programming-assessments', 'word-formatting', 'thesis-formatting', 'it-support', 'powerpoint', 'word-writing', 'business-cards', 'audio-transcription'];
    for (const service of coreServices) {
      const card = page.locator(`[data-service-card="${service}"]`);
      await card.scrollIntoViewIfNeeded();
      await expect(card.locator(`[data-service-tg="${service}"]`)).toHaveAttribute('href', 'https://t.me/techhandservices1');
      await expect(card.locator(`[data-service-wa="${service}"]`)).toHaveAttribute('href', /wa\.me\/963940630928\?text=/);
    }
  });
});
