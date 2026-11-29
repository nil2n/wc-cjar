import { ALL_GCM_SIGNALS } from './gcm';
import type { CookiePattern, ConsentRecord, GcmConsentMap, ResolvedCjarConfig } from './types';

function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }
  const encodedPrefix = `${encodeURIComponent(name)}=`;
  const rawPrefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(encodedPrefix)) {
      return decodeURIComponent(trimmed.slice(encodedPrefix.length));
    }
    if (trimmed.startsWith(rawPrefix)) {
      return decodeURIComponent(trimmed.slice(rawPrefix.length));
    }
  }
  return null;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeCategoryMap(raw: Record<string, unknown>): Record<string, boolean> {
  const clean: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!FORBIDDEN_KEYS.has(key) && typeof value === 'boolean') {
      clean[key] = value;
    }
  }
  return clean;
}

function sanitizeGcmMap(raw: Record<string, unknown>): GcmConsentMap {
  const clean: GcmConsentMap = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'denied',
    personalization_storage: 'denied',
    security_storage: 'granted',
  };
  for (const signal of ALL_GCM_SIGNALS) {
    const value = raw[signal];
    if (value === 'granted' || value === 'denied') {
      clean[signal] = value;
    }
  }
  return clean;
}

function isValidConsentRecord(value: unknown): value is ConsentRecord {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate['version'] !== 'string' ||
    typeof candidate['updatedAt'] !== 'string' ||
    !candidate['categories'] ||
    typeof candidate['categories'] !== 'object' ||
    Array.isArray(candidate['categories']) ||
    !candidate['gcm'] ||
    typeof candidate['gcm'] !== 'object' ||
    Array.isArray(candidate['gcm'])
  ) {
    return false;
  }
  return true;
}

export function readConsent(config: ResolvedCjarConfig): ConsentRecord | null {
  let raw: string | null = null;
  if (config.storage === 'localStorage') {
    try {
      if (typeof localStorage !== 'undefined') {
        raw = localStorage.getItem(config.cookieName);
      }
    } catch {
      raw = null;
    }
  } else {
    raw = readCookieValue(config.cookieName);
  }

  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidConsentRecord(parsed)) {
      return null;
    }
    if (parsed.version !== config.policyVersion) {
      return null;
    }
    return {
      version: parsed.version,
      updatedAt: parsed.updatedAt,
      categories: sanitizeCategoryMap(parsed.categories as Record<string, unknown>),
      gcm: sanitizeGcmMap(parsed.gcm as Record<string, unknown>),
    };
  } catch {
    return null;
  }
}

export function writeConsent(config: ResolvedCjarConfig, record: ConsentRecord): void {
  const serialized = JSON.stringify(record);
  if (config.storage === 'localStorage') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(config.cookieName, serialized);
      }
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
    return;
  }

  if (typeof document === 'undefined') {
    return;
  }

  const isHostPrefixed = config.cookieName.startsWith('__Host-');
  const cookiePath = isHostPrefixed ? '/' : config.cookiePath;
  const maxAgeSeconds = Math.floor(config.cookieMaxAgeDays * 86400);
  const segments = [
    `${encodeURIComponent(config.cookieName)}=${encodeURIComponent(serialized)}`,
    `path=${cookiePath}`,
    `max-age=${maxAgeSeconds}`,
    `SameSite=${config.sameSite}`,
  ];
  if (!isHostPrefixed && config.cookieDomain) {
    segments.push(`domain=${config.cookieDomain}`);
  }
  const isSecure = typeof location !== 'undefined' && location.protocol === 'https:';
  if (isHostPrefixed || isSecure || config.sameSite === 'None') {
    segments.push('Secure');
  }
  document.cookie = segments.join('; ');
}

export function clearConsent(config: ResolvedCjarConfig): void {
  if (config.storage === 'localStorage') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(config.cookieName);
      }
    } catch {
      // Ignore storage access errors.
    }
    return;
  }

  if (typeof document === 'undefined') {
    return;
  }

  const isHostPrefixed = config.cookieName.startsWith('__Host-');
  const cookiePath = isHostPrefixed ? '/' : config.cookiePath;
  const segments = [
    `${encodeURIComponent(config.cookieName)}=`,
    `path=${cookiePath}`,
    'max-age=0',
    'expires=Thu, 01 Jan 1970 00:00:00 GMT',
    `SameSite=${config.sameSite}`,
  ];
  if (!isHostPrefixed && config.cookieDomain) {
    segments.push(`domain=${config.cookieDomain}`);
  }
  const isSecure = typeof location !== 'undefined' && location.protocol === 'https:';
  if (isHostPrefixed || isSecure || config.sameSite === 'None') {
    segments.push('Secure');
  }
  document.cookie = segments.join('; ');
}

function getAllCookieNames(): string[] {
  if (typeof document === 'undefined' || !document.cookie) {
    return [];
  }
  const names: string[] = [];
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }
    const eqIndex = trimmed.indexOf('=');
    const rawName = eqIndex === -1 ? trimmed : trimmed.slice(0, eqIndex);
    try {
      names.push(decodeURIComponent(rawName));
    } catch {
      names.push(rawName);
    }
  }
  return names;
}

function matchesPattern(name: string, pattern: CookiePattern): boolean {
  if (pattern instanceof RegExp) {
    return pattern.test(name);
  }
  return name === pattern;
}

function getDomainCandidates(explicitDomain?: string): Array<string | undefined> {
  const candidates = new Set<string | undefined>([undefined]);
  if (explicitDomain) {
    candidates.add(explicitDomain);
  }
  if (typeof location !== 'undefined' && location.hostname) {
    const host = location.hostname;
    candidates.add(host);
    const segments = host.split('.');
    if (segments.length >= 2) {
      for (let i = 0; i <= segments.length - 2; i += 1) {
        candidates.add(`.${segments.slice(i).join('.')}`);
      }
    }
  }
  return Array.from(candidates);
}

function getPathCandidates(explicitPath?: string): string[] {
  const paths = new Set<string>(['/']);
  if (explicitPath) {
    paths.add(explicitPath);
  }
  if (typeof location !== 'undefined' && location.pathname) {
    paths.add(location.pathname);
  }
  return Array.from(paths);
}

export function deleteMatchingCookies(
  patterns: CookiePattern[],
  options: { domain?: string; path?: string } = {},
): string[] {
  if (typeof document === 'undefined' || patterns.length === 0) {
    return [];
  }
  const existingNames = getAllCookieNames();
  const matched = existingNames.filter((name) =>
    patterns.some((pattern) => matchesPattern(name, pattern)),
  );
  if (matched.length === 0) {
    return [];
  }

  const domains = getDomainCandidates(options.domain);
  const paths = getPathCandidates(options.path);
  const expired = 'max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';

  for (const name of matched) {
    const encoded = encodeURIComponent(name);
    for (const path of paths) {
      for (const domain of domains) {
        const domainSegment = domain ? `; domain=${domain}` : '';
        document.cookie = `${encoded}=; path=${path}; ${expired}${domainSegment}`;
      }
    }
  }

  return matched;
}
