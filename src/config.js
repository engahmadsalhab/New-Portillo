/**
 * Central website configuration.
 *
 * Everything an owner normally needs to change lives here. No credentials,
 * tokens or private API keys belong in this file: it ships to the browser.
 *
 * ShamCash is intentionally NOT configured with invented values. Fill in the
 * verified recipient details, set shamCashEnabled to true, and rebuild.
 * Payment actions stay disabled until every required field is present.
 */

import { SHAMCASH_QR } from './qr-code.js';

const BASE_CONFIG = Object.freeze({
  site: {
    url: 'https://ahmadsalhab.dev/',
    nameAr: 'أحمد سلهب',
    nameEn: 'Ahmad Salhab',
    initials: 'AS',
    titleAr: 'مطور ويب ومختص دعم تقني',
    titleEn: 'Web Developer & IT Support Specialist',
    email: 'a7mdsalhab9@gmail.com',
    phone: '+963940630928',
    phoneDisplay: '+963 940 630 928',
    locationAr: 'حمص، سوريا',
    locationEn: 'Homs, Syria',
    ogImage: '/assets/images/og-image.png',
    ogImageWidth: 1200,
    ogImageHeight: 630,
  },

  /** WhatsApp number in international format, digits only. */
  whatsappNumber: '963940630928',
  whatsappDisplay: '+963 940 630 928',

  /**
   * Telegram contact + channel. Both URLs come from the site owner.
   * Direct chat messages cannot be reliably prefilled for user accounts,
   * so the interface copies the message and lets the visitor paste it.
   */
  telegram: {
    username: 'techhandservices1',
    directUrl: 'https://t.me/techhandservices1',
    channelUsername: 'techhandservices',
    channelUrl: 'https://t.me/techhandservices',
  },

  social: {
    khamsat: 'https://khamsat.com/user/zakria_naser/services',
    mostaql: 'https://mostaql.com/u/Zakria_Naser',
    facebook: 'https://www.facebook.com/tech.hand.as',
  },

  payment: {
    /**
     * Set to true only after all required values below are verified.
     * While false (or while fields are empty) every payment action is
     * rendered in a clearly disabled state.
     */
    shamCashEnabled: true,
    shamCashAccountName: 'احمد سلهب',
    shamCashWalletId: '7a2bce13ab116c5ecd840879eb2b8ba5',
    shamCashQRCode: SHAMCASH_QR,
    supportedCurrencies: ['ليرة سورية (SYP)', 'دولار أمريكي (USD)'],
    officialPaymentUrl: '',
  },

  defaults: {
    language: 'ar',
    theme: 'system',
  },

  /** Animation switch; the motion engine further degrades on weak devices. */
  animations: {
    enabled: true,
  },
});

export function deepMerge(base, extra) {
  if (!extra || typeof extra !== 'object') return base;
  const output = Array.isArray(base) ? [...base] : { ...base };
  for (const [key, value] of Object.entries(extra)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (Array.isArray(value)) {
      output[key] = [...value];
    } else if (value && typeof value === 'object') {
      const current = output[key];
      output[key] = current && typeof current === 'object' ? deepMerge(current, value) : { ...value };
    } else {
      output[key] = value;
    }
  }
  return output;
}

/**
 * Optional runtime overrides, used by the automated test suite to exercise the
 * configured payment flow with clearly fake test values. Not used in the
 * shipped default build.
 */
const runtimeOverrides =
  typeof window !== 'undefined' && window.PORTFOLIO_CONFIG_OVERRIDES
    ? window.PORTFOLIO_CONFIG_OVERRIDES
    : null;

export const CONFIG = runtimeOverrides ? deepMerge(BASE_CONFIG, runtimeOverrides) : BASE_CONFIG;

const SAFE_IMAGE = /^(?:https:\/\/|\/|\.\/|assets\/|data:image\/)/i;
const SAFE_LINK = /^https:\/\//i;

export function isSafeImageSource(value) {
  return typeof value === 'string' && SAFE_IMAGE.test(value.trim());
}

export function isSafeExternalUrl(value) {
  return typeof value === 'string' && SAFE_LINK.test(value.trim());
}

/**
 * ShamCash readiness. A payment interface is only enabled when the owner has
 * supplied verified details; missing data never falls back to placeholders.
 */
export function getShamCashState(config = CONFIG) {
  const payment = config.payment || {};
  const currencies = Array.isArray(payment.supportedCurrencies)
    ? payment.supportedCurrencies.filter((currency) => typeof currency === 'string' && currency.trim())
    : [];

  const missing = [];
  if (!payment.shamCashAccountName || !String(payment.shamCashAccountName).trim()) {
    missing.push('shamCashAccountName');
  }
  if (!payment.shamCashWalletId || !String(payment.shamCashWalletId).trim()) {
    missing.push('shamCashWalletId');
  }
  if (!currencies.length) missing.push('supportedCurrencies');

  const enabled = payment.shamCashEnabled === true;
  const qrAvailable = enabled && isSafeImageSource(payment.shamCashQRCode);
  const officialUrlAvailable = enabled && isSafeExternalUrl(payment.officialPaymentUrl);

  return {
    enabled,
    ready: enabled && missing.length === 0,
    missing,
    currencies,
    qrAvailable,
    officialUrlAvailable,
    qrCode: qrAvailable ? payment.shamCashQRCode.trim() : '',
    officialPaymentUrl: officialUrlAvailable ? payment.officialPaymentUrl.trim() : '',
  };
}
