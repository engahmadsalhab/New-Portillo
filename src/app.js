import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CONFIG, getShamCashState, isSafeExternalUrl, isSafeImageSource } from './config.js';
import { translate, isSupportedLanguage } from './translations.js';
import { PROJECTS, getProjectCategories } from './projects.js';
import {
  whatsappUrl,
  telegramUrl,
  buildInquiryMessage,
  buildServiceInquiry,
  buildPlatformInquiry,
  buildProjectInquiry,
  buildWidgetMessage,
  buildPaymentInquiry,
  buildPaymentGenericConfirmation,
  buildPaymentConfirmation,
  buildPaymentDetailsText,
  copyText,
  openExternal,
  copyAndOpenTelegram,
} from './messaging.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const isReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const storedLanguage = readPreference('salhab.lang');
const storedTheme = readPreference('salhab.theme');
const defaultLanguage = isSupportedLanguage(CONFIG.defaults?.language)
  ? CONFIG.defaults.language
  : 'ar';
const defaultTheme = ['light', 'dark', 'system'].includes(CONFIG.defaults?.theme)
  ? CONFIG.defaults.theme
  : 'system';

const state = {
  lang: isSupportedLanguage(storedLanguage)
    ? storedLanguage
    : defaultLanguage || (root.getAttribute('lang') === 'en' ? 'en' : 'ar'),
  theme: ['light', 'dark', 'system'].includes(storedTheme)
    ? storedTheme
    : defaultTheme,
  payment: getShamCashState(),
  currentPlatform: '',
  currentProject: '',
  projectFilter: 'all',
  serviceFilter: 'all',
  motion: 'full',
};

const STORAGE = { theme: 'salhab.theme', language: 'salhab.lang' };
const SYSTEM_THEME = window.matchMedia('(prefers-color-scheme: dark)');
const NAV_IDS = ['home', 'about', 'services', 'portfolio', 'skills', 'education', 'telegram', 'payments', 'contact'];

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
const on = (element, event, handler, options) => element?.addEventListener(event, handler, options);

function t(key, variables = null) {
  return translate(key, state.lang, variables);
}

function safeStore(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage may be unavailable; the current session still works. */
  }
}

function escapeForSelector(value) {
  return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value;
}

function setStatus(element, key, isError = false) {
  if (!element) return;
  element.textContent = t(key);
  element.dataset.statusKey = key;
  element.classList.toggle('is-error', isError);
}

function clearStatus(element) {
  if (!element) return;
  element.textContent = '';
  element.classList.remove('is-error');
  delete element.dataset.statusKey;
}

let toastTimer = 0;
function showToast(key, isError = false) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = t(key);
  toast.dataset.statusKey = key;
  toast.classList.toggle('is-error', isError);
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 4200);
}

/* ==========================================================================
   Theme management
   ========================================================================== */

function resolvedTheme(preference) {
  if (preference === 'dark' || preference === 'light') return preference;
  return SYSTEM_THEME.matches ? 'dark' : 'light';
}

function updateThemeControls() {
  $$('[data-set-theme]').forEach((button) => {
    const active = button.dataset.setTheme === state.theme;
    if (button.hasAttribute('aria-checked')) button.setAttribute('aria-checked', String(active));
    if (button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', String(active));
  });
}

function applyTheme(preference, { persist = true } = {}) {
  const next = ['light', 'dark', 'system'].includes(preference) ? preference : 'system';
  state.theme = next;
  const resolved = resolvedTheme(next);
  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-theme-pref', next);
  root.style.colorScheme = resolved;
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#020617' : '#f8fafc');
  if (persist) safeStore(STORAGE.theme, next);
  updateThemeControls();
}

function closeThemeMenu({ restoreFocus = false } = {}) {
  const menu = $('#theme-menu');
  const trigger = $('#theme-trigger');
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  trigger?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) trigger?.focus();
}

function initTheme() {
  applyTheme(state.theme, { persist: false });

  const trigger = $('#theme-trigger');
  const menu = $('#theme-menu');
  if (trigger && menu) {
    trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      trigger.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        hydrateIconsWithin(menu);
        const checked = menu.querySelector('[aria-checked="true"]') || menu.querySelector('button');
        checked?.focus();
      }
    });

    menu.addEventListener('keydown', (event) => {
      const items = $$('button', menu);
      const index = items.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        items[(index + delta + items.length) % items.length]?.focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeThemeMenu({ restoreFocus: true });
      } else if (event.key === 'Tab') {
        closeThemeMenu();
      }
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.theme-control')) closeThemeMenu();
    });
  }

  $$('[data-set-theme]').forEach((button) => {
    button.addEventListener('click', () => {
      applyTheme(button.dataset.setTheme);
      closeThemeMenu({ restoreFocus: Boolean(button.closest('#theme-menu')) });
    });
  });

  SYSTEM_THEME.addEventListener?.('change', () => {
    if (state.theme === 'system') applyTheme('system', { persist: false });
  });
}

/* ==========================================================================
   Language
   ========================================================================== */

