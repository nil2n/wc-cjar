import { resolveConfig } from './defaults';
import { buildGcmSignals, pushGcmDefault } from './gcm';
import { readConsent } from './storage';
import type {
  BannerPosition,
  CjarConfig,
  PolicyTarget,
  SameSitePolicy,
  StorageMode,
  ThemeInput,
} from './types';

export interface BootstrapState {
  config: CjarConfig;
  autoMount: boolean;
  gcmDefaultPushed: boolean;
}

export const OBSERVED_ATTRIBUTES = [
  'lang',
  'policy-version',
  'policy-url',
  'policy-label',
  'policy-target',
  'banner-title',
  'banner-description',
  'accept-label',
  'reject-label',
  'storage',
  'cookie-name',
  'cookie-domain',
  'cookie-days',
  'host-prefix',
  'observe-mutations',
  'reserve-space',
  'gcm',
  'wait-for-update',
  'position',
  'theme',
  'skin',
  'palette',
] as const;

export function parsePositiveInt(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function parseNonNegativeInt(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function readInlineJsonConfig(el: Element): CjarConfig {
  const script = el.querySelector<HTMLScriptElement>('script[type="application/json"]');
  if (!script?.textContent) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(script.textContent);
    if (parsed && typeof parsed === 'object') {
      return parsed as CjarConfig;
    }
  } catch {
    return {};
  }
  return {};
}

export function readElementAttributeConfig(el: Element): CjarConfig {
  const config: CjarConfig = {};
  const lang = el.getAttribute('lang');
  if (lang) {
    config.lang = lang;
  }
  const policyVersion = el.getAttribute('policy-version');
  if (policyVersion) {
    config.policyVersion = policyVersion;
  }
  const policyUrl = el.getAttribute('policy-url');
  if (policyUrl) {
    config.policyUrl = policyUrl;
  }
  const policyLabel = el.getAttribute('policy-label');
  if (policyLabel) {
    config.policyLabel = policyLabel;
  }
  const bannerTitle = el.getAttribute('banner-title')?.trim();
  const bannerDescription = el.getAttribute('banner-description')?.trim();
  const acceptLabel = el.getAttribute('accept-label')?.trim();
  const rejectLabel = el.getAttribute('reject-label')?.trim();
  if (bannerTitle || bannerDescription || acceptLabel || rejectLabel) {
    config.messages = {
      ...(bannerTitle ? { bannerTitle } : {}),
      ...(bannerDescription ? { bannerDescription } : {}),
      ...(acceptLabel ? { acceptAll: acceptLabel } : {}),
      ...(rejectLabel ? { rejectAll: rejectLabel } : {}),
    };
  }
  const policyTarget = el.getAttribute('policy-target');
  if (policyTarget === '_blank' || policyTarget === '_self') {
    config.policyTarget = policyTarget as PolicyTarget;
  }
  const storage = el.getAttribute('storage');
  if (storage === 'cookie' || storage === 'localStorage') {
    config.storage = storage as StorageMode;
  }
  const cookieName = el.getAttribute('cookie-name');
  if (cookieName) {
    config.cookieName = cookieName;
  }
  const cookieDomain = el.getAttribute('cookie-domain');
  if (cookieDomain) {
    config.cookieDomain = cookieDomain;
  }
  const cookieDays = parsePositiveInt(el.getAttribute('cookie-days'));
  if (cookieDays !== undefined) {
    config.cookieMaxAgeDays = cookieDays;
  }
  const hostPrefixAttr = el.getAttribute('host-prefix');
  if (hostPrefixAttr !== null) {
    config.hostPrefix = hostPrefixAttr !== 'false';
  }
  const observeAttr = el.getAttribute('observe-mutations');
  if (observeAttr !== null) {
    config.observeMutations = observeAttr !== 'false';
  }
  const reserveAttr = el.getAttribute('reserve-space');
  if (reserveAttr !== null) {
    config.reserveSpace = reserveAttr !== 'false';
  }
  const sameSite = el.getAttribute('same-site');
  if (sameSite === 'Lax' || sameSite === 'Strict' || sameSite === 'None') {
    config.sameSite = sameSite as SameSitePolicy;
  }
  const position = el.getAttribute('position');
  if (position === 'bottom' || position === 'bottom-left' || position === 'bottom-right') {
    config.position = position as BannerPosition;
  }
  const theme = el.getAttribute('theme');
  if (theme) {
    config.theme = theme as ThemeInput;
  }
  const skin = el.getAttribute('skin');
  if (skin === 'minimal' || skin === 'soft' || skin === 'glass') {
    config.skin = skin;
  }
  const palette = el.getAttribute('palette');
  if (palette === 'navy' || palette === 'green' || palette === 'neutral') {
    config.palette = palette;
  }
  const gcmAttr = el.getAttribute('gcm');
  const waitForUpdate = parseNonNegativeInt(el.getAttribute('wait-for-update'));
  if (gcmAttr !== null) {
    const enabled = gcmAttr !== 'false';
    config.gcm = waitForUpdate !== undefined ? { enabled, waitForUpdate } : enabled;
  } else if (waitForUpdate !== undefined) {
    config.gcm = { enabled: true, waitForUpdate };
  }
  return config;
}

export function createExternalLinkIcon(): SVGSVGElement {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('width', '13');
  svg.setAttribute('height', '13');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const d of [
    'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
    'M15 3h6v6',
    'M10 14 21 3',
  ]) {
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }

  return svg;
}

export function readScriptBootstrapConfig(script: HTMLScriptElement | null): BootstrapState {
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
  const bannerTitle = dataset['bannerTitle']?.trim();
  const bannerDescription = dataset['bannerDescription']?.trim();
  const acceptLabel = dataset['acceptLabel']?.trim();
  const rejectLabel = dataset['rejectLabel']?.trim();
  if (bannerTitle || bannerDescription || acceptLabel || rejectLabel) {
    config.messages = {
      ...(bannerTitle ? { bannerTitle } : {}),
      ...(bannerDescription ? { bannerDescription } : {}),
      ...(acceptLabel ? { acceptAll: acceptLabel } : {}),
      ...(rejectLabel ? { rejectAll: rejectLabel } : {}),
    };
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
  if (dataset['reserveSpace'] !== undefined) {
    config.reserveSpace = dataset['reserveSpace'] !== 'false';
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

export function resolveMountTarget(target: string | Element | undefined): Element | null {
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

export function mountElementIntoDocument(element: Element, mountTarget?: string | Element): void {
  const customTarget = resolveMountTarget(mountTarget);
  if (customTarget) {
    customTarget.append(element);
    return;
  }
  const target = document.body ?? document.documentElement;
  if (!target) {
    return;
  }
  let lastSkipLink: Element | null = null;
  let cursor = target.firstElementChild;
  while (cursor instanceof HTMLAnchorElement && cursor.getAttribute('href')?.startsWith('#')) {
    lastSkipLink = cursor;
    cursor = cursor.nextElementSibling;
  }
  if (lastSkipLink) {
    lastSkipLink.after(element);
  } else {
    target.prepend(element);
  }
}

export function pushInitialGcmDefault(config: CjarConfig): boolean {
  const resolvedBootstrap = resolveConfig(config);
  if (!resolvedBootstrap.gcm.enabled) {
    return false;
  }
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
  return true;
}
