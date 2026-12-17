import { test, expect } from '@playwright/test';

async function openInquiryFromService(page) {
  await page.locator('[data-service-card="wordpress-data"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.locator('[data-service-card="wordpress-data"] [data-request-service]').click();
  await expect(page.locator('#inquiry-dialog')).toHaveAttribute('open', '');
}

test.describe('WhatsApp and Telegram inquiries', () => {
  test('service cards prefill the inquiry form and validation is accessible', async ({ page }) => {
    await page.goto('/');
    await openInquiryFromService(page);
    await expect(page.locator('#inq-service')).toHaveValue('wordpress-data');
    await page.locator('#inquiry-form button[type="submit"]').click();
    await expect(page.locator('#inquiry-form .field-error:not([hidden])')).toHaveCount(2);
    await expect(page.locator('#inq-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#inq-name')).toBeFocused();
    await page.fill('#inq-name', 'عميل تجريبي');
    await page.selectOption('#inq-service', 'data-entry');
    await page.fill('#inq-description', 'أحتاج إلى موقع تعريفي بسيط بخمس صفحات.');
    await page.fill('#inq-budget', '100 دولار');
    const popupPromise = page.waitForEvent('popup');
    await page.locator('#inquiry-form button[type="submit"]').click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded').catch(() => {});
    const decoded = decodeURIComponent(popup.url()).replace(/\+/g, ' ');
    expect(decoded).toContain('عميل تجريبي');
    expect(decoded).toContain('إدخال بيانات المستندات');
    expect(decoded).toContain('100 دولار');
    await popup.close();
    await expect(page.locator('#inquiry-form .form-status')).toContainText('تم فتح واتساب');
  });

  test('Telegram form flow copies the message before opening the chat', async ({ page }) => {
    await page.goto('/');
    await openInquiryFromService(page);
    await page.fill('#inq-name', 'Telegram Client');
    await page.fill('#inq-description', 'I need a small WordPress website with five pages.');
    await page.selectOption('#inq-service', 'wordpress-data');
    const popupPromise = page.waitForEvent('popup');
    await page.locator('#inquiry-form [data-send-telegram]').click();
    const popup = await popupPromise;
    expect(popup.url()).toBe('https://t.me/techhandservices1');
    await popup.close();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('Telegram Client');
    expect(clipboard).toContain('WordPress');
    await expect(page.locator('#inquiry-form .form-status')).toContainText('تيليجرام');
  });

  test('contact form validates and produces a WhatsApp message', async ({ page }) => {
    await page.goto('/');
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await page.locator('#contact-form button[type="submit"]').click();
    await expect(page.locator('#contact-form .field-error:not([hidden])')).toHaveCount(3);
    await page.fill('#contact-name', 'Contact Client');
    await page.selectOption('#contact-service', 'thesis-formatting');
    await page.fill('#contact-description', 'I need a UX review for a dashboard with several screens.');
    const popupPromise = page.waitForEvent('popup');
    await page.locator('#contact-form button[type="submit"]').click();
    const popup = await popupPromise;
    const decoded = decodeURIComponent(popup.url()).replace(/\+/g, ' ');
    expect(decoded).toContain('Contact Client');
    expect(decoded).toContain('الماجستير');
    await popup.close();
  });

  test('floating widget offers quick messages for either channel', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wa-toggle').click();
    await expect(page.locator('#wa-panel')).toBeVisible();
    await page.locator('[data-quick="uxui"]').click();
    const href = await page.locator('#wa-send').getAttribute('href');
    expect(decodeURIComponent(href)).toContain('تصميم واجهة مستخدم');
    await page.locator('#wa-send-tg').click();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('تصميم واجهة مستخدم');
    await page.keyboard.press('Escape');
    await expect(page.locator('#wa-panel')).toBeHidden();
  });

  test('modal keeps focus on its content and prevents backdrop scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('[data-open-inquiry]').first().click();
    const card = page.locator('#inquiry-dialog .modal-card');
    await expect(card).toBeVisible();
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.move(12, 720);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.scrollY);
    expect(Math.abs(after - before)).toBeLessThan(20);
    expect(await card.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  });

  test('all external links use safe rel attributes', async ({ page }) => {
    await page.goto('/');
    const unsafe = await page.evaluate(() =>
      [...document.querySelectorAll('a[target="_blank"]')]
        .filter((anchor) => !anchor.rel.includes('noopener') || !anchor.rel.includes('noreferrer'))
        .map((anchor) => anchor.href),
    );
    expect(unsafe).toEqual([]);
  });
});
