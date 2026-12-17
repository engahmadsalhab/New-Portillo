import { test, expect } from '@playwright/test';

function configuredPayment() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="220" height="220" fill="white"/><text x="110" y="115" font-size="14" text-anchor="middle" fill="black">TEST QR ONLY</text></svg>`;
  return {
    payment: {
      shamCashEnabled: true,
      shamCashAccountName: 'TEST ONLY — Not a real account',
      shamCashWalletId: 'TEST-WALLET-0000',
      shamCashQRCode: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
      supportedCurrencies: ['SYP', 'USD'],
      officialPaymentUrl: 'https://example.com/test-payment',
    },
  };
}

test.describe('ShamCash payment workflow', () => {
  test('missing configuration disables every payment action and explains why', async ({ page }) => {
    await page.goto('/');
    await page.locator('#payments').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await expect(page.locator('[data-payment-status-text]').first()).toHaveText('قيد التهيئة');
    const disabled = await page.locator('[data-payment-start]').evaluateAll((elements) =>
      elements.every((element) => element.disabled),
    );
    expect(disabled).toBe(true);
    const copyDisabled = await page.locator('[data-payment-copy]').evaluateAll((elements) =>
      elements.every((element) => element.disabled),
    );
    expect(copyDisabled).toBe(true);
    await expect(page.locator('[data-payment-config-notice]')).toBeVisible();
    await page.locator('[data-payment-info]').click();
    await expect(page.locator('#payment-dialog')).toHaveAttribute('open', '');
    await expect(page.locator('[data-payment-ready]')).toBeHidden();
    await expect(page.locator('[data-payment-modal-unconfigured]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('body')).not.toContainText('تم الدفع بنجاح');
    await expect(page.locator('body')).not.toContainText('payment verified');
  });

  test('configured account loads details, validates, copies and opens confirmation', async ({ page }) => {
    await page.addInitScript((overrides) => {
      window.PORTFOLIO_CONFIG_OVERRIDES = overrides;
      window.__opened = [];
      const nativeClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function click() {
        if (this.target === '_blank' && this.href) window.__opened.push(this.href);
        return nativeClick.call(this);
      };
    }, configuredPayment());
    await page.goto('/');
    await page.locator('#payments').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await expect(page.locator('[data-payment-status-text]').first()).toHaveText('الدفع متاح');
    await expect(page.locator('.payment-card [data-payment-account]')).toHaveText('TEST ONLY — Not a real account');
    await expect(page.locator('.payment-card [data-payment-wallet]')).toHaveText('TEST-WALLET-0000');
    await expect(page.locator('.payment-card [data-payment-currencies]')).toHaveText('SYP · USD');
    const startEnabled = await page.locator('[data-payment-start]').evaluateAll((elements) =>
      elements.every((element) => !element.disabled),
    );
    expect(startEnabled).toBe(true);

    await page.locator('[data-payment-start]').first().click();
    await expect(page.locator('#payment-dialog')).toHaveAttribute('open', '');
    await expect(page.locator('[data-payment-ready]')).toBeVisible();
    await expect(page.locator('#pay-currency option')).toHaveCount(2);

    await page.locator('#payment-form button[type="submit"]').click();
    await expect(page.locator('#payment-form .field-error:not([hidden])')).toHaveCount(4);

    await page.fill('#pay-name', 'Payment Client');
    await page.selectOption('#pay-service', 'data-entry');
    await page.fill('#pay-amount', '50');
    await page.selectOption('#pay-currency', 'USD');
    await page.fill('#pay-reference', 'REF-TEST-1234');

    await page.locator('#payment-form button[type="submit"]').click();
    await page.waitForTimeout(500);
    const opened = await page.evaluate(() => window.__opened);
    expect(opened.length).toBeGreaterThan(0);
    const decoded = decodeURIComponent(opened.at(-1)).replace(/\+/g, ' ');
    expect(decoded).toContain('Payment Client');
    expect(decoded).toContain('50');
    expect(decoded).toContain('USD');
    expect(decoded).toContain('REF-TEST-1234');
    for (const openPage of page.context().pages()) {
      if (openPage !== page) await openPage.close().catch(() => {});
    }

    await page.locator('[data-payment-copy-details]').click();
    await expect(page.locator('[data-copy-details-status]')).toContainText('بيانات الدفع');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('TEST-WALLET-0000');
    expect(clipboard).toContain('SYP · USD');

    await page.locator('#payment-dialog [data-payment-qr]').click();
    await expect(page.locator('#qr-dialog')).toHaveAttribute('open', '');
    expect(await page.locator('#qr-dialog img').getAttribute('src')).toContain('data:image/svg+xml');
    await page.keyboard.press('Escape');

    await expect(page.locator('#payment-form .form-status')).toContainText('تم فتح واتساب');
    await expect(page.locator('#payment-form')).not.toContainText('تم التحقق من الدفع');
  });

  test('payment card QR and copy actions remain disabled without a configured QR', async ({ page }) => {
    await page.addInitScript(() => {
      window.PORTFOLIO_CONFIG_OVERRIDES = {
        payment: {
          shamCashEnabled: true,
          shamCashAccountName: 'TEST ONLY',
          shamCashWalletId: 'TEST-WALLET',
          supportedCurrencies: ['SYP'],
        },
      };
    });
    await page.goto('/');
    await page.locator('#payments').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const qrDisabled = await page.locator('[data-payment-qr]').evaluateAll((elements) =>
      elements.every((element) => element.disabled),
    );
    expect(qrDisabled).toBe(true);
    await expect(page.locator('.payment-card [data-payment-account]')).toHaveText('TEST ONLY');
  });
});
