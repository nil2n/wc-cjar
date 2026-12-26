export type ConsentCategoryId =
  | 'necessary'
  | 'preferences'
  | 'analytics'
  | 'marketing'
  | (string & {});

export type GcmConsentType =
  | 'ad_storage'
  | 'ad_user_data'
  | 'ad_personalization'
  | 'analytics_storage'
  | 'functionality_storage'
  | 'personalization_storage'
  | 'security_storage';

export type GcmConsentState = 'granted' | 'denied';

export type GcmConsentMap = Record<GcmConsentType, GcmConsentState>;

export type CookiePattern = string | RegExp;

export interface CategoryDefinition {
  id: ConsentCategoryId;
  required?: boolean;
  defaultEnabled?: boolean;
  gcm?: GcmConsentType[];
  cookies?: CookiePattern[];
  title: string;
  description: string;
}

export interface ConsentRecord {
  version: string;
  updatedAt: string;
  categories: Record<string, boolean>;
  gcm: GcmConsentMap;
}

export const CJAR_EVENTS = {
  READY: 'cjar:ready',
  CHANGE: 'cjar:change',
  RESET: 'cjar:reset',
  OPEN: 'cjar:open',
  CLOSE: 'cjar:close',
  THEME_CHANGE: 'cjar:theme-change',
  SKIN_CHANGE: 'cjar:skin-change',
  PALETTE_CHANGE: 'cjar:palette-change',
  POSITION_CHANGE: 'cjar:position-change',
  LANG_CHANGE: 'cjar:lang-change',
} as const;

export type ConsentChangeSource =
  | 'init'
  | 'accept-all'
  | 'reject-all'
  | 'preferences'
  | 'api'
  | 'reset';

export interface ConsentChangeDetail {
  consent: ConsentRecord | null;
  previous: ConsentRecord | null;
  categories: Record<string, boolean>;
  gcm: GcmConsentMap;
  changedCategories: string[];
  source: ConsentChangeSource;
}

export interface CjarReadyDetail {
  consent: ConsentRecord | null;
  categories: Record<string, boolean>;
  gcm: GcmConsentMap;
  hasSavedConsent: boolean;
}

export interface CjarResetDetail {
  previous: ConsentRecord | null;
  categories: Record<string, boolean>;
  gcm: GcmConsentMap;
}

export type CjarCloseReason = 'accept' | 'reject' | 'save' | 'dismiss';

export interface CjarCloseDetail {
  reason: CjarCloseReason;
}

export type LocaleCode = 'ja' | 'en';

export interface CjarThemeChangeDetail {
  theme: ThemeMode;
}

export type SkinMode = 'minimal' | 'soft' | 'glass';

export interface CjarSkinChangeDetail {
  skin: SkinMode;
}

export type PaletteMode = 'navy' | 'green' | 'neutral';

export interface CjarPaletteChangeDetail {
  palette: PaletteMode;
}

export interface CjarPositionChangeDetail {
  position: BannerPosition;
}

export interface CjarLangChangeDetail {
  lang: LocaleCode;
}

export interface SubscribeOptions {
  immediate?: boolean;
}

export type CategoryChangeListener = (granted: boolean, detail: ConsentChangeDetail) => void;

export interface LocaleMessages {
  bannerTitle: string;
  bannerDescription: string;
  policyLinkLabel: string;
  policyNewTabNotice: string;
  acceptAll: string;
  rejectAll: string;
  customize: string;
  modalTitle: string;
  modalDescription: string;
  savePreferences: string;
  close: string;
  alwaysActive: string;
  categoryToggleLabel: string;
}

/** @deprecated Use `LocaleMessages` instead. */
export type LocaleCopy = LocaleMessages;

export type StorageMode = 'cookie' | 'localStorage';

export type PolicyTarget = '_blank' | '_self';

export type SameSitePolicy = 'Lax' | 'Strict' | 'None';

export type BannerPosition = 'bottom' | 'bottom-left' | 'bottom-right';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type ThemeInput = ThemeMode | 'light-only' | 'dark-only' | 'only light' | 'only dark';

export interface GcmConfig {
  enabled: boolean;
  waitForUpdate?: number;
  region?: string[];
  adsDataRedaction?: boolean;
  urlPassthrough?: boolean;
}

export interface CjarConfig {
  lang?: string;
  policyVersion?: string;
  policyUrl?: string;
  policyLabel?: string;
  policyTarget?: PolicyTarget;
  storage?: StorageMode;
  cookieName?: string;
  cookieDomain?: string;
  cookiePath?: string;
  cookieMaxAgeDays?: number;
  hostPrefix?: boolean;
  sameSite?: SameSitePolicy;
  position?: BannerPosition;
  theme?: ThemeInput;
  skin?: SkinMode;
  palette?: PaletteMode;
  gcm?: boolean | Partial<GcmConfig>;
  observeMutations?: boolean;
  reserveSpace?: boolean;
  mountTarget?: string | Element;
  categories?: CategoryDefinition[];
  messages?: Partial<LocaleMessages>;
  /** @deprecated Use `messages` instead. */
  copy?: Partial<LocaleMessages>;
}

export interface ResolvedCategoryDefinition {
  id: string;
  required: boolean;
  defaultEnabled: boolean;
  gcm: GcmConsentType[];
  cookies: CookiePattern[];
  title: string;
  description: string;
}

export interface ResolvedCjarConfig {
  lang: 'ja' | 'en';
  policyVersion: string;
  policyUrl: string | undefined;
  policyTarget: PolicyTarget;
  storage: StorageMode;
  cookieName: string;
  cookieDomain: string | undefined;
  cookiePath: string;
  cookieMaxAgeDays: number;
  hostPrefix: boolean;
  sameSite: SameSitePolicy;
  position: BannerPosition;
  theme: ThemeMode;
  skin: SkinMode;
  palette: PaletteMode;
  gcm: GcmConfig;
  observeMutations: boolean;
  reserveSpace: boolean;
  categories: ResolvedCategoryDefinition[];
  messages: LocaleMessages;
}

export type ConsentChangeListener = (detail: ConsentChangeDetail) => void;