function applyTranslations() {
  $$('[data-i18n]').forEach((element) => {
    const value = translate(element.dataset.i18n, state.lang);
    if (value) element.textContent = value;
  });

  $$('[data-i18n-aria]').forEach((element) => {
    const value = translate(element.dataset.i18nAria, state.lang);
    if (value) element.setAttribute('aria-label', value);
  });

  $$('[data-i18n-placeholder]').forEach((element) => {
    const value = translate(element.dataset.i18nPlaceholder, state.lang);
    if (value) element.setAttribute('placeholder', value);
  });

  $$('[data-i18n-title]').forEach((element) => {
    const value = translate(element.dataset.i18nTitle, state.lang);
    if (value) element.setAttribute('title', value);
  });

  $$('[data-i18n-label]').forEach((element) => {
    const value = translate(element.dataset.i18nLabel, state.lang);
    if (value) element.setAttribute('label', value);
  });

  $$('[data-i18n-content]').forEach((element) => {
    const value = translate(element.dataset.i18nContent, state.lang);
    if (value) element.setAttribute('content', value);
  });

  document.title = translate('meta.title', state.lang);

  $$('[data-lang-label]').forEach((element) => {
    element.textContent = state.lang === 'ar' ? 'EN' : 'ع';
  });

  const switchKey = state.lang === 'ar' ? 'lang.switchToEn' : 'lang.switchToAr';
  const desktopSwitch = $('#lang-toggle');
  if (desktopSwitch) {
    const visibleLabel = state.lang === 'ar' ? 'EN' : 'ع';
    desktopSwitch.setAttribute('aria-label', `${visibleLabel} — ${t(switchKey)}`);
  }

  const waFab = $('.fab-wa');
  const tgFab = $('.fab-tg');
  if (waFab) waFab.dataset.tooltip = t('actions.whatsapp');
  if (tgFab) tgFab.dataset.tooltip = t('actions.telegram');

  const locale = $('meta[property="og:locale"]');
  if (locale) locale.setAttribute('content', state.lang === 'ar' ? 'ar_SY' : 'en_US');
  const localeAlt = $('meta[property="og:locale:alternate"]');
  if (localeAlt) localeAlt.setAttribute('content', state.lang === 'ar' ? 'en_US' : 'ar_SY');

  $$('.field-error[data-error-key]').forEach((element) => {
    element.textContent = t(element.dataset.errorKey);
  });

  $$('[data-status-key]').forEach((element) => {
    element.textContent = t(element.dataset.statusKey);
  });

  updateWhatsAppLinks();
  updateWidgetWaLink();
  updateServiceLinks();
  renderPaymentState();
  renderProjects();
  if (state.currentPlatform) fillPlatformDialog(state.currentPlatform);
  if (state.currentProject) fillProjectDialog(state.currentProject);
  restartRotator();
  applyServiceFilter(state.serviceFilter, { announce: false });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

function setLanguage(language, { persist = true } = {}) {
  if (!isSupportedLanguage(language)) language = 'ar';
  state.lang = language;
  root.setAttribute('lang', language);
  root.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
  root.setAttribute('data-lang', language);
  if (persist) safeStore(STORAGE.language, language);
  closeThemeMenu();
  applyTranslations();
}

function initLanguageControls() {
  $('#lang-toggle')?.addEventListener('click', () => {
    setLanguage(state.lang === 'ar' ? 'en' : 'ar');
  });
  $('#lang-toggle-mobile')?.addEventListener('click', () => {
    setLanguage(state.lang === 'ar' ? 'en' : 'ar');
  });
}

/* ==========================================================================
   Header, progress and section highlighting
   ========================================================================== */

function updateScrollUi() {
  const bar = $('#scroll-progress-bar');
  const header = $('#site-header');
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
  if (bar) bar.style.transform = `scaleX(${progress})`;
  header?.classList.toggle('is-scrolled', window.scrollY > 12);
  const backToTop = $('#back-to-top');
  if (backToTop) backToTop.classList.toggle('is-visible', window.scrollY > 480);
  updateActiveFromScroll();

}

let activeSection = 'home';

function setActiveSection(id) {
  if (!id || id === activeSection) return;
  activeSection = id;
  $$('.nav-link').forEach((link) => {
    const isActive = link.dataset.nav === activeSection;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function updateActiveFromScroll() {
  if (window.scrollY < 4) {
    setActiveSection('home');
    return;
  }
  const probe = 130;
  let active = 'home';
  for (const id of NAV_IDS) {
    const section = document.getElementById(id);
    if (section && section.getBoundingClientRect().top <= probe) active = id;
  }
  setActiveSection(active);
}

function initHeader() {
  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updateScrollUi();
    });
  };
  on(window, 'scroll', schedule, { passive: true });
  on(window, 'resize', schedule, { passive: true });
  $('#site-header')?.classList.remove('is-scrolled');
  const hash = location.hash.slice(1);
  if (NAV_IDS.includes(hash)) setActiveSection(hash);
}

function initBackToTop() {
  const button = $('#back-to-top');
  if (!button) return;
  on(button, 'click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
}

/* ==========================================================================
   Service category filters
   ========================================================================== */

const SERVICE_FILTERS = ['all', 'data', 'office', 'it', 'design', 'audio'];

function serviceCountLabel(count) {
  if (state.lang === 'ar') {
    if (count === 0) return 'لا توجد خدمات';
    if (count === 1) return 'خدمة واحدة';
    if (count === 2) return 'خدمتان';
    if (count <= 10) return `${count} خدمات`;
    return `${count} خدمة`;
  }
  return count === 1 ? '1 service' : `${count} services`;
}

function applyServiceFilter(filter = 'all', { announce = true } = {}) {
  const root = $('#services');
  if (!root) return;
  const next = SERVICE_FILTERS.includes(filter) ? filter : 'all';
  state.serviceFilter = next;

  const cards = $$('[data-service-category]', root);
  const counts = { all: cards.length };
  cards.forEach((card) => {
    const category = card.dataset.serviceCategory;
    counts[category] = (counts[category] || 0) + 1;
    card.hidden = next !== 'all' && category !== next;
    card.style.removeProperty('opacity');
    card.style.removeProperty('visibility');
    card.style.removeProperty('transform');
  });

  $$('[data-filter-count]', root).forEach((element) => {
    element.textContent = String(counts[element.dataset.filterCount] || 0);
  });

  $$('.service-group', root).forEach((group) => {
    const visible = $$('[data-service-category]', group).filter((card) => !card.hidden).length;
    group.hidden = visible === 0;
    const count = group.querySelector('.group-count');
    if (count) count.textContent = serviceCountLabel(visible);
  });

  $$('[data-service-filter]', root).forEach((button) => {
    const active = button.dataset.serviceFilter === next;
    button.setAttribute('aria-pressed', String(active));
  });

  if (announce) {
    const status = $('#service-filter-status');
    if (status) status.textContent = t('services.filterUpdated');
  }

  if (state.motion === 'full') {
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  }
}

function initServiceFilters() {
  const root = $('#services');
  if (!root) return;
  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-service-filter]');
    if (!button || !root.contains(button)) return;
    applyServiceFilter(button.dataset.serviceFilter);
  });
  applyServiceFilter('all', { announce: false });
}

/* ==========================================================================
   Same-page anchors
   Content-visibility changes section heights as they render, so a native hash
   jump can land above/below the target. Re-align after layout settles.
   ========================================================================== */

function scrollToHash(hash, { smooth = true, focus = true } = {}) {
  if (!hash || hash === '#') return false;
  let target;
  try {
    target = document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return false;
  }
  if (!target) return false;

  const headerHeight = () => ($('#site-header')?.getBoundingClientRect().height || 76) + 10;
  const align = (behavior = 'auto') => {
    const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerHeight());
    window.scrollTo({ top, behavior });
  };

  align(smooth && !isReducedMotion() ? 'smooth' : 'auto');
  if (focus) {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    window.setTimeout(() => target.focus({ preventScroll: true }), smooth && !isReducedMotion() ? 420 : 30);
  }

  // Content-visibility can expand sections above the target after the jump.
  [160, 500, 950, 1500, 2200].forEach((delay) => {
    window.setTimeout(() => {
      if (!target.isConnected) return;
      const delta = target.getBoundingClientRect().top - headerHeight();
      if (Math.abs(delta) > 6) align('auto');
    }, delay);
  });
  return true;
}

function initAnchorScrolling() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.classList.contains('skip-link')) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    if (!scrollToHash(hash)) return;
    event.preventDefault();
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
    if ($('#mobile-drawer')?.open) $('#mobile-drawer').close();
  });

  window.addEventListener('load', () => {
    if (location.hash && location.hash !== '#') {
      window.setTimeout(() => scrollToHash(location.hash, { smooth: false, focus: false }), 120);
    }
  }, { once: true });
}

/* ==========================================================================
   Mobile drawer
   ========================================================================== */

function syncBodyLock() {
  // Locking <body> on a very long page forces a whole-document style/layout
  // recalculation. Only the full-height drawer needs that; modal dialogs use
  // the top layer and block pointer input through their backdrop.
  document.body.classList.toggle('modal-open', Boolean($('#mobile-drawer')?.open));
}

function openDrawer() {
  const drawer = $('#mobile-drawer');
  const toggle = $('#mobile-toggle');
  if (!drawer || typeof drawer.showModal !== 'function') return;
  closeThemeMenu();
  if (!drawer.open) drawer.showModal();
  toggle?.setAttribute('aria-expanded', 'true');
  syncBodyLock();
  hydrateIconsWithin(drawer);
}

function closeDrawer() {
  const drawer = $('#mobile-drawer');
  if (drawer?.open) drawer.close();
}

