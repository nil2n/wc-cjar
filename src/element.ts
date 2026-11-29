import { resolveConfig } from './defaults';
import { CjarManager } from './manager';
import { CJAR_STYLES, getStyleSheet } from './styles';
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
  type PaletteMode,
  type PolicyTarget,
  type ResolvedCjarConfig,
  type SameSitePolicy,
  type SkinMode,
  type StorageMode,
  type ThemeInput,
  type ThemeMode,
} from './types';

export const CJAR_TAG_NAME = 'cjar-consent' as const;

const BaseElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as typeof HTMLElement);

let cachedTemplate: HTMLTemplateElement | null = null;

function getTemplate(): HTMLTemplateElement {
  if (cachedTemplate) {
    return cachedTemplate;
  }
  const template = document.createElement('template');
  template.innerHTML = `
    <section
      part="banner"
      role="region"
      aria-labelledby="cjar-banner-title"
      popover="manual"
      hidden
    >
      <div class="banner-content">
        <h2 id="cjar-banner-title"></h2>
        <div class="banner-desc">
          <slot name="banner-description"><p id="cjar-banner-desc"></p></slot>
        </div>
        <a id="cjar-policy-link" part="policy-link" hidden></a>
      </div>
      <div class="banner-actions">
        <button
          type="button"
          part="button button-secondary"
          data-action="customize"
        ></button>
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

    <dialog
      part="modal"
      closedby="any"
      aria-labelledby="cjar-modal-title"
    >
      <header>
        <h2 id="cjar-modal-title"></h2>
        <button
          type="button"
          part="close"
          data-action="close"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </header>
      <div class="modal-body">
        <div class="modal-desc">
          <slot name="modal-description"><p id="cjar-modal-desc"></p></slot>
        </div>
        <ul class="categories" id="cjar-categories"></ul>
      </div>
      <form method="dialog">
        <button
          type="submit"
          value="reject"
          part="button button-secondary"
          data-action="modal-reject"
        ></button>
        <button
          type="submit"
          value="accept"
          part="button button-secondary"
          data-action="modal-accept"
        ></button>
        <button
          type="submit"
          value="save"
          part="button button-primary"
          data-action="modal-save"
          autofocus
        ></button>
      </form>
    </dialog>
  `;
  cachedTemplate = template;
  return template;
}

const OBSERVED_ATTRIBUTES = [
  'lang',
  'policy-version',
  'policy-url',
  'policy-label',
  'policy-target',
  'storage',
  'cookie-name',
  'cookie-domain',
  'cookie-days',
  'host-prefix',
  'observe-mutations',
  'gcm',
  'wait-for-update',
  'position',
  'theme',
  'skin',
  'palette',
] as const;

