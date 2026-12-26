import {
  OBSERVED_ATTRIBUTES,
  createExternalLinkIcon,
  readElementAttributeConfig,
  readInlineJsonConfig,
} from './bootstrap';
import { resolveConfig, resolveLocale } from './defaults';
import { CjarManager } from './manager';
import { BannerSpaceReserver } from './space-reserver';
import { CJAR_BANNER_STYLES, getBannerStyleSheet } from './styles-banner';
import {
  CJAR_EVENTS,
  type BannerPosition,
  type ConsentChangeDetail,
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
  type GcmConsentMap,
  type LocaleCode,
  type LocaleMessages,
  type PaletteMode,
  type ResolvedCjarConfig,
  type SkinMode,
  type ThemeInput,
  type ThemeMode,
} from './types';

export const CJAR_BANNER_TAG_NAME = 'cjar-banner' as const;

const DEFAULT_BANNER_MESSAGES: Record<
  LocaleCode,
  Pick<LocaleMessages, 'acceptAll' | 'rejectAll'>
> = {
  ja: {
    acceptAll: '同意する',
    rejectAll: '拒否する',
  },
  en: {
    acceptAll: 'Accept',
    rejectAll: 'Reject',
  },
};

const BaseElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as typeof HTMLElement);

let cachedBannerTemplate: HTMLTemplateElement | null = null;

function getBannerTemplate(): HTMLTemplateElement {
  if (cachedBannerTemplate) {
    return cachedBannerTemplate;
  }
  const template = document.createElement('template');
  template.innerHTML = `
    <section
      part="banner"
      role="region"
      aria-labelledby="cjar-banner-title"
      popover="manual"
      hidden
      tabindex="-1"
    >
      <div class="banner-content">
        <h2 id="cjar-banner-title"></h2>
        <div class="banner-desc">
          <p id="cjar-banner-desc"></p>
        </div>
        <a id="cjar-policy-link" part="policy-link" hidden></a>
      </div>
      <div class="banner-actions">
        <button
          type="button"
          part="button button-secondary"
          data-action="reject-all"
        ></button>
        <button
          type="button"
          part="button button-primary"
          data-action="accept-all"
        ></button>
      </div>
    </section>
  `;
  cachedBannerTemplate = template;
  return template;
}

/**
 * Compact Shadow DOM Web Component for banner-only cookie consent management.
 */