function initDrawer() {
  const drawer = $('#mobile-drawer');
  const toggle = $('#mobile-toggle');
  if (!drawer) return;

  toggle?.addEventListener('click', openDrawer);
  $$('[data-close-drawer]', drawer).forEach((element) => {
    element.addEventListener('click', () => closeDrawer());
  });

  drawer.addEventListener('click', (event) => {
    if (event.target === drawer) drawer.close();
  });

  drawer.addEventListener('close', () => {
    toggle?.setAttribute('aria-expanded', 'false');
    syncBodyLock();
  });

  drawer.addEventListener('cancel', () => {
    toggle?.setAttribute('aria-expanded', 'false');
  });

  drawer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawer.open) {
      event.preventDefault();
      drawer.close();
      toggle?.focus();
    }
  });
}

/* ==========================================================================
   Dialog helpers
   ========================================================================== */

function closeOtherDialogs(except) {
  $$('dialog[open]').forEach((dialog) => {
    if (dialog !== except) dialog.close();
  });
}

function openDialog(dialog, focusSelector = null) {
  if (!dialog || typeof dialog.showModal !== 'function') return;
  closeThemeMenu();
  const drawer = $('#mobile-drawer');
  if (drawer?.open && dialog !== drawer) drawer.close();
  if (!dialog.open) dialog.showModal();
  syncBodyLock();
  hydrateIconsWithin(dialog);
  if (focusSelector) {
    window.setTimeout(() => $(focusSelector, dialog)?.focus(), 80);
  }
}

function hasOpenModal() {
  return $$('dialog.modal[open], #payment-dialog[open], #qr-dialog[open]').length > 0;
}

function preventBackdropScroll() {
  document.addEventListener(
    'wheel',
    (event) => {
      if (!hasOpenModal()) return;
      const scroller = event.target.closest('.modal-card, .drawer-panel');
      if (scroller) {
        if (event.deltaY !== 0 && scroller.scrollHeight > scroller.clientHeight) {
          event.preventDefault();
          scroller.scrollTop += event.deltaY;
        }
        return;
      }
      event.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener(
    'touchmove',
    (event) => {
      if (!hasOpenModal()) return;
      if (event.target.closest('.modal-card, .drawer-panel')) return;
      event.preventDefault();
    },
    { passive: false },
  );
}

function initDialogs() {
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', syncBodyLock);
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close-dialog]');
    if (closer) {
      event.preventDefault();
      closer.closest('dialog')?.close();
    }
  });
}

/* ==========================================================================
   Rotating professional titles
   ========================================================================== */

const ROLE_INDEXES = [2, 3];
let roleTimer = 0;
let roleIndex = 0;
let roleSwapTimer = 0;

function showRole(index) {
  const element = $('[data-rotator]');
  if (!element) return;
  roleIndex = ((index % ROLE_INDEXES.length) + ROLE_INDEXES.length) % ROLE_INDEXES.length;
  element.textContent = t(`hero.role.${roleIndex}`);
}

function advanceRole() {
  const element = $('[data-rotator]');
  if (!element) return;
  if (isReducedMotion() || state.motion === 'off') {
    showRole(0);
    return;
  }
  element.classList.add('is-swapping');
  window.clearTimeout(roleSwapTimer);
  roleSwapTimer = window.setTimeout(() => {
    showRole(roleIndex + 1);
    element.classList.remove('is-swapping');
  }, 180);
}

function startRotator() {
  window.clearInterval(roleTimer);
  const element = $('[data-rotator]');
  if (!element) return;
  showRole(0);
  if (isReducedMotion() || state.motion === 'off' || document.hidden) return;
  roleTimer = window.setInterval(advanceRole, 3200);
}

function restartRotator() {
  roleIndex = 0;
  startRotator();
}

function initRotator() {
  startRotator();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.clearInterval(roleTimer);
    } else {
      startRotator();
    }
  });
}

/* ==========================================================================
   Contextual contact links
   ========================================================================== */

function serviceLabel(serviceId) {
  if (!serviceId) return t('form.serviceOther');
  const heading = $(`[data-service-card="${escapeForSelector(serviceId)}"] h3, [data-service-card="${escapeForSelector(serviceId)}"] h4`);
  return heading?.textContent.replace(/\s+/g, ' ').trim() || t('form.serviceOther');
}

function updateWhatsAppLinks() {
  const generic = buildWidgetMessage('', state.lang);
  $$('a[href^="https://wa.me/"]').forEach((anchor) => {
    if (anchor.dataset.serviceWa || anchor.id === 'wa-send') return;
    if (anchor.dataset.paymentWa === 'inquiry') {
      anchor.href = whatsappUrl(buildPaymentInquiry(state.lang));
      return;
    }
    if (anchor.dataset.platformWa !== undefined) return;
    anchor.href = whatsappUrl(generic);
  });
}

function updateServiceLinks() {
  $$('[data-service-wa]').forEach((anchor) => {
    anchor.href = whatsappUrl(buildServiceInquiry(serviceLabel(anchor.dataset.serviceWa), state.lang));
  });
  $$('[data-service-tg]').forEach((anchor) => {
    anchor.href = telegramUrl();
  });
  const paymentWa = $('[data-payment-wa="inquiry"]');
  if (paymentWa) paymentWa.href = whatsappUrl(buildPaymentInquiry(state.lang));
}

async function handleTelegramAction(event) {
  const serviceTrigger = event.target.closest('[data-service-tg]');
  if (serviceTrigger) {
    event.preventDefault();
    const message = buildServiceInquiry(serviceLabel(serviceTrigger.dataset.serviceTg), state.lang);
    const { copied } = await copyAndOpenTelegram(message);
    showToast(copied ? 'common.telegramOpened' : 'common.telegramOpenNoCopy', !copied);
    return;
  }

  const paymentTrigger = event.target.closest('[data-payment-tg]');
  if (paymentTrigger) {
    event.preventDefault();
    const mode = paymentTrigger.dataset.paymentTg;
    if (mode === 'confirm' && state.payment.ready) {
      openPaymentDialog();
      return;
    }
    const message =
      mode === 'confirm'
        ? buildPaymentGenericConfirmation(state.lang)
        : buildPaymentInquiry(state.lang);
    const { copied } = await copyAndOpenTelegram(message);
    const status = paymentTrigger
      .closest('.confirm-card, .payment-card')
      ?.querySelector('[data-payment-copy-live], [data-payment-live]');
    setStatus(status, copied ? 'common.telegramOpened' : 'common.telegramOpenNoCopy', !copied);
    showToast(copied ? 'common.telegramOpened' : 'common.telegramOpenNoCopy', !copied);
    return;
  }

  const projectTrigger = event.target.closest('[data-project-tg]');
  if (projectTrigger) {
    event.preventDefault();
    const project = PROJECTS.find((item) => item.id === state.currentProject);
    const message = buildProjectInquiry(
      project ? (state.lang === 'ar' ? project.nameAr : project.nameEn) : t('project.kicker'),
      state.lang,
    );
    const { copied } = await copyAndOpenTelegram(message);
    showToast(copied ? 'common.telegramOpened' : 'common.telegramOpenNoCopy', !copied);
  }
}

/* ==========================================================================
   Inquiry forms
   ========================================================================== */

function fieldByName(form, name) {
  return form.querySelector(`[name="${escapeForSelector(name)}"]`);
}

function clearFieldError(form, input) {
  if (!input) return;
  input.removeAttribute('aria-invalid');
  const error = form.querySelector(`[data-error-for="${escapeForSelector(input.name)}"]`);
  if (error) {
    error.hidden = true;
    error.textContent = '';
    delete error.dataset.errorKey;
  }
}

