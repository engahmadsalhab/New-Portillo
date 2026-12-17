import { test, expect } from '@playwright/test';

test.describe('services', () => {
  test('shows two clear groups with the complete updated list', async ({ page }) => {
    await page.goto('/');
    await page.locator('#services').scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);

    await expect(page.locator('.core-service')).toHaveCount(11);
    await expect(page.locator('.micro-service')).toHaveCount(16);
    await expect(page.locator('.service-group h3')).toHaveText(['الخدمات الأساسية', 'الخدمات الإضافية المصغّرة']);
    await expect(page.locator('.service-group')).toHaveCount(2);
    await expect(page.locator('.service-price')).toHaveCount(0);
    await expect(page.locator('#services .service-link')).toHaveCount(0);

    const titles = await page.locator('#services h4').allTextContents();
    for (const title of [
      'إدخال بيانات المستندات',
      'إدخال بيانات مواقع WordPress',
      'إنشاء وتوليد الصور بالذكاء الاصطناعي',
      'حل تقييمات البرمجة وتقنية المعلومات',
      'تنسيق مستندات Word',
      'تنسيق رسائل الماجستير والدكتوراه',
      'الدعم التقني',
      'إنشاء عروض PowerPoint',
      'كتابة مستندات Word',
      'تصميم بطاقات الأعمال',
      'تحويل PDF إلى Word/Excel',
      'التعرف الضوئي OCR للمستندات والصور',
      'نماذج PDF قابلة للتعبئة',
      'دمج/تقسيم/ضغط PDF',
      'تحويل Excel إلى قائمة جهات اتصال للهاتف',
      'إنشاء وتنسيق السيرة الذاتية CV',
      'تصاميم Canva بسيطة',
      'إنشاء ترجمات SRT/VTT',
      'الدعم التقني عن بُعد',
      'إرشاد تثبيت البرامج',
      'إعداد محتوى التواصل الاجتماعي بالذكاء الاصطناعي',
      'دروس وتوضيح في تقنية المعلومات والبرمجة',
      'تنسيق مشاريع التخرج',
      'فرمتة الحواسيب وتنزيل الأنظمة جميعها',
      'تنزيل البرامج الأساسية',
      'تنزيل البرامج الهندسية',
    ]) {
      expect(titles.some((value) => value.includes(title))).toBe(true);
    }
    const audio = page.locator('[data-service-card="audio-transcription"]');
    await expect(audio).toContainText('خدمة التفريغ الصوتي');
    await expect(audio).toContainText('Audio Transcription');

    for (const oldTitle of ['تطوير الواجهات الأمامية', 'تصميم UX/UI', 'تطوير WordPress', 'تطوير Python', 'تصميم Canva']) {
      await expect(page.locator('#services')).not.toContainText(oldTitle);
    }
  });

  test('request form options are grouped and prefill every new service', async ({ page }) => {
    await page.goto('/');
    for (const selectId of ['contact-service', 'inq-service', 'pay-service']) {
      const select = page.locator(`#${selectId}`);
      await expect(select.locator('option')).toHaveCount(29);
      await expect(select.locator('optgroup')).toHaveCount(2);
    }

    await page.locator('[data-service-card="pdf-conversion"] .micro-request').scrollIntoViewIfNeeded();
    await page.locator('[data-service-card="pdf-conversion"] .micro-request').click();
    await expect(page.locator('#inquiry-dialog')).toHaveAttribute('open', '');
    await expect(page.locator('#inq-service')).toHaveValue('pdf-conversion');
    await page.keyboard.press('Escape');

    const waHref = await page.locator('[data-service-card="word-formatting"] [data-service-wa]').getAttribute('href');
    expect(decodeURIComponent(waHref)).toContain('تنسيق مستندات Word');

    const audioOption = page.locator('#contact-service option[value="audio-transcription"]');
    await expect(audioOption).toContainText('خدمة التفريغ الصوتي');
    await expect(audioOption).toContainText('Audio Transcription');
  });
});


  test('category filters narrow the list and Show all restores every service', async ({ page }) => {
    await page.goto('/');
    await page.locator('#services').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);

    await expect(page.locator('[data-service-filter]')).toHaveCount(6);
    await expect(page.locator('[data-service-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-filter-count="all"]')).toHaveText('27');
    await expect(page.locator('[data-filter-count="it"]')).toHaveText('8');
    await expect(page.locator('#services [data-service-category]:not([hidden])')).toHaveCount(27);

    await page.locator('[data-service-filter="data"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('[data-service-filter="data"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-service-filter="all"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#services [data-service-category]:not([hidden])')).toHaveCount(7);
    await expect(page.locator('.service-group .group-count')).toHaveText(['خدمتان', '5 خدمات']);
    await expect(page.locator('#service-filter-status')).toContainText('تم تحديث');

    await page.locator('[data-service-filter="it"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#services [data-service-category]:not([hidden])')).toHaveCount(8);
    await expect(page.locator('.service-group .group-count')).toHaveText(['خدمتان', '6 خدمات']);

    await page.locator('[data-service-filter="all"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#services [data-service-category]:not([hidden])')).toHaveCount(27);
    await expect(page.locator('.service-group .group-count')).toHaveText(['11 خدمة', '16 خدمة']);
    await expect(page.locator('[data-service-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
  });
