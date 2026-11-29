import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { resolveConfig } from '../defaults';
import {
  ALL_GCM_SIGNALS,
  buildGcmSignals,
  ensureGtag,
  pushGcmDefault,
  pushGcmUpdate,
  type GtagWindow,
} from '../gcm';

describe('gcm', () => {
  let mockWin: GtagWindow;

  beforeEach(() => {
    mockWin = {};
  });

  it('builds all 7 GCM v2 signals with security_storage granted and others denied by default', () => {
    const config = resolveConfig({ lang: 'en', gcm: true });
    const signals = buildGcmSignals(config.categories, {
      necessary: true,
      preferences: false,
      analytics: false,
      marketing: false,
    });

    for (const key of ALL_GCM_SIGNALS) {
      expect(signals[key]).toBeDefined();
    }
    expect(signals).toEqual({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'granted',
      personalization_storage: 'denied',
      security_storage: 'granted',
    });
  });

  it('pushes IArguments objects (not plain Arrays) into dataLayer', () => {
    const gtag = ensureGtag(mockWin);
    expect(gtag).not.toBeNull();
    gtag?.('consent', 'default', { ad_storage: 'denied' });

    expect(mockWin.dataLayer).toHaveLength(1);
    const entry = mockWin.dataLayer?.[0];
    expect(Array.isArray(entry)).toBe(false);
    expect(Object.prototype.toString.call(entry)).toBe('[object Arguments]');
  });

  it('pushes GCM v2 default with wait_for_update, region, ads_data_redaction, and url_passthrough', () => {
    const config = resolveConfig({
      gcm: {
        enabled: true,
        waitForUpdate: 750,
        region: ['JP', 'DE'],
        adsDataRedaction: true,
        urlPassthrough: true,
      },
    });
    const signals = buildGcmSignals(config.categories, { necessary: true });
    pushGcmDefault(config.gcm, signals, mockWin);

    expect(mockWin.dataLayer).toHaveLength(3);
    const firstCall = Array.from(mockWin.dataLayer?.[0] as ArrayLike<unknown>);
    expect(firstCall[0]).toBe('consent');
    expect(firstCall[1]).toBe('default');
    expect(firstCall[2]).toMatchObject({
      ad_storage: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 750,
      region: ['JP', 'DE'],
    });

    const secondCall = Array.from(mockWin.dataLayer?.[1] as ArrayLike<unknown>);
    expect(secondCall).toEqual(['set', 'ads_data_redaction', true]);

    const thirdCall = Array.from(mockWin.dataLayer?.[2] as ArrayLike<unknown>);
    expect(thirdCall).toEqual(['set', 'url_passthrough', true]);
  });

  it('pushes GCM v2 update and toggles ads_data_redaction when ad_storage is granted', () => {
    const config = resolveConfig({
      gcm: { enabled: true, adsDataRedaction: true },
    });
    const signals = buildGcmSignals(config.categories, {
      necessary: true,
      analytics: true,
      marketing: true,
    });
    pushGcmUpdate(config.gcm, signals, mockWin);

    expect(mockWin.dataLayer).toHaveLength(2);
    const updateCall = Array.from(mockWin.dataLayer?.[0] as ArrayLike<unknown>);
    expect(updateCall[0]).toBe('consent');
    expect(updateCall[1]).toBe('update');
    expect(updateCall[2]).toMatchObject({
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
    });

    const redactionCall = Array.from(mockWin.dataLayer?.[1] as ArrayLike<unknown>);
    expect(redactionCall).toEqual(['set', 'ads_data_redaction', false]);
  });
});
