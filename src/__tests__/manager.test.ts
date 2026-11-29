import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { resolveConfig } from '../defaults';
import { CjarManager } from '../manager';

describe('CjarManager', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0]?.trim();
      if (name) {
        document.cookie = `${name}=; path=/; max-age=0`;
      }
    }
    delete (window as unknown as Record<string, unknown>)['dataLayer'];
    delete (window as unknown as Record<string, unknown>)['gtag'];
  });

  it('manages full consent lifecycle, GCM v2 updates, and cookie cleanup on withdrawal', () => {
    const config = resolveConfig({
      lang: 'ja',
      storage: 'localStorage',
      gcm: true,
    });
    const manager = new CjarManager(config);
    const listener = vi.fn();
    manager.subscribe(listener);

    expect(config.observeMutations).toBe(false);
    expect(manager.initialize()).toBeNull();
    expect(manager.hasSavedConsent()).toBe(false);
    expect(manager.hasConsent('necessary')).toBe(true);
    expect(manager.hasConsent('analytics')).toBe(false);

    // Accept all
    const accepted = manager.acceptAll();
    expect(accepted.categories['analytics']).toBe(true);
    expect(accepted.gcm.analytics_storage).toBe('granted');
    expect(accepted.gcm.ad_storage).toBe('granted');
    expect(listener).toHaveBeenCalledTimes(1);

    // Simulate analytics cookie set after consent
    document.cookie = '_ga=GA1.1.999; path=/';

    // Withdraw analytics while keeping preferences
    const partial = manager.updateConsent({
      necessary: false, // required invariant must stay true
      preferences: true,
      analytics: false,
      marketing: false,
    });
    expect(partial.categories['necessary']).toBe(true);
    expect(partial.categories['preferences']).toBe(true);
    expect(partial.categories['analytics']).toBe(false);
    expect(partial.gcm.analytics_storage).toBe('denied');
    expect(document.cookie).not.toContain('_ga=');

    // Reset consent
    manager.resetConsent();
    expect(manager.hasSavedConsent()).toBe(false);
    expect(manager.getConsent()).toBeNull();
    manager.destroy();
  });
});
