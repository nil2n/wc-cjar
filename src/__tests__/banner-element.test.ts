import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  CJAR_BANNER_TAG_NAME,
  CJAR_EVENTS,
  Cjar,
  CjarBannerElement,
  closeBanner,
  closePreferences,
  defineCjarBannerElement,
  openBanner,
  openPreferences,
} from '../banner';
import { CJAR_TAG_NAME, CjarElement, defineCjarElement } from '../index';
import { CJAR_BANNER_STYLES } from '../styles-banner';

describe('CjarBannerElement', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0]?.trim();
      if (name) {
        document.cookie = `${name}=; path=/; max-age=0`;
      }
    }
    defineCjarBannerElement();
    defineCjarElement();
  });

  it('exports the expected custom element tag name and omits modal/customize UI', () => {
    expect(CJAR_BANNER_TAG_NAME).toBe('cjar-banner');
    expect(CJAR_BANNER_STYLES).not.toContain('dialog[part~=');

    const el = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
    document.body.append(el);

    const shadow = el.shadowRoot;
    expect(shadow).not.toBeNull();
    expect(shadow?.querySelector('dialog')).toBeNull();
    expect(shadow?.querySelector('[data-action="customize"]')).toBeNull();

    const buttons = shadow?.querySelectorAll('button');
    expect(buttons?.length).toBe(2);
    expect(shadow?.querySelector('[data-action="reject-all"]')).not.toBeNull();
    expect(shadow?.querySelector('[data-action="accept-all"]')).not.toBeNull();
  });

  it('handles accept/reject flows and restores banner from footer without clearing consent', () => {
    const el = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
    el.setAttribute('lang', 'ja');
    el.setAttribute('storage', 'localStorage');
    el.setAttribute('gcm', 'true');
    el.setAttribute('policy-url', 'https://example.com/privacy');

    const footerBtn = document.createElement('button');
    footerBtn.type = 'button';
    footerBtn.setAttribute('data-cjar-open', '');
    footerBtn.textContent = 'Cookie設定';

    const onChange = vi.fn();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    el.addEventListener(CJAR_EVENTS.CHANGE, onChange);
    el.addEventListener(CJAR_EVENTS.OPEN, onOpen);
    el.addEventListener(CJAR_EVENTS.CLOSE, onClose);

    document.body.append(el, footerBtn);

    const shadow = el.shadowRoot;
    const banner = shadow?.querySelector<HTMLElement>('[part~="banner"]');
    expect(banner?.hidden).toBe(false);
    expect(shadow?.querySelector('[data-action="reject-all"]')?.textContent).toBe('拒否する');
    expect(shadow?.querySelector('[data-action="accept-all"]')?.textContent).toBe('同意する');

    // First-time unconsented visitor cannot dismiss with Escape without choosing Accept or Reject
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(banner?.hidden).toBe(false);
    expect(onClose).not.toHaveBeenCalled();

    // Accept all
    shadow?.querySelector<HTMLButtonElement>('[data-action="accept-all"]')?.click();
    expect(banner?.hidden).toBe(true);
    expect(el.hasConsent('analytics')).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    // Reopen banner from footer trigger without clearing saved consent
    footerBtn.focus();
    footerBtn.click();
    expect(banner?.hidden).toBe(false);
    expect(el.getConsent()).not.toBeNull();
    expect(el.hasConsent('analytics')).toBe(true);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(shadow?.activeElement).toBe(banner);

    // Dismissing with Escape hides banner without changing consent and restores focus
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(banner?.hidden).toBe(true);
    expect(el.hasConsent('analytics')).toBe(true);
    expect(onClose).toHaveBeenLastCalledWith(
      expect.objectContaining({ detail: { reason: 'dismiss' } }),
    );
    expect(document.activeElement).toBe(footerBtn);

    // Reopen again and choose Reject All
    footerBtn.click();
    expect(banner?.hidden).toBe(false);
    shadow?.querySelector<HTMLButtonElement>('[data-action="reject-all"]')?.click();
    expect(banner?.hidden).toBe(true);
    expect(el.hasConsent('analytics')).toBe(false);
    expect(el.hasConsent('necessary')).toBe(true);
    expect(onClose).toHaveBeenLastCalledWith(
      expect.objectContaining({ detail: { reason: 'reject' } }),
    );
    expect(document.activeElement).toBe(footerBtn);
  });

  it('supports [data-cjar-reset] and programmatic openBanner/closeBanner aliases', () => {
    const el = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
    el.setAttribute('storage', 'localStorage');

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.setAttribute('data-cjar-reset', '');

    document.body.append(el, resetBtn);
    const banner = el.shadowRoot?.querySelector<HTMLElement>('[part~="banner"]');

    el.acceptAll();
    expect(banner?.hidden).toBe(true);
    expect(el.getConsent()).not.toBeNull();

    // Programmatic open/close APIs & aliases
    openBanner();
    expect(banner?.hidden).toBe(false);
    closeBanner();
    expect(banner?.hidden).toBe(true);

    openPreferences();
    expect(banner?.hidden).toBe(false);
    closePreferences();
    expect(banner?.hidden).toBe(true);

    Cjar.openBanner();
    expect(banner?.hidden).toBe(false);
    Cjar.closeBanner();
    expect(banner?.hidden).toBe(true);

    // Declarative [data-cjar-reset] clears consent and re-shows banner
    resetBtn.click();
    expect(banner?.hidden).toBe(false);
    expect(el.getConsent()).toBeNull();
  });

  it('shares compatible consent storage format with <cjar-consent>', () => {
    const bannerEl = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
    bannerEl.setAttribute('storage', 'localStorage');
    document.body.append(bannerEl);

    bannerEl.acceptAll();
    const savedFromBanner = bannerEl.getConsent();
    expect(savedFromBanner).not.toBeNull();

    bannerEl.remove();

    const fullEl = document.createElement(CJAR_TAG_NAME) as CjarElement;
    fullEl.setAttribute('storage', 'localStorage');
    document.body.append(fullEl);

    expect(fullEl.getConsent()).toEqual(savedFromBanner);
    expect(fullEl.hasConsent('analytics')).toBe(true);
    expect(fullEl.shadowRoot?.querySelector<HTMLElement>('[part~="banner"]')?.hidden).toBe(true);
  });

  it('reflects theme, skin, palette, position, and lang attributes and supports banner slots', () => {
    const el = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
    el.setAttribute('lang', 'en');
    el.setAttribute('theme', 'dark-only');
    el.setAttribute('skin', 'soft');
    el.setAttribute('palette', 'green');
    el.setAttribute('position', 'bottom-right');

    const desc = document.createElement('p');
    desc.slot = 'banner-description';
    desc.textContent = 'Custom compact notice';
    el.append(desc);

    document.body.append(el);

    expect(el.getAttribute('lang')).toBe('en');
    expect(el.getAttribute('theme')).toBe('dark');
    expect(el.getAttribute('skin')).toBe('soft');
    expect(el.getAttribute('palette')).toBe('green');
    expect(el.getAttribute('position')).toBe('bottom-right');
    expect(el.shadowRoot?.querySelector('[data-action="reject-all"]')?.textContent).toBe('Reject');
    expect(el.shadowRoot?.querySelector('[data-action="accept-all"]')?.textContent).toBe('Accept');

    const slot = el.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="banner-description"]');
    expect(slot?.assignedElements()).toEqual([desc]);
  });

  it('reserves bottom padding on document.body while visible when reserve-space is enabled', () => {
    document.body.style.paddingBottom = '20px';

    const el = document.createElement(CJAR_BANNER_TAG_NAME) as CjarBannerElement;
    el.setAttribute('storage', 'localStorage');
    el.setAttribute('reserve-space', 'true');
    document.body.append(el);

    const banner = el.shadowRoot?.querySelector<HTMLElement>('[part~="banner"]');
    expect(banner).not.toBeNull();
    if (banner) {
      vi.spyOn(banner, 'getBoundingClientRect').mockReturnValue({
        top: window.innerHeight - 80,
        bottom: window.innerHeight,
        left: 0,
        right: 1200,
        width: 1200,
        height: 80,
        x: 0,
        y: window.innerHeight - 80,
        toJSON: () => ({}),
      });
    }

    el.setPosition('bottom');
    expect(document.body.style.paddingBottom).toBe('100px');
    expect(document.documentElement.style.getPropertyValue('--cjar-banner-height')).toBe('80px');

    // Accepting hides banner and restores original body padding
    el.acceptAll();
    expect(document.body.style.paddingBottom).toBe('20px');
    expect(document.documentElement.style.getPropertyValue('--cjar-banner-height')).toBe('');

    // Reopening from footer reserves space again, and Escape restores it
    el.openBanner();
    expect(document.body.style.paddingBottom).toBe('100px');
    el.closeBanner('dismiss');
    expect(document.body.style.paddingBottom).toBe('20px');

    // Disconnecting while open also restores body padding
    el.openBanner();
    expect(document.body.style.paddingBottom).toBe('100px');
    el.remove();
    expect(document.body.style.paddingBottom).toBe('20px');
  });
});