function clearErrors(form) {
  $$('[aria-invalid="true"]', form).forEach((input) => input.removeAttribute('aria-invalid'));
  $$('.field-error', form).forEach((error) => {
    error.hidden = true;
    error.textContent = '';
    delete error.dataset.errorKey;
  });
  $$('.form-status', form).forEach((status) => clearStatus(status));
}

function showFieldError(form, input, key) {
  if (!input) return;
  input.setAttribute('aria-invalid', 'true');
  const error = form.querySelector(`[data-error-for="${escapeForSelector(input.name)}"]`);
  if (error) {
    error.hidden = false;
    error.textContent = t(key);
    error.dataset.errorKey = key;
  }
}

function validateForm(form, { payment = false } = {}) {
  clearErrors(form);
  const invalid = [];
  const markInvalid = (name, key) => {
    const input = fieldByName(form, name);
    if (input) {
      showFieldError(form, input, key);
      invalid.push(input);
    }
  };

  const nameInput = fieldByName(form, 'name');
  const name = nameInput?.value.trim() || '';
  if (!name) markInvalid('name', 'error.nameRequired');
  else if (name.length < 2) markInvalid('name', 'error.nameShort');

  const serviceSelect = fieldByName(form, 'service');
  if (!serviceSelect?.value) markInvalid('service', 'error.serviceRequired');

  if (!payment) {
    const description = fieldByName(form, 'description')?.value.trim() || '';
    if (!description) markInvalid('description', 'error.descriptionRequired');
    else if (description.length < 10) markInvalid('description', 'error.descriptionShort');

    const channelSelect = fieldByName(form, 'channel');
    if (!channelSelect?.value) markInvalid('channel', 'error.channelRequired');
  }

  if (payment) {
    const amountInput = fieldByName(form, 'amount');
    const amount = Number.parseFloat((amountInput?.value || '').replace(',', '.'));
    if (!amountInput?.value.trim()) markInvalid('amount', 'error.amountRequired');
    else if (!Number.isFinite(amount) || amount <= 0) markInvalid('amount', 'error.amountInvalid');

    const currencySelect = fieldByName(form, 'currency');
    if (!currencySelect?.value) markInvalid('currency', 'error.currencyRequired');

    const referenceInput = fieldByName(form, 'reference');
    const reference = referenceInput?.value.trim() || '';
    if (!reference) markInvalid('reference', 'error.referenceRequired');
    else if (reference.length < 4) markInvalid('reference', 'error.referenceShort');
  }

  if (invalid.length) {
    const status = $('.form-status', form);
    setStatus(status, 'error.formInvalid', true);
    invalid[0].focus({ preventScroll: false });
    invalid[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    return { ok: false };
  }

  const serviceOption = serviceSelect?.selectedOptions?.[0];
  const channelSelect = fieldByName(form, 'channel');
  const channelOption = channelSelect?.selectedOptions?.[0];
  const paymentSelect = fieldByName(form, 'payment');
  const paymentOption = paymentSelect?.selectedOptions?.[0];

  const data = {
    name,
    serviceId: serviceSelect?.value || '',
    serviceLabel: serviceOption?.textContent.trim() || t('form.serviceOther'),
    description: fieldByName(form, 'description')?.value.trim() || '',
    budget: fieldByName(form, 'budget')?.value.trim() || '',
    deadline: fieldByName(form, 'deadline')?.value.trim() || '',
    channel: channelSelect?.value || '',
    channelLabel: channelOption?.textContent.trim() || '',
    payment: paymentSelect?.value || '',
    paymentLabel:
      paymentOption && paymentSelect?.value !== 'undecided'
        ? paymentOption.textContent.trim()
        : '',
    contactDetail: fieldByName(form, 'contactDetail')?.value.trim() || '',
  };

  if (payment) {
    data.amount = fieldByName(form, 'amount')?.value.trim() || '';
    data.currency = fieldByName(form, 'currency')?.value || '';
    data.reference = fieldByName(form, 'reference')?.value.trim() || '';
  }

  return { ok: true, data };
}

async function submitInquiry(form, channel) {
  const result = validateForm(form);
  if (!result.ok) return;
  const status = $('.form-status', form);
  const message = buildInquiryMessage(result.data, state.lang);

  if (channel === 'telegram') {
    const { copied } = await copyAndOpenTelegram(message);
    setStatus(status, copied ? 'common.telegramOpened' : 'common.telegramOpenNoCopy', !copied);
    return;
  }

  openExternal(whatsappUrl(message));
  setStatus(status, 'common.whatsappOpened');
}

function initInquiryForms() {
  ['#inquiry-form', '#contact-form'].forEach((selector) => {
    const form = $(selector);
    if (!form) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitInquiry(form, 'whatsapp');
    });

    form.querySelector('[data-send-telegram]')?.addEventListener('click', () => {
      submitInquiry(form, 'telegram');
    });

    form.addEventListener('input', (event) => {
      const input = event.target;
      if (input.matches('input, textarea, select')) clearFieldError(form, input);
    });
    form.addEventListener('change', (event) => {
      const input = event.target;
      if (input.matches('input, textarea, select')) clearFieldError(form, input);
    });
  });
}

/* ==========================================================================
   ShamCash
   ========================================================================== */

function renderPaymentState() {
  const payment = CONFIG.payment || {};
  const current = getShamCashState();
  state.payment = current;

  $$('[data-payment-account]').forEach((element) => {
    element.textContent = payment.shamCashAccountName?.trim() || t('payments.notConfigured');
  });
  $$('[data-payment-wallet]').forEach((element) => {
    element.textContent = payment.shamCashWalletId?.trim() || t('payments.notConfigured');
  });
  $$('[data-payment-currencies]').forEach((element) => {
    element.textContent = current.currencies.length
      ? current.currencies.join(' · ')
      : t('payments.notConfigured');
  });

  $$('[data-payment-status]').forEach((pill) => {
    pill.classList.toggle('status-ready', current.ready);
    pill.classList.toggle('status-pending', !current.ready);
  });
  $$('[data-payment-status-text]').forEach((element) => {
    element.textContent = current.ready ? t('payments.statusReady') : t('payments.statusPending');
  });

  $$('[data-payment-start]').forEach((button) => {
    button.disabled = !current.ready;
    button.title = current.ready ? '' : t('payments.disabledHint');
  });
  $$('[data-payment-copy], [data-payment-copy-details]').forEach((button) => {
    button.disabled = !current.ready;
    button.title = current.ready ? '' : t('payments.disabledHint');
  });
  $$('[data-payment-qr]').forEach((button) => {
    button.disabled = !current.qrAvailable;
    button.title = current.qrAvailable ? '' : t('payments.qrUnavailable');
  });
  $$('[data-payment-copy-message]').forEach((button) => {
    button.disabled = !current.ready;
    button.title = current.ready ? '' : t('payments.disabledHint');
  });

  const hint = $('[data-payment-hint]');
  if (hint) hint.textContent = current.ready ? t('payments.hintReady') : t('payments.hintPending');

  $$('[data-payment-config-notice]').forEach((notice) => {
    notice.hidden = current.ready;
  });

  const readyPanel = $('[data-payment-ready]');
  if (readyPanel) readyPanel.hidden = !current.ready;
  const unconfiguredPanel = $('[data-payment-modal-unconfigured]');
  if (unconfiguredPanel) unconfiguredPanel.hidden = current.ready;

  const currencySelect = $('#pay-currency');
  if (currencySelect) {
    currencySelect.replaceChildren();
    if (current.ready) {
      current.currencies.forEach((currency) => {
        const option = document.createElement('option');
        option.value = currency;
        option.textContent = currency;
        currencySelect.append(option);
      });
      currencySelect.disabled = false;
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = t('payments.notConfigured');
      currencySelect.append(option);
      currencySelect.disabled = true;
    }
  }

  $$('[data-payment-qr-img]').forEach((image) => {
    if (current.qrAvailable) {
      if (image.getAttribute('src') !== current.qrCode) image.setAttribute('src', current.qrCode);
      image.hidden = false;
    } else {
      image.removeAttribute('src');
      image.hidden = true;
    }
  });

  $$('[data-payment-qr-inline]').forEach((element) => {
    element.hidden = !current.qrAvailable;
  });

  const official = $('[data-payment-official]');
  if (official) {
    official.hidden = !current.officialUrlAvailable;
    if (current.officialUrlAvailable) official.href = current.officialPaymentUrl;
  }
}

