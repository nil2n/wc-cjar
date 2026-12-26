import { CJAR_BANNER_TAG_NAME, CjarBannerElement, defineCjarBannerElement } from './banner-element';
import {
  type BootstrapState,
  mountElementIntoDocument,
  pushInitialGcmDefault,
  readScriptBootstrapConfig,
} from './bootstrap';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_COPY,
  DEFAULT_MESSAGES,
  parseCookiePattern,
  resolveConfig,
  resolveLocale,
  sanitizePolicyUrl,
  sanitizeUrl,
} from './defaults';
import { ALL_GCM_SIGNALS, buildGcmSignals, ensureGtag, pushGcmDefault, pushGcmUpdate } from './gcm';
import { CjarManager } from './manager';
import { ScriptGateController } from './script-gate';
import { clearConsent, deleteMatchingCookies, readConsent, writeConsent } from './storage';
import {
  CJAR_EVENTS,
  type BannerPosition,
  type CategoryChangeListener,
  type CategoryDefinition,
  type ConsentCategoryId,
  type ConsentChangeDetail,
  type ConsentChangeListener,
  type ConsentChangeSource,
  type ConsentRecord,
  type CjarCloseDetail,
  type CjarCloseReason,
  type CjarConfig,
  type CjarLangChangeDetail,
  type CjarPaletteChangeDetail,
  type CjarPositionChangeDetail,
  type CjarReadyDetail,
  type CjarResetDetail,
  type CjarSkinChangeDetail,
  type CjarThemeChangeDetail,
  type CookiePattern,
  type GcmConfig,
  type GcmConsentMap,
  type GcmConsentState,
  type GcmConsentType,
  type LocaleCode,
  type LocaleCopy,
  type LocaleMessages,
  type PaletteMode,
  type PolicyTarget,
  type ResolvedCategoryDefinition,
  type ResolvedCjarConfig,
  type SameSitePolicy,
  type SkinMode,
  type StorageMode,
  type SubscribeOptions,
  type ThemeInput,
  type ThemeMode,
} from './types';

export {
  ALL_GCM_SIGNALS,
  CJAR_BANNER_TAG_NAME,
  CJAR_EVENTS,
  CjarBannerElement,
  CjarManager,
  DEFAULT_CATEGORIES,
  DEFAULT_COPY,
  DEFAULT_MESSAGES,
  ScriptGateController,
  buildGcmSignals,
  clearConsent,
  defineCjarBannerElement,
  deleteMatchingCookies,
  ensureGtag,
  parseCookiePattern,
  pushGcmDefault,
  pushGcmUpdate,
  readConsent,
  resolveConfig,
  resolveLocale,
  sanitizePolicyUrl,
  sanitizeUrl,
  writeConsent,
};

export type {
  BannerPosition,
  CategoryChangeListener,
  CategoryDefinition,
  ConsentCategoryId,
  ConsentChangeDetail,
  ConsentChangeListener,
  ConsentChangeSource,
  ConsentRecord,
  CjarCloseDetail,
  CjarCloseReason,
  CjarConfig,
  CjarLangChangeDetail,
  CjarPaletteChangeDetail,
  CjarPositionChangeDetail,
  CjarReadyDetail,
  CjarResetDetail,
  CjarSkinChangeDetail,
  CjarThemeChangeDetail,
  CookiePattern,
  GcmConfig,
  GcmConsentMap,
  GcmConsentState,
  GcmConsentType,
  LocaleCode,
  LocaleCopy,
  LocaleMessages,
  PaletteMode,
  PolicyTarget,
  ResolvedCategoryDefinition,
  ResolvedCjarConfig,
  SameSitePolicy,
  SkinMode,
  StorageMode,
  SubscribeOptions,
  ThemeInput,
  ThemeMode,
};

let bootstrapState: BootstrapState = {
  config: {},
  autoMount: false,
  gcmDefaultPushed: false,
};

function getOrMountElement(): CjarBannerElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const existing = document.querySelector<CjarBannerElement>(CJAR_BANNER_TAG_NAME);
  if (existing) {
    return existing;
  }
  const created = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
  created.configure(bootstrapState.config, {
    skipGcmDefault: bootstrapState.gcmDefaultPushed,
  });
  mountElementIntoDocument(created, bootstrapState.config.mountTarget);
  return created;
}

export function init(config: CjarConfig = {}): CjarBannerElement | null {
  bootstrapState.config = { ...bootstrapState.config, ...config };
  if (typeof document === 'undefined') {
    return null;
  }
  const existing = document.querySelector<CjarBannerElement>(CJAR_BANNER_TAG_NAME);
  if (existing) {
    existing.configure(bootstrapState.config, {
      skipGcmDefault: bootstrapState.gcmDefaultPushed,
    });
    return existing;
  }
  return getOrMountElement();
}