export class CjarBannerElement extends BaseElement {
  static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRIBUTES;
  }

  private manager: CjarManager | null = null;
  private programmaticConfig: CjarConfig = {};
  private skipNextGcmDefault = false;
  private domMounted = false;
  private unsubscribeManager: (() => void) | null = null;
  private documentClickHandler: ((event: MouseEvent) => void) | null = null;
  private documentKeydownHandler: ((event: KeyboardEvent) => void) | null = null;
  private reflectingAttributes = false;
  private bannerForcedOpen = false;
  private returnFocusTarget: HTMLElement | null = null;
  private lastRenderedTheme: ThemeMode | null = null;
  private lastRenderedSkin: SkinMode | null = null;
  private lastRenderedPalette: PaletteMode | null = null;
  private lastRenderedPosition: BannerPosition | null = null;
  private lastRenderedLang: LocaleCode | null = null;
  private readonly spaceReserver = new BannerSpaceReserver();

  constructor() {
    super();
    if (typeof document !== 'undefined' && !this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
    }
  }

  connectedCallback(): void {
    this.mountShadowDom();
    this.initManager();
    this.attachDocumentTriggers();
    this.render();
    this.dispatchEvent(
      new CustomEvent<CjarReadyDetail>(CJAR_EVENTS.READY, {
        bubbles: true,
        composed: true,
        detail: {
          consent: this.getConsent(),
          categories: this.getEffectiveCategories(),
          gcm: this.getGcmSignals(),
          hasSavedConsent: this.getOrCreateManager().hasSavedConsent(),
        },
      }),
    );
  }

  disconnectedCallback(): void {
    if (this.documentClickHandler && typeof document !== 'undefined') {
      document.removeEventListener('click', this.documentClickHandler);
      this.documentClickHandler = null;
    }
    if (this.documentKeydownHandler && typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.documentKeydownHandler);
      this.documentKeydownHandler = null;
    }
    if (this.unsubscribeManager) {
      this.unsubscribeManager();
      this.unsubscribeManager = null;
    }
    if (this.manager) {
      this.manager.destroy();
    }
    this.spaceReserver.destroy();
  }

  attributeChangedCallback(name: string): void {
    if (this.reflectingAttributes || !this.isConnected || !this.manager) {
      return;
    }
    if (name === 'lang') {
      delete this.programmaticConfig.lang;
    } else if (name === 'theme') {
      delete this.programmaticConfig.theme;
    } else if (name === 'skin') {
      delete this.programmaticConfig.skin;
    } else if (name === 'palette') {
      delete this.programmaticConfig.palette;
    } else if (name === 'policy-target') {
      delete this.programmaticConfig.policyTarget;
    } else if (name === 'policy-label') {
      delete this.programmaticConfig.policyLabel;
    } else if (name === 'banner-title') {
      delete this.programmaticConfig.messages?.bannerTitle;
      delete this.programmaticConfig.copy?.bannerTitle;
    } else if (name === 'banner-description') {
      delete this.programmaticConfig.messages?.bannerDescription;
      delete this.programmaticConfig.copy?.bannerDescription;
    } else if (name === 'accept-label') {
      delete this.programmaticConfig.messages?.acceptAll;
      delete this.programmaticConfig.copy?.acceptAll;
    } else if (name === 'reject-label') {
      delete this.programmaticConfig.messages?.rejectAll;
      delete this.programmaticConfig.copy?.rejectAll;
    } else if (name === 'position') {
      delete this.programmaticConfig.position;
    } else if (name === 'reserve-space') {
      delete this.programmaticConfig.reserveSpace;
    }
    const resolved = this.buildResolvedConfig();
    this.manager.updateConfig(resolved, {
      skipGcmDefault: this.skipNextGcmDefault,
    });
    this.render();
  }

  configure(config: CjarConfig, options: { skipGcmDefault?: boolean } = {}): void {
    this.programmaticConfig = { ...this.programmaticConfig, ...config };
    if (options.skipGcmDefault) {
      this.skipNextGcmDefault = true;
    }
    if (this.manager) {
      this.manager.updateConfig(this.buildResolvedConfig(), {
        skipGcmDefault: this.skipNextGcmDefault,
      });
      this.render();
    }
  }

  setTheme(theme: ThemeInput): void {
    this.configure({ theme });
  }

  setSkin(skin: SkinMode): void {
    this.configure({ skin });
  }

  setPalette(palette: PaletteMode): void {
    this.configure({ palette });
  }

  setPosition(position: BannerPosition): void {
    this.configure({ position });
  }

  setLang(lang: string): void {
    this.configure({ lang });
  }

  openBanner(): void {
    const manager = this.getOrCreateManager();
    const banner = this.shadowRoot?.querySelector<HTMLElement>('[part~="banner"]');
    if (!banner) {
      return;
    }
    const wasVisible = !manager.hasSavedConsent() || this.bannerForcedOpen;
    if (!wasVisible) {
      const shadowActive = this.shadowRoot?.activeElement;
      const docActive = typeof document !== 'undefined' ? document.activeElement : null;
      this.returnFocusTarget =
        shadowActive instanceof HTMLElement
          ? shadowActive
          : docActive instanceof HTMLElement
            ? docActive
            : null;
    }
    this.bannerForcedOpen = true;
    this.render();
    banner.focus({ preventScroll: true });
    if (!wasVisible) {
      this.dispatchEvent(
        new CustomEvent(CJAR_EVENTS.OPEN, {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  closeBanner(reason: CjarCloseReason = 'dismiss'): void {
    const manager = this.getOrCreateManager();
    if (!manager.hasSavedConsent() || !this.bannerForcedOpen) {
      return;
    }
    this.bannerForcedOpen = false;
    this.render();
    this.dispatchEvent(
      new CustomEvent<CjarCloseDetail>(CJAR_EVENTS.CLOSE, {
        bubbles: true,
        composed: true,
        detail: { reason },
      }),
    );
    this.restoreFocusAfterClose();
  }

  openPreferences(): void {
    this.openBanner();
  }

  closePreferences(): void {
    this.closeBanner('dismiss');
  }

  acceptAll(): ConsentRecord | null {
    const wasReopened = this.bannerForcedOpen;
    this.bannerForcedOpen = false;
    const record = this.getOrCreateManager().acceptAll();
    this.render();
    if (wasReopened) {
      this.dispatchEvent(
        new CustomEvent<CjarCloseDetail>(CJAR_EVENTS.CLOSE, {
          bubbles: true,
          composed: true,
          detail: { reason: 'accept' },
        }),
      );
      this.restoreFocusAfterClose();
    }
    return record;
  }

  rejectAll(): ConsentRecord | null {
    const wasReopened = this.bannerForcedOpen;
    this.bannerForcedOpen = false;
    const record = this.getOrCreateManager().rejectAll();
    this.render();
    if (wasReopened) {
      this.dispatchEvent(
        new CustomEvent<CjarCloseDetail>(CJAR_EVENTS.CLOSE, {
          bubbles: true,
          composed: true,
          detail: { reason: 'reject' },
        }),
      );
      this.restoreFocusAfterClose();
    }
    return record;
  }

  updateConsent(categories: Record<string, boolean>): ConsentRecord | null {
    this.bannerForcedOpen = false;
    const record = this.getOrCreateManager().updateConsent(categories, 'api');
    this.render();
    return record;
  }

  resetConsent(): void {
    this.bannerForcedOpen = false;
    this.getOrCreateManager().resetConsent();
    this.render();
  }

  getConsent(): ConsentRecord | null {
    return this.getOrCreateManager().getConsent();
  }

  hasConsent(categoryId: string): boolean {
    return this.getOrCreateManager().hasConsent(categoryId);
  }

  getEffectiveCategories(): Record<string, boolean> {
    return this.getOrCreateManager().getEffectiveCategories();
  }

  getGcmSignals(): GcmConsentMap {
    return this.getOrCreateManager().getGcmSignals();
  }

  private getOrCreateManager(): CjarManager {
    if (!this.manager) {
      this.initManager();
    }
    return this.manager as CjarManager;
  }

  private initManager(): void {
    const resolved = this.buildResolvedConfig();
    if (!this.manager) {
      this.manager = new CjarManager(resolved);
      this.unsubscribeManager = this.manager.subscribe((detail) => {
        this.handleManagerChange(detail);
      });
    } else {
      this.manager.updateConfig(resolved, {
        skipGcmDefault: this.skipNextGcmDefault,
      });
    }
    this.manager.initialize({ skipGcmDefault: this.skipNextGcmDefault });
    this.skipNextGcmDefault = false;
  }

  private handleManagerChange(detail: ConsentChangeDetail): void {
    this.render();
    this.dispatchEvent(
      new CustomEvent<ConsentChangeDetail>(CJAR_EVENTS.CHANGE, {
        bubbles: true,
        composed: true,
        detail,
      }),
    );
    if (detail.source === 'reset') {
      this.dispatchEvent(
        new CustomEvent<CjarResetDetail>(CJAR_EVENTS.RESET, {
          bubbles: true,
          composed: true,
          detail: {
            previous: detail.previous,
            categories: detail.categories,
            gcm: detail.gcm,
          },
        }),
      );
    }
  }

  private buildResolvedConfig(): ResolvedCjarConfig {
    const inlineJson = readInlineJsonConfig(this);
    const attrConfig = readElementAttributeConfig(this);
    const mergedLang = resolveLocale(
      this.programmaticConfig.lang ?? attrConfig.lang ?? inlineJson.lang,
    );
    return resolveConfig({
      ...inlineJson,
      ...attrConfig,
      ...this.programmaticConfig,
      gcm: this.programmaticConfig.gcm ?? attrConfig.gcm ?? inlineJson.gcm ?? false,
      messages: {
        ...DEFAULT_BANNER_MESSAGES[mergedLang],
        ...inlineJson.copy,
        ...inlineJson.messages,
        ...attrConfig.messages,
        ...this.programmaticConfig.copy,
        ...this.programmaticConfig.messages,
      },
    });
  }

  private mountShadowDom(): void {
    if (this.domMounted || !this.shadowRoot || typeof document === 'undefined') {
      return;
    }
    this.domMounted = true;

    const sheet = getBannerStyleSheet();
    if (sheet && 'adoptedStyleSheets' in this.shadowRoot) {
      this.shadowRoot.adoptedStyleSheets = [sheet];
    } else {
      const styleEl = document.createElement('style');
      styleEl.textContent = CJAR_BANNER_STYLES;
      this.shadowRoot.append(styleEl);
    }

    this.shadowRoot.append(getBannerTemplate().content.cloneNode(true));
    this.bindShadowEvents();
  }

  private bindShadowEvents(): void {
    const root = this.shadowRoot;
    if (!root) {
      return;
    }

    const rejectBtn = root.querySelector<HTMLButtonElement>('[data-action="reject-all"]');
    const acceptBtn = root.querySelector<HTMLButtonElement>('[data-action="accept-all"]');

    rejectBtn?.addEventListener('click', () => {
      this.rejectAll();
    });

    acceptBtn?.addEventListener('click', () => {
      this.acceptAll();
    });
  }

  private restoreFocusAfterClose(): void {
    const target = this.returnFocusTarget;
    this.returnFocusTarget = null;
    if (target && target.isConnected && !target.closest('[hidden]')) {
      target.focus();
      return;
    }
    if (typeof document === 'undefined') {
      return;
    }
    const triggers = document.querySelectorAll<HTMLElement>('[data-cjar-open]');
    for (const fallback of triggers) {
      if (fallback.isConnected && !fallback.closest('[hidden]')) {
        fallback.focus();
        return;
      }
    }
  }

  private attachDocumentTriggers(): void {
    if (typeof document === 'undefined') {
      return;
    }
    if (!this.documentClickHandler) {
      this.documentClickHandler = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }
        const openTrigger = target.closest('[data-cjar-open]');
        if (openTrigger) {
          if (openTrigger instanceof HTMLAnchorElement) {
            event.preventDefault();
          }
          this.openBanner();
          return;
        }
        const resetTrigger = target.closest('[data-cjar-reset]');
        if (resetTrigger) {
          if (resetTrigger instanceof HTMLAnchorElement) {
            event.preventDefault();
          }
          this.resetConsent();
        }
      };
      document.addEventListener('click', this.documentClickHandler);
    }

    if (!this.documentKeydownHandler) {
      this.documentKeydownHandler = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && this.bannerForcedOpen && this.manager?.hasSavedConsent()) {
          this.closeBanner('dismiss');
        }
      };
      document.addEventListener('keydown', this.documentKeydownHandler);
    }
  }

  private render(): void {
    const root = this.shadowRoot;
    if (!root || !this.manager) {
      return;
    }

    const config = this.manager.getConfig();
    const shouldShow = !this.manager.hasSavedConsent() || this.bannerForcedOpen;

    this.reflectingAttributes = true;
    try {
      if (this.getAttribute('lang') !== config.lang) {
        this.setAttribute('lang', config.lang);
      }
      if (this.getAttribute('theme') !== config.theme) {
        this.setAttribute('theme', config.theme);
      }
      if (this.getAttribute('skin') !== config.skin) {
        this.setAttribute('skin', config.skin);
      }
      if (this.getAttribute('palette') !== config.palette) {
        this.setAttribute('palette', config.palette);
      }
      if (this.getAttribute('position') !== config.position) {
        this.setAttribute('position', config.position);
      }
    } finally {
      this.reflectingAttributes = false;
    }

    if (this.lastRenderedTheme !== null && this.lastRenderedTheme !== config.theme) {
      this.dispatchEvent(
        new CustomEvent<CjarThemeChangeDetail>(CJAR_EVENTS.THEME_CHANGE, {
          bubbles: true,
          composed: true,
          detail: { theme: config.theme },
        }),
      );
    }
    this.lastRenderedTheme = config.theme;

    if (this.lastRenderedSkin !== null && this.lastRenderedSkin !== config.skin) {
      this.dispatchEvent(
        new CustomEvent<CjarSkinChangeDetail>(CJAR_EVENTS.SKIN_CHANGE, {
          bubbles: true,
          composed: true,
          detail: { skin: config.skin },
        }),
      );
    }
    this.lastRenderedSkin = config.skin;

    if (this.lastRenderedPalette !== null && this.lastRenderedPalette !== config.palette) {
      this.dispatchEvent(
        new CustomEvent<CjarPaletteChangeDetail>(CJAR_EVENTS.PALETTE_CHANGE, {
          bubbles: true,
          composed: true,
          detail: { palette: config.palette },
        }),
      );
    }
    this.lastRenderedPalette = config.palette;

    if (this.lastRenderedPosition !== null && this.lastRenderedPosition !== config.position) {
      this.dispatchEvent(
        new CustomEvent<CjarPositionChangeDetail>(CJAR_EVENTS.POSITION_CHANGE, {
          bubbles: true,
          composed: true,
          detail: { position: config.position },
        }),
      );
    }
    this.lastRenderedPosition = config.position;

    if (this.lastRenderedLang !== null && this.lastRenderedLang !== config.lang) {
      this.dispatchEvent(
        new CustomEvent<CjarLangChangeDetail>(CJAR_EVENTS.LANG_CHANGE, {
          bubbles: true,
          composed: true,
          detail: { lang: config.lang },
        }),
      );
    }
    this.lastRenderedLang = config.lang;

    const supportsPopover =
      typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
    const banner = root.querySelector<HTMLElement>('[part~="banner"]');
    if (banner) {
      banner.hidden = !shouldShow;
      if (supportsPopover && banner.isConnected) {
        try {
          if (!shouldShow) {
            if (banner.matches(':popover-open')) {
              banner.hidePopover();
            }
          } else if (!banner.matches(':popover-open')) {
            banner.showPopover();
          }
        } catch {
          // Ignore environments where Top Layer popover API is partially implemented
        }
      }
    }
    this.spaceReserver.sync(config.reserveSpace, banner, shouldShow);

    this.setText(root, '#cjar-banner-title', config.messages.bannerTitle);
    this.setText(root, '#cjar-banner-desc', config.messages.bannerDescription);
    this.setText(root, '[data-action="reject-all"]', config.messages.rejectAll);
    this.setText(root, '[data-action="accept-all"]', config.messages.acceptAll);

    const policyLink = root.querySelector<HTMLAnchorElement>('#cjar-policy-link');
    if (policyLink) {
      if (config.policyUrl) {
        policyLink.href = config.policyUrl;
        const labelEl = document.createElement('span');
        labelEl.textContent = config.messages.policyLinkLabel;
        policyLink.replaceChildren(labelEl);
        if (config.policyTarget === '_blank') {
          policyLink.target = '_blank';
          policyLink.rel = 'noopener noreferrer';
          const srOnly = document.createElement('span');
          srOnly.className = 'visually-hidden';
          srOnly.textContent = config.messages.policyNewTabNotice;
          policyLink.append(srOnly, createExternalLinkIcon());
        } else {
          policyLink.removeAttribute('target');
          policyLink.removeAttribute('rel');
        }
        policyLink.hidden = false;
      } else {
        policyLink.removeAttribute('href');
        policyLink.removeAttribute('target');
        policyLink.removeAttribute('rel');
        policyLink.replaceChildren();
        policyLink.hidden = true;
      }
    }
  }

  private setText(root: ShadowRoot, selector: string, value: string): void {
    const el = root.querySelector(selector);
    if (el) {
      el.textContent = value;
    }
  }
}

export function defineCjarBannerElement(
  registry: CustomElementRegistry | undefined = typeof customElements !== 'undefined'
    ? customElements
    : undefined,
): boolean {
  if (typeof HTMLElement === 'undefined' || !registry) {
    return false;
  }
  if (registry.get(CJAR_BANNER_TAG_NAME)) {
    return false;
  }
  registry.define(CJAR_BANNER_TAG_NAME, CjarBannerElement);
  return true;
}
