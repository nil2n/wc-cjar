import { sanitizeUrl } from './defaults';

const ALLOWED_SCRIPT_TYPES = new Set(['text/javascript', 'module']);
const ALLOWED_SCRIPT_ATTRIBUTES = new Set([
  'src',
  'async',
  'defer',
  'id',
  'crossorigin',
  'integrity',
  'referrerpolicy',
  'nomodule',
  'fetchpriority',
]);

export class ScriptGateController {
  private observer: MutationObserver | null = null;
  private getCategories: (() => Record<string, boolean>) | null = null;

  applyConsent(categories: Record<string, boolean>): void {
    if (typeof document === 'undefined') {
      return;
    }
    this.activateScripts(categories);
    this.syncIframes(categories);
  }

  startObserving(getCategories: () => Record<string, boolean>): void {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }
    this.getCategories = getCategories;
    if (this.observer) {
      return;
    }

    this.observer = new MutationObserver((mutations) => {
      if (!this.getCategories) {
        return;
      }
      const hasAddedElements = mutations.some((mutation) => mutation.addedNodes.length > 0);
      if (hasAddedElements) {
        this.applyConsent(this.getCategories());
      }
    });

    const target = document.documentElement ?? document.body;
    if (target) {
      this.observer.observe(target, { childList: true, subtree: true });
    }
  }

  stopObserving(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.getCategories = null;
  }

  private activateScripts(categories: Record<string, boolean>): void {
    const gatedScripts = document.querySelectorAll<HTMLScriptElement>(
      'script[type="text/plain"][data-cookie-category]',
    );

    for (const placeholder of gatedScripts) {
      if (placeholder.dataset['cookieActivated'] === 'true') {
        continue;
      }
      const category = placeholder.dataset['cookieCategory'];
      if (!category || !categories[category]) {
        continue;
      }

      const rawSrc = placeholder.getAttribute('src');
      if (rawSrc !== null) {
        const safeSrc = sanitizeUrl(rawSrc);
        if (!safeSrc) {
          continue;
        }
      }

      placeholder.dataset['cookieActivated'] = 'true';

      const executable = document.createElement('script');
      for (const attr of Array.from(placeholder.attributes)) {
        const attrName = attr.name.toLowerCase();
        if (attrName === 'src') {
          const safeSrc = sanitizeUrl(attr.value);
          if (safeSrc) {
            executable.setAttribute('src', safeSrc);
          }
          continue;
        }
        if (ALLOWED_SCRIPT_ATTRIBUTES.has(attrName) || attrName.startsWith('data-')) {
          executable.setAttribute(attr.name, attr.value);
        }
      }

      const nonce = placeholder.nonce || placeholder.getAttribute('nonce');
      if (nonce) {
        executable.nonce = nonce;
      }

      const requestedType = placeholder.dataset['cookieType']?.trim();
      executable.type =
        requestedType && ALLOWED_SCRIPT_TYPES.has(requestedType)
          ? requestedType
          : 'text/javascript';
      executable.dataset['cookieActivated'] = 'true';

      if (rawSrc === null && placeholder.textContent) {
        executable.textContent = placeholder.textContent;
      }

      placeholder.replaceWith(executable);
    }
  }

  private syncIframes(categories: Record<string, boolean>): void {
    const gatedIframes = document.querySelectorAll<HTMLIFrameElement>(
      'iframe[data-cookie-category][data-cookie-src]',
    );

    for (const iframe of gatedIframes) {
      const category = iframe.dataset['cookieCategory'];
      const targetSrc = iframe.dataset['cookieSrc'];
      if (!category || !targetSrc) {
        continue;
      }

      const safeSrc = sanitizeUrl(targetSrc);
      if (!safeSrc) {
        continue;
      }

      const isConsented = Boolean(categories[category]);
      const isActive = iframe.dataset['cookieActivated'] === 'true';

      if (isConsented && !isActive) {
        iframe.dataset['cookieActivated'] = 'true';
        iframe.setAttribute('src', safeSrc);
      } else if (!isConsented && isActive) {
        delete iframe.dataset['cookieActivated'];
        iframe.setAttribute('src', 'about:blank');
      }
    }
  }
}