function openPaymentDialog(options = {}) {
  const dialog = $('#payment-dialog');
  if (!dialog) return;
  renderPaymentState();
  closeOtherDialogs(dialog);
  openDialog(dialog);
  if (!state.payment.ready) return;
  window.setTimeout(() => {
    const target = options.reference ? $('#pay-reference') : $('#pay-name');
    target?.focus();
  }, 90);
}

function paymentFormData(form) {
  return {
    name: fieldByName(form, 'name')?.value.trim() || '',
    serviceLabel:
      fieldByName(form, 'service')?.selectedOptions?.[0]?.textContent.trim() ||
      t('common.notSpecified'),
    amount: fieldByName(form, 'amount')?.value.trim() || '',
    currency: fieldByName(form, 'currency')?.value || '',
    reference: fieldByName(form, 'reference')?.value.trim() || '',
  };
}

async function submitPayment(form, channel) {
  if (!state.payment.ready) {
    setStatus($('.form-status', form), 'payments.modalUnconfiguredTitle', true);
    return;
  }
  const result = validateForm(form, { payment: true });
  if (!result.ok) return;
  const status = $('.form-status', form);
  const message = buildPaymentConfirmation(paymentFormData(form), state.lang);

  if (channel === 'telegram') {
    const { copied } = await copyAndOpenTelegram(message);
    setStatus(status, copied ? 'common.telegramOpened' : 'common.telegramOpenNoCopy', !copied);
    return;
  }

  openExternal(whatsappUrl(message));
  setStatus(status, 'common.whatsappOpened');
}

function initPayment() {
  const form = $('#payment-form');
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitPayment(form, 'whatsapp');
    });
    form.querySelector('[data-send-telegram]')?.addEventListener('click', () => {
      submitPayment(form, 'telegram');
    });
    form.addEventListener('input', (event) => {
      if (event.target.matches('input, textarea, select')) clearFieldError(form, event.target);
    });
    form.addEventListener('change', (event) => {
      if (event.target.matches('input, textarea, select')) clearFieldError(form, event.target);
    });
  }

  $$('[data-payment-start]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!state.payment.ready) return;
      openPaymentDialog();
    });
  });

  $('[data-payment-info]')?.addEventListener('click', () => {
    openPaymentDialog({ info: true });
  });

  $$('[data-payment-copy], [data-payment-copy-details]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!state.payment.ready) return;
      const copied = await copyText(buildPaymentDetailsText(state.payment, state.lang, CONFIG.payment));
      const scope = button.closest('.payment-card, .payment-modal, #payment-dialog');
      const status =
        scope?.querySelector('[data-copy-details-status]') ||
        scope?.querySelector('[data-payment-live]');
      setStatus(status, copied ? 'payments.detailsCopied' : 'common.copyFailed', !copied);
      showToast(copied ? 'payments.detailsCopied' : 'common.copyFailed', !copied);
    });
  });

  $$('[data-payment-copy-message]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!state.payment.ready) return;
      const copied = await copyText(buildPaymentGenericConfirmation(state.lang));
      const status = $('[data-payment-copy-live]');
      setStatus(status, copied ? 'payments.confirmCopied' : 'common.copyFailed', !copied);
      showToast(copied ? 'payments.confirmCopied' : 'common.copyFailed', !copied);
    });
  });

  $$('[data-payment-qr]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!state.payment.qrAvailable) return;
      const dialog = $('#qr-dialog');
      if (!dialog) return;
      renderPaymentState();
      openDialog(dialog);
    });
  });

  $$('[data-payment-qr-img]').forEach((image) => {
    image.addEventListener('error', () => {
      if (!image.getAttribute('src')) return;
      image.hidden = true;
      const scope = image.closest('dialog, .payment-card');
      const status = scope?.querySelector('[data-payment-live]');
      setStatus(status, 'payments.qrLoadError', true);
    });
  });

  const waInquiry = $('[data-payment-wa="inquiry"]');
  if (waInquiry) waInquiry.href = whatsappUrl(buildPaymentInquiry(state.lang));

  renderPaymentState();
}

/* ==========================================================================
   Floating WhatsApp widget
   ========================================================================== */

const QUICK_MESSAGE_KEYS = {
  website: 'widget.quickWebsite',
  uxui: 'widget.quickUxui',
  app: 'widget.quickApp',
  support: 'widget.quickSupport',
  pricing: 'widget.quickPricing',
  payment: 'widget.quickPayment',
  direct: 'widget.quickDirect',
};

function updateWidgetWaLink() {
  const field = $('#wa-message');
  const send = $('#wa-send');
  if (!send) return;
  send.href = whatsappUrl(buildWidgetMessage(field?.value || '', state.lang));
}

function openWidget() {
  const panel = $('#wa-panel');
  const toggle = $('#wa-toggle');
  if (!panel || !toggle) return;
  panel.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  const field = $('#wa-message');
  if (field && !field.value.trim()) field.value = '';
  updateWidgetWaLink();
  hydrateIconsWithin(panel);
  window.setTimeout(() => field?.focus({ preventScroll: true }), 80);
}

function closeWidget({ restoreFocus = true } = {}) {
  const panel = $('#wa-panel');
  const toggle = $('#wa-toggle');
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) toggle?.focus({ preventScroll: true });
}

function initWidget() {
  const panel = $('#wa-panel');
  const toggle = $('#wa-toggle');
  const field = $('#wa-message');
  const sendTg = $('#wa-send-tg');
  const status = panel?.querySelector('.wa-status');
  if (!panel || !toggle) return;

  toggle.addEventListener('click', () => {
    if (panel.hidden) openWidget();
    else closeWidget();
  });

  $('[data-widget-close]')?.addEventListener('click', () => closeWidget());

  $$('.wa-quick button', panel).forEach((button) => {
    button.addEventListener('click', () => {
      const key = QUICK_MESSAGE_KEYS[button.dataset.quick];
      if (!key || !field) return;
      field.value = t(key);
      updateWidgetWaLink();
      clearStatus(status);
      field.focus();
    });
  });

  field?.addEventListener('input', () => {
    updateWidgetWaLink();
    clearStatus(status);
  });

  $('#wa-send')?.addEventListener('click', () => {
    updateWidgetWaLink();
    setStatus(status, 'common.whatsappOpened');
  });

  sendTg?.addEventListener('click', async () => {
    const message = buildWidgetMessage(field?.value || '', state.lang);
    const { copied } = await copyAndOpenTelegram(message);
    setStatus(status, copied ? 'widget.telegramCopied' : 'widget.copyFailed', !copied);
  });

  document.addEventListener('click', (event) => {
    if (panel.hidden) return;
    if (event.target.closest('.contact-fabs')) return;
    closeWidget({ restoreFocus: false });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      closeWidget();
    }
  });

  updateWidgetWaLink();
}

