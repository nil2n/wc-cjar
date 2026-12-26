import type {
  BannerPosition,
  CategoryDefinition,
  CjarConfig,
  CookiePattern,
  GcmConfig,
  LocaleMessages,
  PaletteMode,
  PolicyTarget,
  ResolvedCategoryDefinition,
  ResolvedCjarConfig,
  SameSitePolicy,
  SkinMode,
  StorageMode,
  ThemeMode,
} from './types';

export const DEFAULT_MESSAGES: Record<'ja' | 'en', LocaleMessages> = {
  ja: {
    bannerTitle: 'Cookie の利用について',
    bannerDescription:
      '当サイトでは、基本機能の提供や利用状況の分析、広告の最適化のために Cookie 等を使用します。設定はいつでも変更できます。',
    policyLinkLabel: 'プライバシーポリシー',
    policyNewTabNotice: '（新しいタブで開きます）',
    acceptAll: 'すべて同意',
    rejectAll: 'すべて拒否',
    customize: '設定',
    modalTitle: 'Cookie の設定',
    modalDescription:
      'カテゴリごとに Cookie と外部スクリプトの利用許可を設定できます。必須 Cookie はサイトの基本動作に必要なため無効化できません。',
    savePreferences: '選択を保存',
    close: '閉じる',
    alwaysActive: '常に有効',
    categoryToggleLabel: '{title} を有効にする',
  },
  en: {
    bannerTitle: 'Cookie preferences',
    bannerDescription:
      'We use cookies and similar technologies to run essential site features, measure analytics, and personalize advertising. You can update your choices at any time.',
    policyLinkLabel: 'Privacy policy',
    policyNewTabNotice: ' (opens in a new tab)',
    acceptAll: 'Accept all',
    rejectAll: 'Reject all',
    customize: 'Preferences',
    modalTitle: 'Manage cookie preferences',
    modalDescription:
      'Choose which categories of cookies and third-party scripts you allow. Strictly necessary cookies are always active because they are required for core functionality.',
    savePreferences: 'Save preferences',
    close: 'Close',
    alwaysActive: 'Always active',
    categoryToggleLabel: 'Enable {title}',
  },
};

export const DEFAULT_COPY = DEFAULT_MESSAGES;

export const DEFAULT_CATEGORIES: Record<'ja' | 'en', CategoryDefinition[]> = {
  ja: [
    {
      id: 'necessary',
      required: true,
      defaultEnabled: true,
      gcm: ['security_storage', 'functionality_storage'],
      title: '必須 Cookie',
      description:
        'サイトの基本動作やセキュリティ維持、同意状態の保存に不可欠なため無効化できません。',
    },
    {
      id: 'preferences',
      required: false,
      defaultEnabled: false,
      gcm: ['personalization_storage'],
      title: '機能・設定 Cookie',
      description:
        '言語や表示テーマなどの設定を記憶し、サイトを快適にご利用いただくために使用します。',
    },
    {
      id: 'analytics',
      required: false,
      defaultEnabled: false,
      gcm: ['analytics_storage'],
      cookies: ['_ga', '/^_ga_/', '_gid', '_gat'],
      title: '分析 Cookie',
      description:
        'アクセス数や利用状況を個人を特定しない形で計測し、サイト改善のために使用します。',
    },
    {
      id: 'marketing',
      required: false,
      defaultEnabled: false,
      gcm: ['ad_storage', 'ad_user_data', 'ad_personalization'],
      cookies: ['_fbp', '_gcl_au'],
      title: 'マーケティング Cookie',
      description: '広告の効果測定や、お客様の関心に合わせた広告を表示するために使用します。',
    },
  ],
  en: [
    {
      id: 'necessary',
      required: true,
      defaultEnabled: true,
      gcm: ['security_storage', 'functionality_storage'],
      title: 'Strictly necessary',
      description: 'Essential for security, consent state persistence, and core site navigation.',
    },
    {
      id: 'preferences',
      required: false,
      defaultEnabled: false,
      gcm: ['personalization_storage'],
      title: 'Preferences',
      description: 'Remembers user interface choices such as language or regional preferences.',
    },
    {
      id: 'analytics',
      required: false,
      defaultEnabled: false,
      gcm: ['analytics_storage'],
      cookies: ['_ga', '/^_ga_/', '_gid', '_gat'],
      title: 'Analytics',
      description: 'Measures traffic and usage patterns in aggregate to help us improve the site.',
    },
    {
      id: 'marketing',
      required: false,
      defaultEnabled: false,
      gcm: ['ad_storage', 'ad_user_data', 'ad_personalization'],
      cookies: ['_fbp', '_gcl_au'],
      title: 'Marketing',
      description: 'Used for ad measurement, attribution, and personalized advertising.',
    },
  ],
};

