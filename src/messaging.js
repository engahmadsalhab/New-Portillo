import { CONFIG, getShamCashState, isSafeExternalUrl } from './config.js';
import { translate } from './translations.js';

const digits = String(CONFIG.whatsappNumber).replace(/\D/g, '');

/** WhatsApp click-to-chat URL with a fully encoded message. */
export function whatsappUrl(message = '') {
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function telegramUrl() {
  return isSafeExternalUrl(CONFIG.telegram.directUrl)
    ? CONFIG.telegram.directUrl
    : 'https://t.me/';
}

/** Telegram direct-chat URL with a prefilled message (where the client supports it). */
export function telegramUrlWithText(message = '') {
  const base = telegramUrl();
  const value = typeof message === 'string' ? message.trim() : '';
  if (!value) return base;
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}text=${encodeURIComponent(value)}`;
}

export function telegramChannelUrl() {
  return isSafeExternalUrl(CONFIG.telegram.channelUrl)
    ? CONFIG.telegram.channelUrl
    : 'https://t.me/';
}

function list(label, value) {
  if (!value || !String(value).trim()) return null;
  return `${label} ${String(value).trim()}`;
}

export function buildInquiryMessage(data, lang) {
  const t = (key, vars) => translate(key, lang, vars);
  const lines = [
    t('msg.greeting'),
    '',
    t('msg.inquiryIntro'),
    '',
    list(t('msg.name'), data.name),
    list(t('msg.service'), data.serviceLabel),
    list(t('msg.details'), data.description),
    list(t('msg.budget'), data.budget),
    list(t('msg.deadline'), data.deadline),
    list(t('msg.channel'), data.channelLabel),
    data.paymentLabel ? list(t('msg.paymentMethod'), data.paymentLabel) : null,
    list(t('msg.contactDetail'), data.contactDetail),
    '',
    t('msg.fromSite'),
    t('msg.thanks'),
  ].filter((line) => line !== null);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildServiceInquiry(serviceLabel, lang) {
  return translate('msg.serviceInquiry', lang, { service: serviceLabel });
}

export function buildPlatformInquiry(platformLabel, lang) {
  return translate('msg.platformInquiry', lang, { platform: platformLabel });
}

export function buildProjectInquiry(projectName, lang) {
  return translate('msg.projectInquiry', lang, { project: projectName });
}

export function buildWidgetMessage(message, lang) {
  const value = typeof message === 'string' ? message.trim() : '';
  return value || translate('msg.widgetDefault', lang);
}

export function buildPaymentInquiry(lang, serviceLabel = '') {
  return serviceLabel
    ? translate('msg.paymentInquiryService', lang, { service: serviceLabel })
    : translate('msg.paymentInquiry', lang);
}

export function buildPaymentGenericConfirmation(lang) {
  return `${translate('msg.paymentGenericConfirm', lang)}\n\n${translate(
    'msg.paymentStatusNote',
    lang,
  )}`;
}

export function buildPaymentConfirmation(data, lang, { notice = false } = {}) {
  const template = translate(
    notice ? 'msg.paymentNotice' : 'msg.paymentConfirm',
    lang,
    {
      name: data.name || translate('common.notSpecified', lang),
      service: data.serviceLabel || translate('common.notSpecified', lang),
      amount: data.amount,
      currency: data.currency,
      reference: data.reference,
    },
  );
  return `${template}\n\n${translate('msg.paymentStatusNote', lang)}`;
}

export function buildPaymentDetailsText(state, lang, payment) {
  const t = (key) => translate(key, lang);
  const lines = [
    'ShamCash',
    `${t('payments.accountName')} ${payment.shamCashAccountName || t('payments.notConfigured')}`,
    `${t('payments.walletId')} ${payment.shamCashWalletId || t('payments.notConfigured')}`,
    `${t('payments.currencies')} ${
      state.currencies.length ? state.currencies.join(' · ') : t('payments.noCurrencies')
    }`,
  ];
  if (state.officialUrlAvailable) {
    lines.push(`${t('payments.officialLink')} ${state.officialPaymentUrl}`);
  }
  lines.push('', t('payments.securityDesc'));
  return lines.join('\n');
}

/**
 * Synchronous clipboard copy. Kept synchronous so Telegram can be opened in
 * the same user gesture after the message has been placed on the clipboard.
 */
export async function copyText(text) {
  const value = String(text ?? '');
  const previousFocus = document.activeElement;
  // A modal <dialog> makes the rest of the document inert. Mounting the helper
  // field inside the open dialog keeps selection + execCommand usable.
  const host = document.querySelector('dialog[open]') || document.body;
  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.tabIndex = -1;
  area.style.position = 'fixed';
  area.style.top = '-2000px';
  area.style.left = '-2000px';
  area.style.opacity = '0';
  host.appendChild(area);
  area.focus({ preventScroll: true });
  area.select();
  area.setSelectionRange(0, value.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  area.remove();
  if (previousFocus && typeof previousFocus.focus === 'function') {
    previousFocus.focus({ preventScroll: true });
  }
  if (copied) return true;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Opens a URL in a new tab. Uses an anchor so the action stays inside the
 * browser's trusted click path. Never reports that a message was delivered.
 */
export function openExternal(url) {
  if (!isSafeExternalUrl(url) && !url.startsWith('https://wa.me/')) return false;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  return true;
}

/** Opens Telegram with the message prefilled (when supported), copies it as a fallback. */
export async function copyAndOpenTelegram(message) {
  const opened = openExternal(telegramUrlWithText(message));
  const copied = await copyText(message);
  return { opened, copied };
}

export function isPaymentReady() {
  return getShamCashState().ready;
}