/* ==========================================================================
   Platform detail dialogs
   ========================================================================== */

const PLATFORMS = {
  khamsat: {
    title: 'Khamsat — خمسات',
    logoClass: 'logo-khamsat',
    logoText: 'خمسات',
    descKey: 'portfolio.khamsat.desc',
    factKeys: ['portfolio.khamsat.fact1', 'portfolio.khamsat.fact2', 'portfolio.khamsat.fact3'],
    tagKeys: ['portfolio.tagWeb', 'portfolio.tagUi'],
    url: CONFIG.social.khamsat,
  },
  mostaql: {
    title: 'Mostaql — مستقل',
    logoClass: 'logo-mostaql',
    logoText: 'مستقل',
    descKey: 'portfolio.mostaql.desc',
    factKeys: ['portfolio.mostaql.fact1', 'portfolio.mostaql.fact2', 'portfolio.mostaql.fact3'],
    tagKeys: ['portfolio.tagProjects', 'portfolio.tagSupport'],
    url: CONFIG.social.mostaql,
  },
  facebook: {
    title: 'Tech Hand Services',
    logoClass: 'logo-facebook',
    logoText: 'Facebook',
    descKey: 'portfolio.facebook.desc',
    factKeys: ['portfolio.facebook.fact1', 'portfolio.facebook.fact2', 'portfolio.facebook.fact3'],
    tagKeys: ['portfolio.tagDesign', 'portfolio.tagUpdates'],
    url: CONFIG.social.facebook,
  },
};

function fillPlatformDialog(key) {
  const platform = PLATFORMS[key];
  const dialog = $('#platform-dialog');
  if (!platform || !dialog) return;
  state.currentPlatform = key;

  const title = $('#platform-dialog-title');
  if (title) title.textContent = platform.title;

  const logo = $('[data-platform-logo]', dialog);
  if (logo) {
    logo.className = `platform-logo ${platform.logoClass}`;
    logo.textContent = platform.logoText;
  }

  const description = $('[data-platform-description]', dialog);
  if (description) description.textContent = t(platform.descKey);

  const facts = $('[data-platform-facts]', dialog);
  if (facts) {
    facts.replaceChildren(
      ...platform.factKeys.map((key) => {
        const item = document.createElement('li');
        item.textContent = t(key);
        return item;
      }),
    );
  }

  const tags = $('[data-platform-tags]', dialog);
  if (tags) {
    tags.replaceChildren(
      ...platform.tagKeys.map((key) => {
        const item = document.createElement('li');
        item.textContent = t(key);
        return item;
      }),
    );
  }

  const link = $('[data-platform-link]', dialog);
  if (link && isSafeExternalUrl(platform.url)) link.href = platform.url;

  const wa = $('[data-platform-wa]', dialog);
  if (wa) wa.href = whatsappUrl(buildPlatformInquiry(platform.title, state.lang));

  const tg = $('[data-platform-tg]', dialog);
  if (tg) tg.href = telegramUrl();
}

function initPlatforms() {
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-platform-details]');
    if (!trigger) return;
    const key = trigger.dataset.platformDetails;
    if (!PLATFORMS[key]) return;
    fillPlatformDialog(key);
    openDialog($('#platform-dialog'));
  });
}

/* ==========================================================================
   Projects
   ========================================================================== */

function projectName(project) {
  return (state.lang === 'ar' ? project.nameAr : project.nameEn) || project.nameAr || project.nameEn || '';
}

function projectCategory(project) {
  return (
    (state.lang === 'ar' ? project.categoryAr : project.categoryEn) ||
    project.categoryAr ||
    project.categoryEn ||
    t('project.categoryFallback')
  );
}

function projectDescription(project) {
  return (
    (state.lang === 'ar' ? project.descriptionAr : project.descriptionEn) ||
    project.descriptionAr ||
    project.descriptionEn ||
    ''
  );
}

function isDriveUrl(value) {
  if (!isSafeExternalUrl(value)) return false;
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === 'drive.google.com' || host === 'docs.google.com';
  } catch {
    return false;
  }
}

function isTelegramPostUrl(value) {
  if (!isSafeExternalUrl(value)) return false;
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === 't.me' || host === 'telegram.me';
  } catch {
    return false;
  }
}

function buildProjectCard(project) {
  const article = document.createElement('article');
  article.className = 'project-card';

  const shot = project.screenshots?.find((item) => isSafeImageSource(item?.src));
  if (shot) {
    const thumb = document.createElement('div');
    thumb.className = 'project-thumb';
    const image = document.createElement('img');
    image.src = shot.src;
    image.alt =
      (state.lang === 'ar' ? shot.altAr : shot.altEn) ||
      t('project.imageAlt', { project: projectName(project) });
    image.width = shot.width || 960;
    image.height = shot.height || 600;
    image.loading = 'lazy';
    image.decoding = 'async';
    thumb.append(image);
    article.append(thumb);
  }

  const body = document.createElement('div');
  body.className = 'project-body';

  const category = document.createElement('p');
  category.className = 'project-category';
  category.textContent = projectCategory(project);

  const heading = document.createElement('h4');
  heading.textContent = projectName(project);

  const description = document.createElement('p');
  description.textContent = projectDescription(project);

  const technologies = Array.isArray(project.technologies) ? project.technologies : [];
  if (technologies.length) {
    const tech = document.createElement('ul');
    tech.className = 'tag-row';
    technologies.forEach((technology) => {
      const item = document.createElement('li');
      item.textContent = technology;
      tech.append(item);
    });
    body.append(category, heading, description, tech);
  } else {
    body.append(category, heading, description);
  }

  const actions = document.createElement('div');
  actions.className = 'project-actions';

  const details = document.createElement('button');
  details.type = 'button';
  details.className = 'btn btn-sm btn-primary';
  details.dataset.projectOpen = project.id;
  details.textContent = t('project.viewDetails');
  actions.append(details);

  if (isDriveUrl(project.driveUrl)) {
    const drive = document.createElement('a');
    drive.className = 'btn btn-sm btn-ghost';
    drive.href = project.driveUrl;
    drive.target = '_blank';
    drive.rel = 'noopener noreferrer';
    drive.textContent = t('project.drive');
    actions.append(drive);
  }

  body.append(actions);
  article.append(body);
  return article;
}

function renderProjects() {
  const block = $('[data-projects-block]');
  const grid = $('#projects-grid');
  const filters = $('[data-project-filters]');
  if (!block || !grid) return;

  const projects = Array.isArray(PROJECTS) ? PROJECTS.filter((project) => project?.id) : [];
  block.hidden = projects.length === 0;
  if (!projects.length) {
    grid.replaceChildren();
    if (filters) filters.hidden = true;
    return;
  }

  const categories = getProjectCategories(projects);
  if (filters) {
    filters.hidden = categories.length < 2;
    filters.replaceChildren();
    if (categories.length > 1) {
      const all = document.createElement('button');
      all.type = 'button';
      all.dataset.projectFilter = 'all';
      all.textContent = t('portfolio.filterAll');
      all.setAttribute('aria-pressed', String(state.projectFilter === 'all'));
      filters.append(all);

      categories.forEach((category) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.projectFilter = category.key;
        button.textContent = state.lang === 'ar' ? category.ar : category.en;
        button.setAttribute('aria-pressed', String(state.projectFilter === category.key));
        filters.append(button);
      });
    }
  }

  const filtered =
    state.projectFilter === 'all'
      ? projects
      : projects.filter((project) => (project.categoryAr || project.categoryEn) === state.projectFilter);

  grid.replaceChildren(...filtered.map(buildProjectCard));

  filters?.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      state.projectFilter = button.dataset.projectFilter;
      renderProjects();
    });
  });
}