export function resolveLocale(lang?: string): 'ja' | 'en' {
  const candidate =
    lang ?? (typeof document !== 'undefined' ? document.documentElement.lang : '') ?? '';
  const normalized = candidate.trim().toLowerCase();
  if (normalized.startsWith('ja')) {
    return 'ja';
  }
  return 'en';
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
// eslint-disable-next-line no-control-regex
const COOKIE_ATTR_UNSAFE_RE = /[;\s\u0000-\u001f\u007f]/;
const MAX_COOKIE_REGEX_LENGTH = 128;

function sanitizeCookieAttribute(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed || COOKIE_ATTR_UNSAFE_RE.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function sanitizeUrl(
  url?: string,
  options: { allowHash?: boolean } = {},
): string | undefined {
  if (!url) {
    return undefined;
  }
  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) {
    return undefined;
  }
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return undefined;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('./')) {
    return trimmed;
  }
  if (options.allowHash && trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function sanitizePolicyUrl(url?: string): string | undefined {
  return sanitizeUrl(url, { allowHash: true });
}

export function parseCookiePattern(pattern: CookiePattern): CookiePattern {
  if (pattern instanceof RegExp) {
    return pattern;
  }
  if (pattern.length >= 2 && pattern.startsWith('/') && pattern.endsWith('/')) {
    const body = pattern.slice(1, -1);
    if (body.length > 0 && body.length <= MAX_COOKIE_REGEX_LENGTH) {
      try {
        return new RegExp(body);
      } catch {
        return pattern;
      }
    }
  }
  return pattern;
}

function resolveGcmConfig(gcm?: boolean | Partial<GcmConfig>): GcmConfig {
  if (typeof gcm === 'boolean') {
    return {
      enabled: gcm,
      waitForUpdate: 500,
      adsDataRedaction: false,
      urlPassthrough: false,
    };
  }
  if (!gcm) {
    return {
      enabled: false,
      waitForUpdate: 500,
      adsDataRedaction: false,
      urlPassthrough: false,
    };
  }
  return {
    enabled: gcm.enabled ?? true,
    waitForUpdate:
      typeof gcm.waitForUpdate === 'number' && gcm.waitForUpdate >= 0 ? gcm.waitForUpdate : 500,
    region: Array.isArray(gcm.region) ? gcm.region : undefined,
    adsDataRedaction: Boolean(gcm.adsDataRedaction),
    urlPassthrough: Boolean(gcm.urlPassthrough),
  };
}

function resolveCategories(
  categories: CategoryDefinition[] | undefined,
  lang: 'ja' | 'en',
): ResolvedCategoryDefinition[] {
  const source = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES[lang];
  return source.map((category) => {
    const required = Boolean(category.required);
    return {
      id: category.id,
      required,
      defaultEnabled: required ? true : Boolean(category.defaultEnabled),
      gcm: Array.isArray(category.gcm) ? [...category.gcm] : [],
      cookies: Array.isArray(category.cookies) ? category.cookies.map(parseCookiePattern) : [],
      title: category.title,
      description: category.description,
    };
  });
}

function normalizeStorage(storage?: StorageMode): StorageMode {
  return storage === 'localStorage' ? 'localStorage' : 'cookie';
}

function normalizePolicyTarget(target?: string): PolicyTarget {
  return target?.trim().toLowerCase() === '_self' ? '_self' : '_blank';
}

function normalizeSameSite(sameSite?: SameSitePolicy): SameSitePolicy {
  if (sameSite === 'Strict' || sameSite === 'None') {
    return sameSite;
  }
  return 'Lax';
}

function normalizePosition(position?: BannerPosition): BannerPosition {
  if (position === 'bottom-left' || position === 'bottom-right') {
    return position;
  }
  return 'bottom';
}

function normalizeTheme(theme?: string): ThemeMode {
  const normalized = theme?.trim().toLowerCase();
  if (normalized === 'light' || normalized === 'light-only' || normalized === 'only light') {
    return 'light';
  }
  if (normalized === 'dark' || normalized === 'dark-only' || normalized === 'only dark') {
    return 'dark';
  }
  return 'auto';
}

function normalizeSkin(skin?: string): SkinMode {
  const normalized = skin?.trim().toLowerCase();
  if (normalized === 'soft' || normalized === 'glass') {
    return normalized;
  }
  return 'minimal';
}

function normalizePalette(palette?: string): PaletteMode {
  const normalized = palette?.trim().toLowerCase();
  if (normalized === 'green') {
    return 'green';
  }
  if (normalized === 'neutral') {
    return 'neutral';
  }
  return 'navy';
}

export function resolveConfig(input?: CjarConfig): ResolvedCjarConfig {
  const lang = resolveLocale(input?.lang);
  const messageDefaults = DEFAULT_MESSAGES[lang];
  const policyVersion =
    input?.policyVersion && input.policyVersion.trim().length > 0
      ? input.policyVersion.trim()
      : '1.0';
  const rawCookieName =
    input?.cookieName && input.cookieName.trim().length > 0
      ? input.cookieName.trim()
      : 'cjar_consent';
  const rawCookieDomain = sanitizeCookieAttribute(input?.cookieDomain);
  const rawCookiePath = sanitizeCookieAttribute(input?.cookiePath) ?? '/';
  const isHttps = typeof location !== 'undefined' && location.protocol === 'https:';
  const requestedHostPrefix = Boolean(input?.hostPrefix);
  const useHostPrefix =
    rawCookieName.startsWith('__Host-') || (requestedHostPrefix && !rawCookieDomain && isHttps);
  const cookieName =
    useHostPrefix && !rawCookieName.startsWith('__Host-')
      ? `__Host-${rawCookieName}`
      : rawCookieName;
  const cookieDomain = useHostPrefix ? undefined : rawCookieDomain;
  const cookiePath = useHostPrefix ? '/' : rawCookiePath;
  const cookieMaxAgeDays =
    typeof input?.cookieMaxAgeDays === 'number' && input.cookieMaxAgeDays > 0
      ? input.cookieMaxAgeDays
      : 180;

  return {
    lang,
    policyVersion,
    policyUrl: sanitizePolicyUrl(input?.policyUrl),
    policyTarget: normalizePolicyTarget(input?.policyTarget),
    storage: normalizeStorage(input?.storage),
    cookieName,
    cookieDomain,
    cookiePath,
    cookieMaxAgeDays,
    hostPrefix: useHostPrefix,
    sameSite: normalizeSameSite(input?.sameSite),
    position: normalizePosition(input?.position),
    theme: normalizeTheme(input?.theme),
    skin: normalizeSkin(input?.skin),
    palette: normalizePalette(input?.palette),
    gcm: resolveGcmConfig(input?.gcm),
    observeMutations: input?.observeMutations ?? false,
    reserveSpace: Boolean(input?.reserveSpace),
    categories: resolveCategories(input?.categories, lang),
    messages: {
      ...messageDefaults,
      ...input?.copy,
      ...input?.messages,
      policyLinkLabel:
        input?.messages?.policyLinkLabel ??
        input?.copy?.policyLinkLabel ??
        (input?.policyLabel?.trim() || undefined) ??
        messageDefaults.policyLinkLabel,
    },
  };
}