function parsePositiveInt(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseNonNegativeInt(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

/**
 * Standalone Shadow DOM Web Component for frontend-only cookie consent management.
 */
export class CjarElement extends BaseElement {
  static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRIBUTES;
  }

  private manager: CjarManager | null = null;
  private programmaticConfig: CjarConfig = {};
  private skipNextGcmDefault = false;
  private domMounted = false;
  private unsubscribeManager: (() => void) | null = null;
  private documentClickHandler: ((event: MouseEvent) => void) | null = null;
  private pressedOutsideDialog = false;
  private reflectingAttributes = false;
  private returnFocusTarget: HTMLElement | null = null;
  private lastRenderedTheme: ThemeMode | null = null;
  private lastRenderedSkin: SkinMode | null = null;
  private lastRenderedPalette: PaletteMode | null = null;
  private lastRenderedPosition: BannerPosition | null = null;
  private lastRenderedLang: LocaleCode | null = null;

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
    if (this.unsubscribeManager) {
      this.unsubscribeManager();
      this.unsubscribeManager = null;
    }
    if (this.manager) {
      this.manager.destroy();
    }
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
    } else if (name === 'position') {
      delete this.programmaticConfig.position;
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

  openPreferences(): void {
    const dialog = this.shadowRoot?.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) {
      return;
    }
    const shadowActive = this.shadowRoot?.activeElement;
    const docActive = typeof document !== 'undefined' ? document.activeElement : null;
    this.returnFocusTarget =
      shadowActive instanceof HTMLElement
        ? shadowActive
        : docActive instanceof HTMLElement
          ? docActive
          : null;
    this.syncModalControls();
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      this.dispatchEvent(
        new CustomEvent(CJAR_EVENTS.OPEN, {
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  closePreferences(): void {
    const dialog = this.shadowRoot?.querySelector<HTMLDialogElement>('dialog');
    if (!dialog || !dialog.open) {
      return;
    }
    if (typeof dialog.close === 'function') {
      dialog.close('');
    } else {
      dialog.removeAttribute('open');
      this.dispatchEvent(
        new CustomEvent<CjarCloseDetail>(CJAR_EVENTS.CLOSE, {
          bubbles: true,
          composed: true,
          detail: { reason: 'dismiss' },
        }),
      );
      this.restoreFocusAfterClose();
    }
  }

  acceptAll(): ConsentRecord | null {
    const record = this.getOrCreateManager().acceptAll();
    this.render();
    return record;
  }

  rejectAll(): ConsentRecord | null {
    const record = this.getOrCreateManager().rejectAll();
    this.render();
    return record;
  }

  updateConsent(categories: Record<string, boolean>): ConsentRecord | null {
    const record = this.getOrCreateManager().updateConsent(categories, 'api');
    this.render();
    return record;
  }

  resetConsent(): void {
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
    const inlineJson = this.readInlineJsonConfig();
    const attrConfig = this.readAttributeConfig();
    return resolveConfig({
      ...inlineJson,
      ...attrConfig,
      ...this.programmaticConfig,
      gcm: this.programmaticConfig.gcm ?? attrConfig.gcm ?? inlineJson.gcm ?? false,
      copy: {
        ...inlineJson.copy,
        ...attrConfig.copy,
        ...this.programmaticConfig.copy,
      },
    });
  }

  private readInlineJsonConfig(): CjarConfig {
    const script = this.querySelector<HTMLScriptElement>('script[type="application/json"]');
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

  private readAttributeConfig(): CjarConfig {
    const config: CjarConfig = {};
    const lang = this.getAttribute('lang');
    if (lang) {
      config.lang = lang;
    }
    const policyVersion = this.getAttribute('policy-version');
    if (policyVersion) {
      config.policyVersion = policyVersion;
    }
    const policyUrl = this.getAttribute('policy-url');
    if (policyUrl) {
      config.policyUrl = policyUrl;
    }
    const policyLabel = this.getAttribute('policy-label');
    if (policyLabel) {
      config.policyLabel = policyLabel;
    }
    const policyTarget = this.getAttribute('policy-target');
    if (policyTarget === '_blank' || policyTarget === '_self') {
      config.policyTarget = policyTarget as PolicyTarget;
    }
    const storage = this.getAttribute('storage');
    if (storage === 'cookie' || storage === 'localStorage') {
      config.storage = storage as StorageMode;
    }
    const cookieName = this.getAttribute('cookie-name');
    if (cookieName) {
      config.cookieName = cookieName;
    }
    const cookieDomain = this.getAttribute('cookie-domain');
    if (cookieDomain) {
      config.cookieDomain = cookieDomain;
    }
    const cookieDays = parsePositiveInt(this.getAttribute('cookie-days'));
    if (cookieDays !== undefined) {
      config.cookieMaxAgeDays = cookieDays;
    }
    const hostPrefixAttr = this.getAttribute('host-prefix');
    if (hostPrefixAttr !== null) {
      config.hostPrefix = hostPrefixAttr !== 'false';
    }
    const observeAttr = this.getAttribute('observe-mutations');
    if (observeAttr !== null) {
      config.observeMutations = observeAttr !== 'false';
    }
    const sameSite = this.getAttribute('same-site');
    if (sameSite === 'Lax' || sameSite === 'Strict' || sameSite === 'None') {
      config.sameSite = sameSite as SameSitePolicy;
    }
    const position = this.getAttribute('position');
    if (position === 'bottom' || position === 'bottom-left' || position === 'bottom-right') {
      config.position = position as BannerPosition;
    }
    const theme = this.getAttribute('theme');
    if (theme) {
      config.theme = theme as ThemeInput;
    }
    const skin = this.getAttribute('skin');
    if (skin === 'minimal' || skin === 'soft' || skin === 'glass') {
      config.skin = skin;
    }
    const palette = this.getAttribute('palette');
    if (palette === 'navy' || palette === 'green' || palette === 'neutral') {
      config.palette = palette;
    }
    const gcmAttr = this.getAttribute('gcm');
    const waitForUpdate = parseNonNegativeInt(this.getAttribute('wait-for-update'));
    if (gcmAttr !== null) {
      const enabled = gcmAttr !== 'false';
      config.gcm = waitForUpdate !== undefined ? { enabled, waitForUpdate } : enabled;
    } else if (waitForUpdate !== undefined) {
      config.gcm = { enabled: true, waitForUpdate };
    }
    return config;
  }

  private mountShadowDom(): void {
    if (this.domMounted || !this.shadowRoot || typeof document === 'undefined') {
      return;
    }
    this.domMounted = true;

    const sheet = getStyleSheet();
    if (sheet && 'adoptedStyleSheets' in this.shadowRoot) {
      this.shadowRoot.adoptedStyleSheets = [sheet];
    } else {
      const styleEl = document.createElement('style');
      styleEl.textContent = CJAR_STYLES;
      this.shadowRoot.append(styleEl);
    }

    this.shadowRoot.append(getTemplate().content.cloneNode(true));
    this.bindShadowEvents();
  }

  private bindShadowEvents(): void {
    const root = this.shadowRoot;
    if (!root) {
      return;
    }

    const rejectBtn = root.querySelector<HTMLButtonElement>('[data-action="reject-all"]');
    const customizeBtn = root.querySelector<HTMLButtonElement>('[data-action="customize"]');
    const acceptBtn = root.querySelector<HTMLButtonElement>('[data-action="accept-all"]');
    const closeBtn = root.querySelector<HTMLButtonElement>('[data-action="close"]');
    const dialog = root.querySelector<HTMLDialogElement>('dialog');

    rejectBtn?.addEventListener('click', () => {
      this.rejectAll();
    });

    customizeBtn?.addEventListener('click', () => {
      this.openPreferences();
    });

    acceptBtn?.addEventListener('click', () => {
      this.acceptAll();
    });

    closeBtn?.addEventListener('click', () => {
      this.closePreferences();
    });

    if (dialog) {
      dialog.addEventListener('close', () => {
        const result = dialog.returnValue;
        dialog.returnValue = '';
        let reason: CjarCloseReason = 'dismiss';
        if (result === 'accept') {
          reason = 'accept';
          this.acceptAll();
        } else if (result === 'reject') {
          reason = 'reject';
          this.rejectAll();
        } else if (result === 'save') {
          reason = 'save';
          this.saveModalSelections();
        }
        this.dispatchEvent(
          new CustomEvent<CjarCloseDetail>(CJAR_EVENTS.CLOSE, {
            bubbles: true,
            composed: true,
            detail: { reason },
          }),
        );
        this.restoreFocusAfterClose();
      });

      // Fallback for browsers without native `dialog[closedby="any"]`.
      if (
        typeof HTMLDialogElement !== 'undefined' &&
        !('closedBy' in HTMLDialogElement.prototype)
      ) {
        dialog.addEventListener('pointerdown', (event) => {
          this.pressedOutsideDialog = isOutsideDialog(event, dialog);
        });
        dialog.addEventListener('pointerup', (event) => {
          if (this.pressedOutsideDialog && isOutsideDialog(event, dialog)) {
            this.closePreferences();
          }
          this.pressedOutsideDialog = false;
        });
      }
    }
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
    if (this.documentClickHandler || typeof document === 'undefined') {
      return;
    }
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
        this.openPreferences();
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

  private saveModalSelections(): void {
    const root = this.shadowRoot;
    if (!root || !this.manager) {
      return;
    }
    const nextCategories: Record<string, boolean> = {};
    const switches = root.querySelectorAll<HTMLInputElement>('input[data-category-id]');
    for (const input of switches) {
      const id = input.dataset['categoryId'];
      if (id) {
        nextCategories[id] = input.checked;
      }
    }
    this.manager.updateConsent(nextCategories, 'preferences');
  }

  private syncModalControls(): void {
    const root = this.shadowRoot;
    if (!root || !this.manager) {
      return;
    }
    const effective = this.manager.getEffectiveCategories();
    const switches = root.querySelectorAll<HTMLInputElement>('input[data-category-id]');
    for (const input of switches) {
      const id = input.dataset['categoryId'];
      if (id && !input.disabled) {
        input.checked = Boolean(effective[id]);
      }
    }
  }

  private render(): void {
    const root = this.shadowRoot;
    if (!root || !this.manager) {
      return;
    }

    const config = this.manager.getConfig();
    const hasSaved = this.manager.hasSavedConsent();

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
      banner.hidden = hasSaved;
      if (supportsPopover && banner.isConnected) {
        try {
          if (hasSaved) {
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

    this.setText(root, '#cjar-banner-title', config.copy.bannerTitle);
    this.setText(root, '#cjar-banner-desc', config.copy.bannerDescription);
    this.setText(root, '[data-action="reject-all"]', config.copy.rejectAll);
    this.setText(root, '[data-action="customize"]', config.copy.customize);
    this.setText(root, '[data-action="accept-all"]', config.copy.acceptAll);

    const policyLink = root.querySelector<HTMLAnchorElement>('#cjar-policy-link');
    if (policyLink) {
      if (config.policyUrl) {
        policyLink.href = config.policyUrl;
        const labelSlot = document.createElement('slot');
        labelSlot.name = 'policy-label';
        const labelFallback = document.createElement('span');
        labelFallback.textContent = config.copy.policyLinkLabel;
        labelSlot.append(labelFallback);
        policyLink.replaceChildren(labelSlot);
        if (config.policyTarget === '_blank') {
          policyLink.target = '_blank';
          policyLink.rel = 'noopener noreferrer';
          const srOnly = document.createElement('span');
          srOnly.className = 'visually-hidden';
          srOnly.textContent = config.copy.policyNewTabNotice;
          policyLink.append(srOnly, this.createExternalLinkIcon());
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

    this.setText(root, '#cjar-modal-title', config.copy.modalTitle);
    this.setText(root, '#cjar-modal-desc', config.copy.modalDescription);
    this.setText(root, '[data-action="modal-reject"]', config.copy.rejectAll);
    this.setText(root, '[data-action="modal-accept"]', config.copy.acceptAll);
    this.setText(root, '[data-action="modal-save"]', config.copy.savePreferences);

    const closeBtn = root.querySelector<HTMLButtonElement>('[data-action="close"]');
    if (closeBtn) {
      closeBtn.setAttribute('aria-label', config.copy.close);
    }

    this.renderCategories(root, config);
  }

  private renderCategories(root: ShadowRoot, config: ResolvedCjarConfig): void {
    const list = root.querySelector<HTMLUListElement>('#cjar-categories');
    if (!list || !this.manager) {
      return;
    }
    const effective = this.manager.getEffectiveCategories();
    const supportsNativeSwitch =
      typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype;

    list.replaceChildren();
    for (const category of config.categories) {
      const li = document.createElement('li');
      li.setAttribute('part', 'category');
      if (category.required) {
        li.dataset['required'] = 'true';
      }

      const header = document.createElement('div');
      header.className = 'category-header';

      const inputId = `cjar-cat-${category.id}`;
      const label = document.createElement('label');
      label.htmlFor = inputId;
      label.textContent = category.title;

      const control = document.createElement('div');
      control.className = 'category-control';

      if (category.required) {
        const badge = document.createElement('span');
        badge.className = 'category-badge';
        badge.textContent = config.copy.alwaysActive;
        control.append(badge);
      }

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = inputId;
      input.setAttribute('switch', '');
      input.setAttribute('part', 'switch');
      input.dataset['categoryId'] = category.id;
      input.checked = category.required || Boolean(effective[category.id]);
      input.disabled = category.required;
      input.setAttribute(
        'aria-label',
        config.copy.categoryToggleLabel.replace('{title}', category.title),
      );

      if (!supportsNativeSwitch) {
        input.classList.add('switch-fallback');
        input.setAttribute('role', 'switch');
      }

      control.append(input);
      header.append(label, control);

      const desc = document.createElement('div');
      desc.className = 'category-desc';
      const descSlot = document.createElement('slot');
      descSlot.name = `category-description-${category.id}`;
      const descFallback = document.createElement('p');
      descFallback.textContent = category.description;
      descSlot.append(descFallback);
      desc.append(descSlot);

      li.append(header, desc);
      list.append(li);
    }
  }

  private createExternalLinkIcon(): SVGSVGElement {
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

  private setText(root: ShadowRoot, selector: string, value: string): void {
    const el = root.querySelector(selector);
    if (el) {
      el.textContent = value;
    }
  }
}

export function defineCjarElement(
  registry: CustomElementRegistry | undefined = typeof customElements !== 'undefined'
    ? customElements
    : undefined,
): boolean {
  if (typeof HTMLElement === 'undefined' || !registry) {
    return false;
  }
  if (registry.get(CJAR_TAG_NAME)) {
    return false;
  }
  registry.define(CJAR_TAG_NAME, CjarElement);
  return true;
}
