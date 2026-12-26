import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  CJAR_EVENTS,
  CJAR_TAG_NAME,
  Cjar,
  CjarElement,
  defineCjarElement,
  openPreferences,
  resetConsent,
  resolveConfig,
  sanitizePolicyUrl,
} from '../index';
import { CJAR_STYLES } from '../styles';

describe('CjarElement', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0]?.trim();
      if (name) {
        document.cookie = `${name}=; path=/; max-age=0`;
      }
    }
    defineCjarElement();
  });

  it('exports the expected custom element tag name and sanitizes policyUrl', () => {
    expect(CJAR_TAG_NAME).toBe('cjar-consent');
    expect(sanitizePolicyUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizePolicyUrl('//evil.example/phish')).toBeUndefined();
    expect(sanitizePolicyUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(sanitizePolicyUrl('https://example.com/privacy')).toBe('https://example.com/privacy');
    expect(sanitizePolicyUrl('/privacy')).toBe('/privacy');
  });

  it('renders banner when unconsented, hides after accept, and reopens via footer trigger', () => {
    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('lang', 'ja');
    el.setAttribute('storage', 'localStorage');
    el.setAttribute('gcm', 'true');
    el.setAttribute('policy-url', 'https://example.com/privacy');

    const jsonConfig = document.createElement('script');
    jsonConfig.type = 'application/json';
    jsonConfig.textContent = JSON.stringify({
      copy: { acceptAll: 'すべて許可する' },
    });
    el.append(jsonConfig);

    const footerBtn = document.createElement('button');
    footerBtn.type = 'button';
    footerBtn.setAttribute('data-cjar-open', '');
    footerBtn.textContent = 'Cookie設定';

    const onChange = vi.fn();
    el.addEventListener('cjar:change', onChange);

    document.body.append(el, footerBtn);

    const shadow = el.shadowRoot;
    expect(shadow).not.toBeNull();

    const banner = shadow?.querySelector<HTMLElement>('[part~="banner"]');
    expect(banner?.hidden).toBe(false);

    const acceptBtn = shadow?.querySelector<HTMLButtonElement>('[data-action="accept-all"]');
    expect(acceptBtn?.textContent).toBe('すべて許可する');
    acceptBtn?.click();

    expect(banner?.hidden).toBe(true);
    expect(el.hasConsent('analytics')).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    // Reopen preferences modal from footer button
    const dialog = shadow?.querySelector<HTMLDialogElement>('dialog');
    expect(dialog).not.toBeNull();
    footerBtn.click();
    expect(dialog?.open || dialog?.hasAttribute('open')).toBe(true);

    // Toggle analytics off and save
    const analyticsSwitch = shadow?.querySelector<HTMLInputElement>(
      'input[data-category-id="analytics"]',
    );
    expect(analyticsSwitch?.checked).toBe(true);
    if (analyticsSwitch) {
      analyticsSwitch.checked = false;
    }

    if (dialog) {
      dialog.returnValue = 'save';
      dialog.dispatchEvent(new Event('close'));
    }
    expect(el.hasConsent('analytics')).toBe(false);
    expect(el.hasConsent('necessary')).toBe(true);

    // Reset via global Cjar API re-shows the banner
    expect(typeof resetConsent).toBe('function');
    expect(typeof openPreferences).toBe('function');
    Cjar.resetConsent();
    expect(banner?.hidden).toBe(false);
    expect(el.getConsent()).toBeNull();

    // Accept again, then reset via declarative [data-cjar-reset] button
    el.acceptAll();
    expect(banner?.hidden).toBe(true);
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.setAttribute('data-cjar-reset', '');
    document.body.append(resetBtn);
    resetBtn.click();
    expect(banner?.hidden).toBe(false);
    expect(el.getConsent()).toBeNull();
  });

  it('normalizes and reflects auto / light-only / dark-only themes', () => {
    expect(resolveConfig({ theme: 'light-only' }).theme).toBe('light');
    expect(resolveConfig({ theme: 'only light' }).theme).toBe('light');
    expect(resolveConfig({ theme: 'dark-only' }).theme).toBe('dark');
    expect(resolveConfig({ theme: 'only dark' }).theme).toBe('dark');
    expect(resolveConfig().theme).toBe('auto');

    expect(CJAR_STYLES).toContain('color-scheme: only light;');
    expect(CJAR_STYLES).toContain('color-scheme: only dark;');

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    document.body.append(el);
    expect(el.getAttribute('theme')).toBe('auto');

    el.setTheme('light-only');
    expect(el.getAttribute('theme')).toBe('light');

    el.setTheme('dark-only');
    expect(el.getAttribute('theme')).toBe('dark');

    el.setTheme('auto');
    expect(el.getAttribute('theme')).toBe('auto');
  });

  it('dispatches lifecycle/change events and supports onChange / onCategory subscriptions', () => {
    const events: string[] = [];
    const onEvent = (name: string) => () => events.push(name);
    const readyListener = onEvent(CJAR_EVENTS.READY);
    const openListener = onEvent(CJAR_EVENTS.OPEN);
    const closeListener = onEvent(CJAR_EVENTS.CLOSE);
    const changeListener = onEvent(CJAR_EVENTS.CHANGE);
    const resetListener = onEvent(CJAR_EVENTS.RESET);
    const themeListener = onEvent(CJAR_EVENTS.THEME_CHANGE);

    window.addEventListener(CJAR_EVENTS.READY, readyListener);
    window.addEventListener(CJAR_EVENTS.OPEN, openListener);
    window.addEventListener(CJAR_EVENTS.CLOSE, closeListener);
    window.addEventListener(CJAR_EVENTS.CHANGE, changeListener);
    window.addEventListener(CJAR_EVENTS.RESET, resetListener);
    window.addEventListener(CJAR_EVENTS.THEME_CHANGE, themeListener);

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    const onChangeSpy = vi.fn();
    const onAnalyticsSpy = vi.fn();
    const unsubChange = Cjar.onChange(onChangeSpy, { immediate: true });
    const unsubAnalytics = Cjar.onCategory('analytics', onAnalyticsSpy, {
      immediate: true,
    });

    // Immediate calls
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onAnalyticsSpy).toHaveBeenCalledTimes(1);
    expect(onAnalyticsSpy).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ source: 'init' }),
    );

    // Updating only marketing must NOT re-trigger analytics listener
    el.updateConsent({ marketing: true, analytics: false });
    expect(onChangeSpy).toHaveBeenCalledTimes(2);
    expect(onAnalyticsSpy).toHaveBeenCalledTimes(1);

    // Enabling analytics triggers analytics listener
    el.updateConsent({ marketing: true, analytics: true });
    expect(onAnalyticsSpy).toHaveBeenCalledTimes(2);
    expect(onAnalyticsSpy).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ changedCategories: ['analytics'] }),
    );

    // Open / close / theme-change / reset events
    el.openPreferences();
    el.closePreferences();
    el.setTheme('dark-only');
    el.resetConsent();

    expect(events).toContain(CJAR_EVENTS.READY);
    expect(events).toContain(CJAR_EVENTS.OPEN);
    expect(events).toContain(CJAR_EVENTS.CLOSE);
    expect(events).toContain(CJAR_EVENTS.CHANGE);
    expect(events).toContain(CJAR_EVENTS.THEME_CHANGE);
    expect(events).toContain(CJAR_EVENTS.RESET);

    // Unsubscribe stops further notifications
    unsubChange();
    unsubAnalytics();
    el.acceptAll();
    expect(onChangeSpy).toHaveBeenCalledTimes(4);

    window.removeEventListener(CJAR_EVENTS.READY, readyListener);
    window.removeEventListener(CJAR_EVENTS.OPEN, openListener);
    window.removeEventListener(CJAR_EVENTS.CLOSE, closeListener);
    window.removeEventListener(CJAR_EVENTS.CHANGE, changeListener);
    window.removeEventListener(CJAR_EVENTS.RESET, resetListener);
    window.removeEventListener(CJAR_EVENTS.THEME_CHANGE, themeListener);
  });

  it('switches language at runtime via setLang() and lang attribute', () => {
    const langEvents: string[] = [];
    const listener = (event: Event) => {
      const custom = event as CustomEvent<{ lang: string }>;
      langEvents.push(custom.detail.lang);
    };
    window.addEventListener(CJAR_EVENTS.LANG_CHANGE, listener);

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('lang', 'ja');
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    expect(el.shadowRoot?.querySelector('#cjar-banner-title')?.textContent).toBe(
      'Cookie の利用について',
    );

    Cjar.setLang('en');
    expect(el.getAttribute('lang')).toBe('en');
    expect(el.shadowRoot?.querySelector('#cjar-banner-title')?.textContent).toBe(
      'Cookie preferences',
    );
    expect(el.shadowRoot?.querySelector('#cjar-modal-title')?.textContent).toBe(
      'Manage cookie preferences',
    );
    expect(el.shadowRoot?.querySelector('[part~="category"] label')?.textContent).toBe(
      'Strictly necessary',
    );
    expect(langEvents).toEqual(['en']);

    el.setAttribute('lang', 'ja');
    expect(el.shadowRoot?.querySelector('#cjar-banner-title')?.textContent).toBe(
      'Cookie の利用について',
    );
    expect(langEvents).toEqual(['en', 'ja']);

    window.removeEventListener(CJAR_EVENTS.LANG_CHANGE, listener);
  });

  it('switches skin at runtime via setSkin() and skin attribute', () => {
    const skinEvents: string[] = [];
    const listener = (event: Event) => {
      const custom = event as CustomEvent<{ skin: string }>;
      skinEvents.push(custom.detail.skin);
    };
    window.addEventListener(CJAR_EVENTS.SKIN_CHANGE, listener);

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    expect(el.getAttribute('skin')).toBe('minimal');

    Cjar.setSkin('soft');
    expect(el.getAttribute('skin')).toBe('soft');
    expect(skinEvents).toEqual(['soft']);

    Cjar.setSkin('glass');
    expect(el.getAttribute('skin')).toBe('glass');
    expect(skinEvents).toEqual(['soft', 'glass']);

    el.setAttribute('skin', 'minimal');
    expect(el.getAttribute('skin')).toBe('minimal');
    expect(skinEvents).toEqual(['soft', 'glass', 'minimal']);

    window.removeEventListener(CJAR_EVENTS.SKIN_CHANGE, listener);
  });

  it('uses h2 for modal title and restores focus on close even when banner hides', () => {
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.setAttribute('data-cjar-open', '');
    openBtn.textContent = 'Preferences';
    document.body.append(openBtn);

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    expect(el.shadowRoot?.querySelector('#cjar-modal-title')?.tagName).toBe('H2');

    openBtn.focus();
    el.openPreferences();
    el.closePreferences();
    expect(document.activeElement).toBe(openBtn);

    const customizeBtn = el.shadowRoot?.querySelector<HTMLButtonElement>(
      '[data-action="customize"]',
    );
    expect(customizeBtn).not.toBeNull();
    customizeBtn?.focus();
    el.openPreferences();
    const dialog = el.shadowRoot?.querySelector<HTMLDialogElement>('dialog');
    if (dialog) {
      dialog.returnValue = 'accept';
      dialog.dispatchEvent(new Event('close'));
    }
    expect(document.activeElement).toBe(openBtn);
  });

  it('switches palette at runtime via setPalette() and palette attribute', () => {
    const paletteEvents: string[] = [];
    const listener = (event: Event) => {
      const custom = event as CustomEvent<{ palette: string }>;
      paletteEvents.push(custom.detail.palette);
    };
    window.addEventListener(CJAR_EVENTS.PALETTE_CHANGE, listener);

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    expect(el.getAttribute('palette')).toBe('navy');

    Cjar.setPalette('green');
    expect(el.getAttribute('palette')).toBe('green');
    expect(paletteEvents).toEqual(['green']);

    el.setAttribute('palette', 'neutral');
    expect(el.getAttribute('palette')).toBe('neutral');
    expect(paletteEvents).toEqual(['green', 'neutral']);

    window.removeEventListener(CJAR_EVENTS.PALETTE_CHANGE, listener);
  });

  it('opens policy link in a new tab by default and supports _self opt-out', () => {
    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('lang', 'ja');
    el.setAttribute('policy-url', '/privacy');
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    const policyLink = el.shadowRoot?.querySelector<HTMLAnchorElement>('#cjar-policy-link');
    expect(policyLink?.getAttribute('target')).toBe('_blank');
    expect(policyLink?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(policyLink?.querySelector('.visually-hidden')?.textContent).toBe(
      '（新しいタブで開きます）',
    );
    expect(policyLink?.querySelector('svg[aria-hidden="true"]')).not.toBeNull();

    Cjar.setLang('en');
    expect(policyLink?.querySelector('.visually-hidden')?.textContent).toBe(
      ' (opens in a new tab)',
    );

    el.setAttribute('policy-target', '_self');
    expect(policyLink?.hasAttribute('target')).toBe(false);
    expect(policyLink?.hasAttribute('rel')).toBe(false);
    expect(policyLink?.querySelector('.visually-hidden')).toBeNull();
    expect(policyLink?.querySelector('svg')).toBeNull();
    expect(policyLink?.textContent).toBe('Privacy policy');
  });

  it('supports named slots for banner, modal, and category descriptions', () => {
    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('storage', 'localStorage');

    const bannerOverride = document.createElement('p');
    bannerOverride.slot = 'banner-description';
    bannerOverride.textContent = 'Custom banner description';

    const modalOverride = document.createElement('p');
    modalOverride.slot = 'modal-description';
    modalOverride.textContent = 'Custom modal description';

    const analyticsOverride = document.createElement('p');
    analyticsOverride.slot = 'category-description-analytics';
    analyticsOverride.textContent = 'Custom GA4 description';

    el.append(bannerOverride, modalOverride, analyticsOverride);
    document.body.append(el);

    const bannerSlot = el.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="banner-description"]',
    );
    const modalSlot = el.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="modal-description"]',
    );
    const analyticsSlot = el.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="category-description-analytics"]',
    );
    const marketingSlot = el.shadowRoot?.querySelector<HTMLSlotElement>(
      'slot[name="category-description-marketing"]',
    );

    expect(bannerSlot?.assignedElements()).toEqual([bannerOverride]);
    expect(modalSlot?.assignedElements()).toEqual([modalOverride]);
    expect(analyticsSlot?.assignedElements()).toEqual([analyticsOverride]);
    expect(marketingSlot?.assignedElements()).toEqual([]);
    expect(marketingSlot?.querySelector('p')?.textContent).toBeTruthy();

    el.setAttribute('policy-url', '/cookies');
    el.setAttribute('policy-label', 'Cookie ポリシー');
    const policyLink = el.shadowRoot?.querySelector<HTMLAnchorElement>('#cjar-policy-link');
    const labelSlot = policyLink?.querySelector<HTMLSlotElement>('slot[name="policy-label"]');
    expect(labelSlot?.querySelector('span')?.textContent).toBe('Cookie ポリシー');
    expect(policyLink?.getAttribute('target')).toBe('_blank');

    const customPolicyLabel = document.createElement('span');
    customPolicyLabel.slot = 'policy-label';
    customPolicyLabel.textContent = '外部送信ポリシー';
    el.append(customPolicyLabel);
    expect(labelSlot?.assignedElements()).toEqual([customPolicyLabel]);
  });

  it('reserves bottom padding on document.body only when reserve-space is enabled', () => {
    document.body.style.paddingBottom = '12px';

    const el = document.createElement(CJAR_TAG_NAME) as CjarElement;
    el.setAttribute('storage', 'localStorage');
    document.body.append(el);

    const banner = el.shadowRoot?.querySelector<HTMLElement>('[part~="banner"]');
    if (banner) {
      vi.spyOn(banner, 'getBoundingClientRect').mockReturnValue({
        top: window.innerHeight - 90,
        bottom: window.innerHeight,
        left: 0,
        right: 1200,
        width: 1200,
        height: 90,
        x: 0,
        y: window.innerHeight - 90,
        toJSON: () => ({}),
      });
    }

    // Disabled by default: body padding remains untouched
    expect(document.body.style.paddingBottom).toBe('12px');

    // Enabling reserve-space reserves banner height + original padding
    el.setAttribute('reserve-space', 'true');
    expect(document.body.style.paddingBottom).toBe('102px');
    expect(document.documentElement.style.getPropertyValue('--cjar-banner-height')).toBe('90px');

    // Accepting restores original padding
    el.acceptAll();
    expect(document.body.style.paddingBottom).toBe('12px');
    expect(document.documentElement.style.getPropertyValue('--cjar-banner-height')).toBe('');
  });
});
