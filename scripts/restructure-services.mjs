import fs from 'node:fs';

const path = 'index.html';
let html = fs.readFileSync(path, 'utf8');

const core = [
  ['it-support', 'it', 'si-emerald', 'i-life-buoy', 'itSupport', 'الدعم التقني', 'تشخيص المشكلات التقنية وحلها للأنظمة والتطبيقات.'],
  ['thesis-formatting', 'office', 'si-blue', 'i-graduation-cap', 'thesisFormatting', 'تنسيق رسائل الماجستير والدكتوراه', 'تنسيق رسائل الماجستير والدكتوراه وفق دليل الجامعة ومتطلباتها.'],
  ['word-formatting', 'office', 'si-amber', 'i-file-text', 'wordFormatting', 'تنسيق مستندات Word', 'تنسيق مستندات Word بعناوين وفهارس وأنماط متناسقة وجاهزة للطباعة.'],
  ['data-entry', 'data', 'si-blue', 'i-database', 'dataEntry', 'إدخال بيانات المستندات', 'إدخال وتنظيم بيانات المستندات بدقة في الجداول أو الأنظمة المطلوبة.'],
  ['programming-assessments', 'it', 'si-rose', 'i-code-xml', 'programmingAssessments', 'حل تقييمات البرمجة وتقنية المعلومات', 'حل ومراجعة تقييمات البرمجة وتقنية المعلومات مع توضيح خطوات الحل.'],
  ['cv', 'office', 'si-blue', 'i-user-round', 'cv', 'إنشاء وتنسيق السيرة الذاتية CV', 'إنشاء أو تنسيق سيرة ذاتية واضحة واحترافية.'],
  ['pdf-conversion', 'data', 'si-blue', 'i-file-spreadsheet', 'pdfConversion', 'تحويل PDF إلى Word/Excel', 'تحويل ملفات PDF إلى مستندات Word أو Excel قابلة للتحرير.'],
  ['ocr', 'data', 'si-violet', 'i-scan-text', 'ocr', 'التعرف الضوئي OCR للمستندات والصور', 'استخراج النصوص القابلة للتحرير من المستندات والصور الممسوحة ضوئياً.'],
  ['graduation-formatting', 'office', 'si-fuchsia', 'i-scroll-text', 'graduationFormatting', 'تنسيق مشاريع التخرج', 'تنسيق مشاريع التخرج بما يتوافق مع متطلبات التسليم.'],
  ['audio-transcription', 'audio', 'si-fuchsia', 'i-mic', 'audioTranscription', 'خدمة التفريغ الصوتي', 'تفريغ المحتوى الصوتي إلى نص مكتوب مع مراجعة أولية.'],
  ['powerpoint', 'office', 'si-violet', 'i-presentation', 'powerpoint', 'إنشاء عروض PowerPoint', 'إعداد عروض PowerPoint منظمة وواضحة تناسب العرض التقديمي.'],
  ['business-cards', 'design', 'si-rose', 'i-credit-card', 'businessCards', 'تصميم بطاقات الأعمال', 'تصميم بطاقات أعمال أنيقة تعكس هوية النشاط.'],
];

const micro = [
  ['remote-it', 'it', 'si-emerald', 'i-monitor', 'remoteIt', 'الدعم التقني عن بُعد', 'دعم تقني عن بُعد واستكشاف الأعطال الشائعة وإصلاحها.'],
  ['computer-formatting', 'it', 'si-blue', 'i-cpu', 'computerFormatting', 'فرمتة الحواسيب وتنزيل الأنظمة جميعها', 'فرمتة الحواسيب وتثبيت أنظمة التشغيل المطلوبة وتجهيز الجهاز للاستخدام.'],
  ['essential-software', 'it', 'si-emerald', 'i-download', 'essentialSoftware', 'تنزيل البرامج الأساسية', 'تثبيت البرامج الأساسية التي يحتاجها الجهاز بعد الفرمتة أو للاستخدام اليومي.'],
  ['engineering-software', 'it', 'si-amber', 'i-box', 'engineeringSoftware', 'تنزيل البرامج الهندسية', 'تثبيت البرامج الهندسية المطلوبة وتجهيزها للعمل.'],
  ['software-install', 'it', 'si-amber', 'i-download', 'softwareInstall', 'إرشاد تثبيت البرامج', 'إرشاد إلى تثبيت وإعداد البرامج بطريقة صحيحة وآمنة.'],
  ['tutoring', 'it', 'si-rose', 'i-graduation-cap', 'tutoring', 'دروس وتوضيح في تقنية المعلومات والبرمجة', 'دروس وتوضيح في تقنية المعلومات والبرمجة بأسلوب عملي واضح.'],
  ['pdf-tools', 'data', 'si-amber', 'i-combine', 'pdfTools', 'دمج/تقسيم/ضغط PDF', 'دمج ملفات PDF أو تقسيمها أو ضغطها بحسب الحاجة.'],
  ['fillable-pdf', 'data', 'si-emerald', 'i-form-input', 'fillablePdf', 'نماذج PDF قابلة للتعبئة', 'إنشاء نماذج PDF قابلة للتعبئة بالحقول المطلوبة.'],
  ['excel-contacts', 'data', 'si-rose', 'i-contact', 'excelContacts', 'تحويل Excel إلى قائمة جهات اتصال للهاتف', 'تحويل بيانات Excel إلى قائمة جهات اتصال جاهزة للهاتف.'],
  ['wordpress-data', 'data', 'si-emerald', 'i-brand-wordpress', 'wordpressData', 'إدخال بيانات مواقع WordPress', 'إدخال وتحديث بيانات المنتجات والمحتوى في مواقع WordPress.'],
  ['word-writing', 'office', 'si-amber', 'i-pen-tool', 'wordWriting', 'كتابة مستندات Word', 'كتابة وتحرير مستندات Word واضحة ومنظمة حسب متطلبات المشروع.'],
  ['ai-image', 'design', 'si-violet', 'i-image-plus', 'aiImage', 'إنشاء وتوليد الصور بالذكاء الاصطناعي', 'إنشاء صور ومفاهيم بصرية مخصصة باستخدام أدوات الذكاء الاصطناعي.'],
  ['canva-micro', 'design', 'si-fuchsia', 'i-palette', 'canvaMicro', 'تصاميم Canva بسيطة', 'منشورات تواصل اجتماعي، دعوات، ومنشورات باستخدام Canva.'],
  ['ai-social', 'design', 'si-blue', 'i-sparkles', 'aiSocial', 'إعداد محتوى التواصل الاجتماعي بالذكاء الاصطناعي', 'إعداد مسودات محتوى للتواصل الاجتماعي بمساعدة الذكاء الاصطناعي.'],
  ['subtitles', 'audio', 'si-violet', 'i-captions', 'subtitles', 'إنشاء ترجمات SRT/VTT', 'إنشاء ملفات ترجمة SRT/VTT للفيديوهات.'],
];