function fillProjectDialog(projectId) {
  const project = PROJECTS.find((item) => item.id === projectId);
  const dialog = $('#project-dialog');
  if (!project || !dialog) return;
  state.currentProject = project.id;

  const title = $('#project-dialog-title');
  if (title) title.textContent = projectName(project);

  const category = $('[data-project-category]', dialog);
  if (category) category.textContent = projectCategory(project);

  const description = $('[data-project-description]', dialog);
  if (description) description.textContent = projectDescription(project);

  const gallery = $('[data-project-gallery]', dialog);
  if (gallery) {
    const screenshots = (project.screenshots || []).filter((shot) => isSafeImageSource(shot?.src));
    gallery.replaceChildren();
    gallery.hidden = screenshots.length === 0;
    screenshots.forEach((shot, index) => {
      const figure = document.createElement('figure');
      const image = document.createElement('img');
      image.src = shot.src;
      image.alt =
        (state.lang === 'ar' ? shot.altAr : shot.altEn) ||
        t('project.imageAlt', { project: projectName(project) });
      image.width = shot.width || 960;
      image.height = shot.height || 600;
      image.loading = 'lazy';
      image.decoding = 'async';
      const caption = document.createElement('figcaption');
      caption.textContent = `${projectName(project)} — ${index + 1}`;
      figure.append(image, caption);
      gallery.append(figure);
    });
  }

  const tech = $('[data-project-tech]', dialog);
  if (tech) {
    tech.replaceChildren(
      ...(project.technologies || []).map((technology) => {
        const item = document.createElement('li');
        item.textContent = technology;
        return item;
      }),
    );
  }

  const live = $('[data-project-live]', dialog);
  if (live) {
    const available = isSafeExternalUrl(project.liveUrl);
    live.hidden = !available;
    if (available) live.href = project.liveUrl;
  }

  const drive = $('[data-project-drive]', dialog);
  if (drive) {
    const available = isDriveUrl(project.driveUrl);
    drive.hidden = !available;
    if (available) drive.href = project.driveUrl;
  }

  const post = $('[data-project-post]', dialog);
  if (post) {
    const available = isTelegramPostUrl(project.telegramPostUrl);
    post.hidden = !available;
    if (available) post.href = project.telegramPostUrl;
  }

  const request = $('[data-project-request]', dialog);
  if (request) request.dataset.requestService = project.service || 'other';
}

function initProjects() {
  renderProjects();

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-project-open]');
    if (!trigger) return;
    fillProjectDialog(trigger.dataset.projectOpen);
    openDialog($('#project-dialog'));
  });
}

/* ==========================================================================
   Inquiry dialog triggers
   ========================================================================== */

function openInquiryFor(serviceId = '') {
  const dialog = $('#inquiry-dialog');
  const form = $('#inquiry-form');
  if (!dialog || !form) return;

  const projectDialog = $('#project-dialog');
  const project = projectDialog?.open
    ? PROJECTS.find((item) => item.id === state.currentProject)
    : null;

  closeOtherDialogs(dialog);
  openDialog(dialog);

  const service = fieldByName(form, 'service');
  if (service && serviceId) {
    const exists = [...service.options].some((option) => option.value === serviceId);
    service.value = exists ? serviceId : 'other';
  }

  if (project) {
    const description = fieldByName(form, 'description');
    if (description) {
      description.value = t('project.requestPrefill', { project: projectName(project) });
    }
    if (service && project.service) service.value = project.service;
  }

  const firstEmpty = $$('input, textarea, select', form).find(
    (input) => input.required && !input.value,
  );
  window.setTimeout(() => (firstEmpty || fieldByName(form, 'name'))?.focus(), 90);
}

function initInquiryTriggers() {
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-inquiry], [data-request-service]');
    if (!trigger) return;
    event.preventDefault();
    openInquiryFor(trigger.dataset.requestService || '');
  });
}

/* ==========================================================================
   Icon hydration
   Most icons start as fixed-size placeholders, then are hydrated in small
   batches. Critical contact/theme icons stay inline so the site still works
   without JavaScript.
   ========================================================================== */

let spritePromise = null;
const iconQueue = [];
let iconFrame = 0;

function ensureIconSprite() {
  if (document.querySelector('.icon-sprite') || document.getElementById('icon-sprite-data')) {
    return Promise.resolve(true);
  }
  if (spritePromise) return spritePromise;
  spritePromise = fetch('/assets/icons/sprite.svg', { credentials: 'same-origin' })
    .then((response) => (response.ok ? response.text() : ''))
    .then((text) => {
      if (!text) return false;
      const parsed = new DOMParser().parseFromString(text, 'image/svg+xml');
      if (parsed.querySelector('parsererror')) return false;
      const sprite = document.importNode(parsed.documentElement, true);
      sprite.id = 'icon-sprite-data';
      sprite.classList.add('icon-sprite');
      sprite.setAttribute('aria-hidden', 'true');
      document.body.prepend(sprite);
      return true;
    })
    .catch(() => false);
  return spritePromise;
}

function hydrateIcon(placeholder) {
  if (!placeholder?.isConnected) return;
  const iconId = placeholder.dataset.icon;
  if (!iconId) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', placeholder.className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${iconId}`);
  svg.append(use);
  placeholder.replaceWith(svg);
}

function processIconQueue() {
  iconFrame = 0;
  const started = performance.now();
  while (iconQueue.length && performance.now() - started < 6) {
    hydrateIcon(iconQueue.shift());
  }
  if (iconQueue.length) iconFrame = requestAnimationFrame(processIconQueue);
}

function queueIcon(placeholder) {
  if (!placeholder?.isConnected || placeholder.tagName !== 'SPAN') return;
  if (iconQueue.includes(placeholder)) return;
  iconQueue.push(placeholder);
  if (!iconFrame) iconFrame = requestAnimationFrame(processIconQueue);
}

function hydrateIconsWithin(root) {
  ensureIconSprite().then((ready) => {
    if (!ready) return;
    $$('[data-icon]', root).forEach(queueIcon);
  });
}

function hydrateVisibleIcons() {
  ensureIconSprite().then((ready) => {
    if (!ready) return;
    $$('[data-icon]').forEach((placeholder) => {
      if (placeholder.getClientRects().length) queueIcon(placeholder);
    });
  });
}

