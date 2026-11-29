import type { GcmConfig, GcmConsentMap, GcmConsentType, ResolvedCategoryDefinition } from './types';

export const ALL_GCM_SIGNALS: readonly GcmConsentType[] = [
  'ad_storage',
  'ad_user_data',
  'ad_personalization',
  'analytics_storage',
  'functionality_storage',
  'personalization_storage',
  'security_storage',
];

export interface GtagWindow {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

export function buildGcmSignals(
  categoriesConfig: ResolvedCategoryDefinition[],
  categoryStates: Record<string, boolean>,
): GcmConsentMap {
  const map: GcmConsentMap = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'denied',
    personalization_storage: 'denied',
    security_storage: 'granted',
  };

  for (const category of categoriesConfig) {
    const enabled = category.required || Boolean(categoryStates[category.id]);
    if (!enabled) {
      continue;
    }
    for (const signal of category.gcm) {
      map[signal] = 'granted';
    }
  }

  return map;
}

export function ensureGtag(
  win: GtagWindow | undefined = typeof window !== 'undefined'
    ? (window as unknown as GtagWindow)
    : undefined,
): ((...args: unknown[]) => void) | null {
  if (!win) {
    return null;
  }
  if (!Array.isArray(win.dataLayer)) {
    win.dataLayer = [];
  }
  if (typeof win.gtag !== 'function') {
    const dataLayer = win.dataLayer;
    // Google Tag Manager requires the `arguments` object rather than an Array.
    win.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    };
  }
  return win.gtag;
}

export function pushGcmDefault(
  gcmConfig: GcmConfig,
  signals: GcmConsentMap,
  win?: GtagWindow,
): void {
  if (!gcmConfig.enabled) {
    return;
  }
  const gtag = ensureGtag(win);
  if (!gtag) {
    return;
  }

  const payload: Record<string, unknown> = {
    ...signals,
  };
  if (typeof gcmConfig.waitForUpdate === 'number') {
    payload['wait_for_update'] = gcmConfig.waitForUpdate;
  }
  if (gcmConfig.region && gcmConfig.region.length > 0) {
    payload['region'] = gcmConfig.region;
  }

  gtag('consent', 'default', payload);

  if (gcmConfig.adsDataRedaction) {
    const hasAdStorage = signals.ad_storage === 'granted';
    gtag('set', 'ads_data_redaction', !hasAdStorage);
  }
  if (gcmConfig.urlPassthrough) {
    gtag('set', 'url_passthrough', true);
  }
}

export function pushGcmUpdate(
  gcmConfig: GcmConfig,
  signals: GcmConsentMap,
  win?: GtagWindow,
): void {
  if (!gcmConfig.enabled) {
    return;
  }
  const gtag = ensureGtag(win);
  if (!gtag) {
    return;
  }

  gtag('consent', 'update', { ...signals });

  if (gcmConfig.adsDataRedaction) {
    const hasAdStorage = signals.ad_storage === 'granted';
    gtag('set', 'ads_data_redaction', !hasAdStorage);
  }
}
