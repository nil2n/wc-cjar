import {
  DEFAULT_CATEGORIES,
  DEFAULT_COPY,
  parseCookiePattern,
  resolveConfig,
  resolveLocale,
  sanitizePolicyUrl,
  sanitizeUrl,
} from './defaults';
import { CJAR_TAG_NAME, CjarElement, defineCjarElement } from './element';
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
  CJAR_EVENTS,
  CJAR_TAG_NAME,
  CjarElement,
  CjarManager,
  DEFAULT_CATEGORIES,
  DEFAULT_COPY,
  ScriptGateController,
  buildGcmSignals,
  clearConsent,
  defineCjarElement,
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

interface BootstrapState {
  config: CjarConfig;
  autoMount: boolean;
  gcmDefaultPushed: boolean;
}

function readScriptBootstrapConfig(script: HTMLScriptElement | null): BootstrapState {
  if (!script) {
    return { config: {}, autoMount: false, gcmDefaultPushed: false };
  }

  const dataset = script.dataset;
  const config: CjarConfig = {};

  if (dataset['lang']) {
    config.lang = dataset['lang'];
  }
  if (dataset['policyVersion']) {
    config.policyVersion = dataset['policyVersion'];
  }
  if (dataset['policyUrl']) {
    config.policyUrl = dataset['policyUrl'];
  }
  if (dataset['policyLabel']) {
    config.policyLabel = dataset['policyLabel'];
  }
  if (dataset['policyTarget'] === '_blank' || dataset['policyTarget'] === '_self') {
    config.policyTarget = dataset['policyTarget'];
  }
  if (dataset['storage'] === 'cookie' || dataset['storage'] === 'localStorage') {
    config.storage = dataset['storage'];
  }
  if (dataset['cookieName']) {
    config.cookieName = dataset['cookieName'];
  }
  if (dataset['cookieDomain']) {
    config.cookieDomain = dataset['cookieDomain'];
  }
  if (dataset['cookieDays']) {
    const days = Number.parseInt(dataset['cookieDays'], 10);
    if (Number.isFinite(days) && days > 0) {
      config.cookieMaxAgeDays = days;
    }
  }
  if (
    dataset['position'] === 'bottom' ||
    dataset['position'] === 'bottom-left' ||
    dataset['position'] === 'bottom-right'
  ) {
    config.position = dataset['position'];
  }
  if (dataset['theme']) {
    config.theme = dataset['theme'] as ThemeInput;
  }
  if (dataset['skin'] === 'minimal' || dataset['skin'] === 'soft' || dataset['skin'] === 'glass') {
    config.skin = dataset['skin'];
  }
  if (
    dataset['palette'] === 'navy' ||
    dataset['palette'] === 'green' ||
    dataset['palette'] === 'neutral'
  ) {
    config.palette = dataset['palette'];
  }
  if (dataset['hostPrefix'] !== undefined) {
    config.hostPrefix = dataset['hostPrefix'] !== 'false';
  }
  if (dataset['observeMutations'] !== undefined) {
    config.observeMutations = dataset['observeMutations'] !== 'false';
  }
  const mountTarget = dataset['mountTarget']?.trim();
  if (mountTarget) {
    config.mountTarget = mountTarget;
  }

  const gcmEnabled = dataset['gcm'] !== undefined && dataset['gcm'] !== 'false';
  const waitForUpdate = dataset['waitForUpdate']
    ? Number.parseInt(dataset['waitForUpdate'], 10)
    : undefined;
  const region = dataset['gcmRegion']
    ? dataset['gcmRegion']
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0)
    : undefined;
  const adsDataRedaction = dataset['adsDataRedaction'] === 'true';
  const urlPassthrough = dataset['urlPassthrough'] === 'true';

  if (gcmEnabled) {
    config.gcm = {
      enabled: true,
      waitForUpdate:
        waitForUpdate !== undefined && Number.isFinite(waitForUpdate) ? waitForUpdate : 500,
      region,
      adsDataRedaction,
      urlPassthrough,
    };
  }

  return {
    config,
    autoMount: dataset['autoMount'] !== undefined,
    gcmDefaultPushed: false,
  };
}

let bootstrapState: BootstrapState = {
  config: {},
  autoMount: false,
  gcmDefaultPushed: false,
};

function resolveMountTarget(target: string | Element | undefined): Element | null {
  if (target instanceof Element) {
    return target;
  }
  if (typeof target === 'string' && target.length > 0) {
    try {
      return document.querySelector(target);
    } catch {
      return null;
    }
  }
  return null;
}

function getOrMountElement(): CjarElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const existing = document.querySelector<CjarElement>(CJAR_TAG_NAME);
  if (existing) {
    return existing;
  }
  const created = document.createElement(CJAR_TAG_NAME) as CjarElement;
  created.configure(bootstrapState.config, {
    skipGcmDefault: bootstrapState.gcmDefaultPushed,
  });
  const customTarget = resolveMountTarget(bootstrapState.config.mountTarget);
  if (customTarget) {
    customTarget.append(created);
    return created;
  }
  const target = document.body ?? document.documentElement;
  if (target) {
    let lastSkipLink: Element | null = null;
    let cursor = target.firstElementChild;
    while (cursor instanceof HTMLAnchorElement && cursor.getAttribute('href')?.startsWith('#')) {
      lastSkipLink = cursor;
      cursor = cursor.nextElementSibling;
    }
    if (lastSkipLink) {
      lastSkipLink.after(created);
    } else {
      target.prepend(created);
    }
  }
  return created;
}

export function init(config: CjarConfig = {}): CjarElement | null {
  bootstrapState.config = { ...bootstrapState.config, ...config };
  if (typeof document === 'undefined') {
    return null;
  }
  const existing = document.querySelector<CjarElement>(CJAR_TAG_NAME);
  if (existing) {
    existing.configure(bootstrapState.config, {
      skipGcmDefault: bootstrapState.gcmDefaultPushed,
    });
    return existing;
  }
  return getOrMountElement();
}

export function getElement(): CjarElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  return document.querySelector<CjarElement>(CJAR_TAG_NAME);
}

export function openPreferences(): void {
  getOrMountElement()?.openPreferences();
}

export function closePreferences(): void {
  getElement()?.closePreferences();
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
  const resolvedBootstrap = resolveConfig(bootstrapState.config);
  if (resolvedBootstrap.gcm.enabled) {
    const saved = readConsent(resolvedBootstrap);
    const initialCategories: Record<string, boolean> = {};
    for (const category of resolvedBootstrap.categories) {
      initialCategories[category.id] = category.required
        ? true
        : saved
          ? Boolean(saved.categories[category.id])
          : category.defaultEnabled;
    }
    pushGcmDefault(
      resolvedBootstrap.gcm,
      buildGcmSignals(resolvedBootstrap.categories, initialCategories),
    );
    bootstrapState.gcmDefaultPushed = true;
  }

  defineCjarElement();

  if (bootstrapState.autoMount) {
    const mountIfMissing = () => {
      if (!document.querySelector(CJAR_TAG_NAME)) {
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