function initIcons() {
  ensureIconSprite().then((ready) => {
    if (!ready) return;

    // Above-the-fold chrome and hero icons are few: render them immediately.
    const header = $('.site-header');
    const hero = $('.hero');
    if (header) $$('[data-icon]', header).forEach(queueIcon);
    if (hero) $$('[data-icon]', hero).forEach(queueIcon);

    // Everything else hydrates shortly before it can be seen, keeping the
    // first interaction free of a large background layout task.
    if (!('IntersectionObserver' in window)) {
      $$('[data-icon]').forEach(queueIcon);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          queueIcon(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '520px 0px' },
    );
    $$('[data-icon]').forEach((placeholder) => observer.observe(placeholder));

    // IntersectionObserver can miss placeholders inside sections that were
    // deferred by content-visibility. After a scroll settles, hydrate anything
    // that is actually visible without running this check on every frame.
    let settleTimer = 0;
    const hydrateSettled = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        const run = () => {
          $$('[data-icon]').forEach((placeholder) => {
            if (placeholder.getClientRects().length) queueIcon(placeholder);
          });
        };
        if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 500 });
        else run();
      }, 220);
    };
    if ('onscrollend' in window) window.addEventListener('scrollend', hydrateSettled, { passive: true });
    else window.addEventListener('scroll', hydrateSettled, { passive: true });
  });
}

/* ==========================================================================
   Motion engine
   ========================================================================== */

let motionContext = null;
let motionCleanups = [];

function detectMotionProfile() {
  if (CONFIG.animations?.enabled === false) return 'off';
  if (isReducedMotion()) return 'off';
  if (navigator.connection?.saveData) return 'off';
  const cores = Number(navigator.hardwareConcurrency) || 8;
  const memory = Number(navigator.deviceMemory) || 8;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (cores <= 2) return 'off';
  if (coarse || cores <= 4 || memory <= 2 || window.innerWidth < 760) return 'lite';
  return 'full';
}

function clearMotion() {
  motionCleanups.forEach((cleanup) => {
    try {
      cleanup();
    } catch {
      /* Ignore cleanup failures. */
    }
  });
  motionCleanups = [];
  if (motionContext) {
    motionContext.revert();
    motionContext = null;
  }
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  $$('[data-reveal], [data-hero-item], [data-hero-visual], .magnetic').forEach((element) => {
    element.style.removeProperty('opacity');
    element.style.removeProperty('visibility');
    element.style.removeProperty('transform');
  });
}

function initMotion() {
  clearMotion();
  state.motion = detectMotionProfile();
  root.dataset.motion = state.motion;

  if (state.motion === 'off') return;

  try {
    motionContext = gsap.context(() => {
      const reduce = state.motion === 'lite';
      const duration = reduce ? 0.5 : 0.85;

      gsap.from('[data-hero-item]', {
        y: reduce ? 10 : 20,
        duration,
        stagger: reduce ? 0.04 : 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.from('[data-hero-visual]', {
        scale: reduce ? 1 : 0.975,
        y: reduce ? 8 : 14,
        duration: reduce ? 0.5 : 0.9,
        delay: 0.12,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      const revealElements = reduce ? [] : $$('[data-reveal]');
      revealElements.forEach((element, index) => {
        if (element.getBoundingClientRect().bottom < 80) return;
        gsap.from(element, {
          y: reduce ? 12 : 28,
          opacity: 0,
          duration: reduce ? 0.45 : 0.75,
          delay: Math.min(index % 3, 2) * (reduce ? 0 : 0.05),
          ease: 'power3.out',
          scrollTrigger: {
            trigger: element,
            start: 'top 88%',
            once: true,
          },
          clearProps: 'transform,opacity,visibility',
        });
      });

      const revealFocused = (event) => {
        const card = event.target.closest?.('[data-reveal]');
        if (!card) return;
        gsap.to(card, { opacity: 1, y: 0, duration: 0.3, overwrite: 'auto' });
      };
      document.addEventListener('focusin', revealFocused);
      motionCleanups.push(() => document.removeEventListener('focusin', revealFocused));

      const meterObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-animated');
            meterObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.35 },
      );
      $$('.meter').forEach((meter) => meterObserver.observe(meter));
      motionCleanups.push(() => meterObserver.disconnect());

      if (!reduce) {
        gsap.to('.orb-blue', {
          yPercent: 9,
          xPercent: -4,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
        });
        gsap.to('.orb-violet', {
          yPercent: -8,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.8 },
        });

        const visual = $('.hero-visual');
        if (visual) {
          const tiltX = gsap.quickTo(visual, 'rotateY', { duration: 0.5, ease: 'power2.out' });
          const tiltY = gsap.quickTo(visual, 'rotateX', { duration: 0.5, ease: 'power2.out' });
          const handleMove = (event) => {
            const rect = visual.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            tiltX(x * 5);
            tiltY(y * -5);
          };
          const handleLeave = () => {
            tiltX(0);
            tiltY(0);
          };
          visual.addEventListener('pointermove', handleMove);
          visual.addEventListener('pointerleave', handleLeave);
          motionCleanups.push(() => {
            visual.removeEventListener('pointermove', handleMove);
            visual.removeEventListener('pointerleave', handleLeave);
          });
        }

        if (window.matchMedia('(pointer: fine)').matches) {
          $$('.magnetic').forEach((button) => {
            const move = (event) => {
              const rect = button.getBoundingClientRect();
              const x = (event.clientX - rect.left - rect.width / 2) * 0.09;
              const y = (event.clientY - rect.top - rect.height / 2) * 0.14;
              gsap.to(button, { x, y, duration: 0.35, ease: 'power2.out' });
            };
            const leave = () => gsap.to(button, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.5)' });
            button.addEventListener('pointermove', move);
            button.addEventListener('pointerleave', leave);
            motionCleanups.push(() => {
              button.removeEventListener('pointermove', move);
              button.removeEventListener('pointerleave', leave);
            });
          });
        }
      }
    });
  } catch {
    clearMotion();
    return;
  }

  if (state.motion === 'full') {
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    ScrollTrigger.refresh();
  }
}

function initMotionSystem() {
  initMotion();
  restartRotator();
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener?.('change', () => {
    initMotion();
    restartRotator();
  });

  document.addEventListener('visibilitychange', () => {
    const hidden = document.hidden;
    root.classList.toggle('is-paused', hidden);
    if (hidden) gsap.globalTimeline.pause();
    else gsap.globalTimeline.resume();
  });
}

/* ==========================================================================
   Miscellaneous
   ========================================================================== */

function initPrint() {
  $$('[data-print]').forEach((button) => {
    button.addEventListener('click', () => window.print());
  });
}

function initYear() {
  const year = String(new Date().getFullYear());
  $$('[data-year]').forEach((element) => {
    element.textContent = year;
  });
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (location.protocol !== 'https:' && !local) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {
      /* The core site works without a service worker (e.g. file://). */
    });
  });
}

function initGlobalActions() {
  document.addEventListener('click', handleTelegramAction);
}

function init() {
  initDialogs();
  preventBackdropScroll();
  initTheme();
  initLanguageControls();
  initDrawer();
  initHeader();
  initBackToTop();
  initAnchorScrolling();
  initRotator();
  initInquiryForms();
  initPayment();
  initPlatforms();
  initProjects();
  initWidget();
  initGlobalActions();
  initInquiryTriggers();
  initServiceFilters();
  initPrint();
  initYear();
  if (state.lang === 'en') {
    setLanguage('en', { persist: false });
  } else {
    // The HTML is authored in Arabic; avoid rewriting every text node on the
    // default path. Dynamic link labels still need their contextual messages.
    updateWhatsAppLinks();
    updateServiceLinks();
    updateWidgetWaLink();
    renderPaymentState();
    renderProjects();
    restartRotator();
  }
  initIcons();
  initMotionSystem();
  initServiceWorker();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