export function getElement(): CjarBannerElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  return document.querySelector<CjarBannerElement>(CJAR_BANNER_TAG_NAME);
}

export function openBanner(): void {
  getOrMountElement()?.openBanner();
}

export function closeBanner(): void {
  getElement()?.closeBanner();
}

export function openPreferences(): void {
  openBanner();
}

export function closePreferences(): void {
  closeBanner();
}

export function acceptAll(): ConsentRecord | null {
  return getOrMountElement()?.acceptAll() ?? null;
}

export function rejectAll(): ConsentRecord | null {
  return getOrMountElement()?.rejectAll() ?? null;
}

export function updateConsent(categories: Record<string, boolean>): ConsentRecord | null {
  return getOrMountElement()?.updateConsent(categories) ?? null;
}

export function resetConsent(): void {
  getElement()?.resetConsent();
}

export function getConsent(): ConsentRecord | null {
  return getElement()?.getConsent() ?? null;
}

export function hasConsent(categoryId: string): boolean {
  return getElement()?.hasConsent(categoryId) ?? false;
}

export function setTheme(theme: ThemeInput): void {
  getOrMountElement()?.setTheme(theme);
}

export function setSkin(skin: SkinMode): void {
  getOrMountElement()?.setSkin(skin);
}

export function setPalette(palette: PaletteMode): void {
  getOrMountElement()?.setPalette(palette);
}

export function setPosition(position: BannerPosition): void {
  getOrMountElement()?.setPosition(position);
}

export function setLang(lang: string): void {
  getOrMountElement()?.setLang(lang);
}

export function onChange(
  listener: ConsentChangeListener,
  options: SubscribeOptions = {},
): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  const handleChange = (event: Event) => {
    const customEvent = event as CustomEvent<ConsentChangeDetail>;
    if (customEvent.detail) {
      listener(customEvent.detail);
    }
  };
  document.addEventListener(CJAR_EVENTS.CHANGE, handleChange);

  let handleReady: ((event: Event) => void) | null = null;

  if (options.immediate) {
    const el = getElement();
    if (el) {
      listener({
        consent: el.getConsent(),
        previous: null,
        categories: el.getEffectiveCategories(),
        gcm: el.getGcmSignals(),
        changedCategories: [],
        source: 'init',
      });
    } else {
      handleReady = (event: Event) => {
        const readyEvent = event as CustomEvent<CjarReadyDetail>;
        if (readyEvent.detail) {
          listener({
            consent: readyEvent.detail.consent,
            previous: null,
            categories: readyEvent.detail.categories,
            gcm: readyEvent.detail.gcm,
            changedCategories: [],
            source: 'init',
          });
        }
      };
      document.addEventListener(CJAR_EVENTS.READY, handleReady, {
        once: true,
      });
    }
  }

  return () => {
    document.removeEventListener(CJAR_EVENTS.CHANGE, handleChange);
    if (handleReady) {
      document.removeEventListener(CJAR_EVENTS.READY, handleReady);
    }
  };
}

export function onCategory(
  categoryId: string,
  listener: CategoryChangeListener,
  options: SubscribeOptions = {},
): () => void {
  let lastValue: boolean | undefined;
  return onChange((detail) => {
    const nextValue = Boolean(detail.categories[categoryId]);
    if (lastValue === undefined || lastValue !== nextValue) {
      lastValue = nextValue;
      listener(nextValue, detail);
    }
  }, options);
}

export const Cjar = {
  EVENTS: CJAR_EVENTS,
  init,
  getElement,
  openBanner,
  closeBanner,
  openPreferences,
  closePreferences,
  acceptAll,
  rejectAll,
  updateConsent,
  resetConsent,
  getConsent,
  hasConsent,
  setTheme,
  setSkin,
  setPalette,
  setPosition,
  setLang,
  onChange,
  onCategory,
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  (window as unknown as { Cjar?: typeof Cjar }).Cjar = Cjar;
  const currentScript =
    document.currentScript instanceof HTMLScriptElement ? document.currentScript : null;
  bootstrapState = readScriptBootstrapConfig(currentScript);

  // Push GCM v2 default synchronously at script evaluation time before GTM/gtag loads.
  bootstrapState.gcmDefaultPushed = pushInitialGcmDefault(bootstrapState.config);

  defineCjarBannerElement();

  if (bootstrapState.autoMount) {
    const mountIfMissing = () => {
      if (!document.querySelector(CJAR_BANNER_TAG_NAME)) {
        getOrMountElement();
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountIfMissing, {
        once: true,
      });
    } else {
      mountIfMissing();
    }
  }
}
