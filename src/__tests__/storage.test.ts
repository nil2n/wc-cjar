import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { resolveConfig, sanitizeUrl } from '../defaults';
import { clearConsent, deleteMatchingCookies, readConsent, writeConsent } from '../storage';
import type { ConsentRecord } from '../types';

function makeRecord(version = '1.0'): ConsentRecord {
  return {
    version,
    updatedAt: '2026-11-28T00:00:00.000Z',
    categories: {
      necessary: true,
      preferences: false,
      analytics: true,
      marketing: false,
    },
    gcm: {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
      functionality_storage: 'granted',
      personalization_storage: 'denied',
      security_storage: 'granted',
    },
  };
}

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0]?.trim();
      if (name) {
        document.cookie = `${name}=; path=/; max-age=0`;
      }
    }
  });

  it('writes, reads, and clears consent in cookie storage', () => {
    const config = resolveConfig({ storage: 'cookie', policyVersion: '1.0' });
    const record = makeRecord('1.0');

    writeConsent(config, record);
    expect(readConsent(config)).toEqual(record);

    clearConsent(config);
    expect(readConsent(config)).toBeNull();
  });

  it('writes, reads, and clears consent in localStorage', () => {
    const config = resolveConfig({
      storage: 'localStorage',
      policyVersion: '2.0',
    });
    const record = makeRecord('2.0');

    writeConsent(config, record);
    expect(readConsent(config)).toEqual(record);

    clearConsent(config);
    expect(readConsent(config)).toBeNull();
  });

  it('invalidates stored consent when policyVersion mismatches', () => {
    const v1 = resolveConfig({ storage: 'localStorage', policyVersion: '1.0' });
    const v2 = resolveConfig({ storage: 'localStorage', policyVersion: '2.0' });

    writeConsent(v1, makeRecord('1.0'));
    expect(readConsent(v2)).toBeNull();
  });

  it('deletes matching cookies by exact name and RegExp', () => {
    document.cookie = '_ga=GA1.1.123; path=/';
    document.cookie = '_ga_ABC123=GS1.1.456; path=/';
    document.cookie = 'keep_me=ok; path=/';

    const deleted = deleteMatchingCookies(['_ga', /^_ga_/]);
    expect(deleted).toEqual(expect.arrayContaining(['_ga', '_ga_ABC123']));
    expect(document.cookie).toContain('keep_me=ok');
    expect(document.cookie).not.toContain('_ga=');
    expect(document.cookie).not.toContain('_ga_ABC123=');
  });

  it('enforces __Host- invariants and strips dangerous keys on deserialization', () => {
    const config = resolveConfig({
      storage: 'localStorage',
      cookieName: '__Host-cjar_consent',
      cookieDomain: 'example.com',
      cookiePath: '/sub',
      policyVersion: '1.0',
    });

    expect(config.hostPrefix).toBe(true);
    expect(config.cookieDomain).toBeUndefined();
    expect(config.cookiePath).toBe('/');

    const poisonedPayload =
      '{"version":"1.0","updatedAt":"2026-11-28T00:00:00.000Z","categories":{"__proto__":true,"analytics":true,"bad":"yes"},"gcm":{"ad_storage":"denied","ad_user_data":"denied","ad_personalization":"denied","analytics_storage":"granted","functionality_storage":"granted","personalization_storage":"denied","security_storage":"granted"}}';
    localStorage.setItem(config.cookieName, poisonedPayload);

    const parsed = readConsent(config);
    expect(parsed).not.toBeNull();
    expect(parsed?.categories).toEqual({ analytics: true });
    expect(Object.prototype.hasOwnProperty.call(parsed?.categories, '__proto__')).toBe(false);
  });

  it('sanitizes gcm signals, rejects unsafe cookie attributes, and blocks /\\\\ URLs', () => {
    expect(sanitizeUrl('/\\evil.com/script.js')).toBeUndefined();
    expect(sanitizeUrl('//evil.com/script.js')).toBeUndefined();
    expect(sanitizeUrl('/safe/path')).toBe('/safe/path');

    const unsafeCookieConfig = resolveConfig({
      storage: 'localStorage',
      cookieDomain: 'example.com; SameSite=None',
      cookiePath: '/app; Secure',
      policyVersion: '1.0',
    });
    expect(unsafeCookieConfig.cookieDomain).toBeUndefined();
    expect(unsafeCookieConfig.cookiePath).toBe('/');

    const poisonedGcm =
      '{"version":"1.0","updatedAt":"2026-11-28T00:00:00.000Z","categories":{"analytics":true},"gcm":{"__proto__":"granted","analytics_storage":"granted","ad_storage":"invalid","extra":"granted"}}';
    localStorage.setItem(unsafeCookieConfig.cookieName, poisonedGcm);

    const parsed = readConsent(unsafeCookieConfig);
    expect(parsed?.gcm).toEqual({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      security_storage: 'granted',
    });
    expect(Object.prototype.hasOwnProperty.call(parsed?.gcm, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(parsed?.gcm, 'extra')).toBe(false);
  });
});
