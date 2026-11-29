import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { ScriptGateController } from '../script-gate';

describe('ScriptGateController', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('activates gated inline and module scripts once when consented', () => {
    const inline = document.createElement('script');
    inline.type = 'text/plain';
    inline.dataset['cookieCategory'] = 'analytics';
    inline.textContent = 'window.__analyticsRan = (window.__analyticsRan || 0) + 1;';

    const mod = document.createElement('script');
    mod.type = 'text/plain';
    mod.dataset['cookieCategory'] = 'marketing';
    mod.dataset['cookieType'] = 'module';
    mod.setAttribute('src', 'https://example.com/pixel.js');

    document.body.append(inline, mod);

    const controller = new ScriptGateController();
    controller.applyConsent({ analytics: true, marketing: false });

    const scripts = document.querySelectorAll('script');
    expect(scripts).toHaveLength(2);
    const activatedInline = scripts[0];
    expect(activatedInline).not.toBe(inline);
    expect(inline.isConnected).toBe(false);
    expect(activatedInline?.type).toBe('text/javascript');
    expect(activatedInline?.dataset['cookieActivated']).toBe('true');
    expect(activatedInline?.textContent).toContain('window.__analyticsRan');

    // Marketing script remains blocked.
    expect(scripts[1]?.type).toBe('text/plain');

    // Re-applying consent must not replace an already activated script node.
    controller.applyConsent({ analytics: true, marketing: true });
    const updatedScripts = document.querySelectorAll('script');
    expect(updatedScripts[0]).toBe(activatedInline);
    expect(updatedScripts[1]?.type).toBe('module');
    expect(updatedScripts[1]?.getAttribute('src')).toBe('https://example.com/pixel.js');
  });

  it('activates and revokes gated iframes', () => {
    const iframe = document.createElement('iframe');
    iframe.dataset['cookieCategory'] = 'marketing';
    iframe.dataset['cookieSrc'] = 'https://example.com/embed';
    document.body.append(iframe);

    const controller = new ScriptGateController();
    controller.applyConsent({ marketing: true });
    expect(iframe.getAttribute('src')).toBe('https://example.com/embed');

    controller.applyConsent({ marketing: false });
    expect(iframe.getAttribute('src')).toBe('about:blank');
  });

  it('activates dynamically added scripts via MutationObserver', async () => {
    const controller = new ScriptGateController();
    controller.startObserving(() => ({ analytics: true }));

    const dynamicScript = document.createElement('script');
    dynamicScript.type = 'text/plain';
    dynamicScript.dataset['cookieCategory'] = 'analytics';
    dynamicScript.setAttribute('src', 'https://example.com/gtag.js');
    document.body.append(dynamicScript);

    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const activated = document.querySelector('script[data-cookie-category="analytics"]');
    expect(activated?.getAttribute('type')).toBe('text/javascript');
    expect(activated?.getAttribute('src')).toBe('https://example.com/gtag.js');
    controller.stopObserving();
  });

  it('blocks unsafe URLs, strips event handlers, enforces type allowlist, and propagates CSP nonce', () => {
    const unsafeScript = document.createElement('script');
    unsafeScript.type = 'text/plain';
    unsafeScript.dataset['cookieCategory'] = 'analytics';
    unsafeScript.setAttribute('src', 'javascript:alert(1)');

    const unsafeIframe = document.createElement('iframe');
    unsafeIframe.dataset['cookieCategory'] = 'marketing';
    unsafeIframe.dataset['cookieSrc'] = 'data:text/html,<script>alert(1)</script>';

    const protoIframe = document.createElement('iframe');
    protoIframe.dataset['cookieCategory'] = 'marketing';
    protoIframe.dataset['cookieSrc'] = '//evil.example/embed';

    const hardenedScript = document.createElement('script');
    hardenedScript.type = 'text/plain';
    hardenedScript.dataset['cookieCategory'] = 'analytics';
    hardenedScript.dataset['cookieType'] = 'application/ecmascript';
    hardenedScript.setAttribute('onload', 'alert(1)');
    hardenedScript.setAttribute('onerror', 'alert(2)');
    hardenedScript.nonce = 'csp-nonce-123';
    hardenedScript.textContent = 'console.log("ok");';

    document.body.append(unsafeScript, unsafeIframe, protoIframe, hardenedScript);

    const controller = new ScriptGateController();
    controller.applyConsent({ analytics: true, marketing: true });

    // Unsafe script & iframes remain unactivated
    expect(unsafeScript.type).toBe('text/plain');
    expect(unsafeIframe.getAttribute('src')).toBeNull();
    expect(protoIframe.getAttribute('src')).toBeNull();

    // Hardened script falls back to text/javascript, strips on* handlers, and keeps nonce
    const activated = document.querySelectorAll('script')[1];
    expect(activated?.type).toBe('text/javascript');
    expect(activated?.hasAttribute('onload')).toBe(false);
    expect(activated?.hasAttribute('onerror')).toBe(false);
    expect(activated?.nonce || activated?.getAttribute('nonce')).toBe('csp-nonce-123');
  });
});