function coreCard(s, i) {
  const [id, cat, color, icon, key, title, desc] = s;
  const idx = String(i + 1).padStart(2, '0');
  const titleHtml = id === 'audio-transcription'
    ? `<h4 class="service-title-bilingual"><span class="service-title-ar" lang="ar" dir="rtl">${title}</span><span class="service-title-en" lang="en">Audio Transcription</span></h4>`
    : `<h4 data-i18n="services.${key}.title">${title}</h4>`;
  return `        <article class="service-card core-service" data-service-card="${id}" data-service-category="${cat}">
          <div class="service-top">
            <span class="service-icon ${color}"><span class="icon" aria-hidden="true" data-icon="${icon}"></span></span>
            <span class="service-index" aria-hidden="true">${idx}</span>
          </div>
          ${titleHtml}
          <p class="service-desc" data-i18n="services.${key}.desc">${desc}</p>
          <div class="service-actions">
            <button class="btn btn-sm btn-primary" type="button" data-request-service="${id}"><span data-i18n="actions.requestService">اطلب الخدمة</span></button>
            <a class="icon-btn svc-wa" href="https://wa.me/963940630928" target="_blank" rel="noopener noreferrer" data-service-wa="${id}" aria-label="استفسار عبر واتساب" data-i18n-aria="actions.waInquiry"><span class="icon" aria-hidden="true" data-icon="i-brand-whatsapp"></span></a>
            <a class="icon-btn svc-tg" href="https://t.me/techhandservices1" target="_blank" rel="noopener noreferrer" data-service-tg="${id}" aria-label="استفسار عبر تيليجرام" data-i18n-aria="actions.tgInquiry"><span class="icon" aria-hidden="true" data-icon="i-brand-telegram"></span></a>
          </div>
        </article>`;
}

function microCard(s) {
  const [id, cat, color, icon, key, title, desc] = s;
  return `        <article class="micro-service" data-service-card="${id}" data-service-category="${cat}">
          <span class="micro-icon ${color}"><span class="icon" aria-hidden="true" data-icon="${icon}"></span></span>
          <div class="micro-body">
            <h4 data-i18n="services.${key}.title">${title}</h4>
            <p data-i18n="services.${key}.desc">${desc}</p>
          </div>
          <button class="micro-request" type="button" data-request-service="${id}">
            <span data-i18n="services.microRequest">اطلب</span>
            <span class="icon dir-icon" aria-hidden="true" data-icon="i-arrow-left"></span>
          </button>
        </article>`;
}

const coreHtml = core.map(coreCard).join('\n');
const microHtml = micro.map(microCard).join('\n');

// ---- Core grid ----
{
  const openTag = '<div class="services-grid">';
  const start = html.indexOf(openTag);
  const microSection = html.indexOf('<section class="service-group micro-group"');
  if (start === -1 || microSection === -1) throw new Error('core markers not found');
  const before = html.slice(0, start);
  const after = html.slice(microSection);
  html = before + openTag + '\n' + coreHtml + '\n          </div>\n        </section>\n\n        ' + after;
}

// ---- Micro grid ----
{
  const openTag = '<div class="micro-grid">';
  const start = html.indexOf(openTag);
  const note = html.indexOf('<p class="section-note"');
  if (start === -1 || note === -1) throw new Error('micro markers not found');
  const before = html.slice(0, start);
  const after = html.slice(note);
  html = before + openTag + '\n' + microHtml + '\n          </div>\n        </section>\n      </div>\n\n      ' + after;
}

// ---- Group counts ----
html = html.replace(
  '<span class="group-count" data-i18n="services.coreCount">11 خدمة</span>',
  '<span class="group-count" data-i18n="services.coreCount">12 خدمة</span>',
);
html = html.replace(
  '<span class="group-count" data-i18n="services.microCount">16 خدمة</span>',
  '<span class="group-count" data-i18n="services.microCount">15 خدمة</span>',
);

fs.writeFileSync(path, html, 'utf8');
console.log('services restructured. core:', core.length, 'micro:', micro.length);
