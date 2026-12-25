import { CJAR_BANNER_BASE_RULES } from './styles-banner';

const CJAR_MODAL_RULES = `
  :host {
    --_cjar-backdrop: var(--cjar-backdrop, rgba(0, 0, 0, 0.48));
  }

  :host([theme='light']) dialog[part~='modal'] {
    color-scheme: only light;
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    accent-color: var(--_cjar-accent);
  }

  :host([theme='dark']) dialog[part~='modal'] {
    color-scheme: only dark;
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    accent-color: var(--_cjar-accent);
  }

  :host([position='bottom-right']) dialog[part~='modal'] {
    margin: auto 16px 16px auto;
    width: min(420px, calc(100vw - 32px));
    transform-origin: bottom right;
  }

  :host([position='bottom-left']) dialog[part~='modal'] {
    margin: auto auto 16px 16px;
    width: min(420px, calc(100vw - 32px));
    transform-origin: bottom left;
  }

  .modal-desc p,
  .category-desc p {
    margin: 0;
  }

  .modal-desc ::slotted(*),
  .category-desc ::slotted(*) {
    margin: 0;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
  }

  .modal-desc ::slotted(a),
  .category-desc ::slotted(a) {
    color: var(--_cjar-link);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  [part~='close']:focus-visible {
    outline: 2px solid var(--_cjar-focus);
    outline-offset: 2px;
  }

  dialog[part~='modal'] {
    padding: 0;
    margin: auto;
    width: min(640px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px);
    border: 1px solid var(--_cjar-border);
    border-radius: var(--_cjar-radius);
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    accent-color: var(--_cjar-accent);
  }

  dialog[part~='modal'][open] {
    display: flex;
    flex-direction: column;
  }

  dialog[part~='modal']:modal {
    overscroll-behavior: contain;
  }

  dialog[part~='modal']::backdrop {
    overflow: hidden;
    overscroll-behavior: contain;
    background: var(--_cjar-backdrop);
  }

  dialog[part~='modal'] > header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    border-bottom: 1px solid var(--_cjar-border);
  }

  dialog[part~='modal'] > header h2 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.35;
  }

  [part~='close'] {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: var(--_cjar-radius);
    background: transparent;
    color: var(--_cjar-fg);
    cursor: pointer;
  }

  [part~='close'] svg {
    display: block;
    width: 18px;
    height: 18px;
  }

  [part~='close']:hover {
    background: var(--_cjar-surface);
  }

  .modal-body {
    padding: 16px 20px;
    overflow-y: auto;
  }

  .modal-desc {
    margin: 0 0 16px;
    font-size: 0.875rem;
    line-height: 1.55;
    color: var(--_cjar-muted);
    text-wrap: pretty;
  }

  .categories {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
    border-top: 1px solid var(--_cjar-border);
    border-bottom: 1px solid var(--_cjar-border);
  }

  [part~='category'] {
    border: 0;
    border-top: 1px solid var(--_cjar-border);
    border-radius: 0;
    padding: 14px 0;
    background: transparent;
  }

  [part~='category']:first-child {
    border-top: 0;
  }

  .category-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  [part~='category'] label {
    font-weight: 600;
    font-size: 0.9375rem;
    cursor: pointer;
  }

  [part~='category'][data-required='true'] [part~='category'] label {
    cursor: default;
  }

  .category-control {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .category-badge {
    font-size: 0.75rem;
    color: var(--_cjar-muted);
    font-weight: 500;
    white-space: nowrap;
  }

  .category-desc {
    margin: 6px 0 0;
    font-size: 0.8125rem;
    line-height: 1.55;
    color: var(--_cjar-muted);
    text-wrap: pretty;
  }

  input[type='checkbox'][switch] {
    accent-color: var(--_cjar-accent);
    margin: 0;
    cursor: pointer;
    flex-shrink: 0;
  }

  input[type='checkbox'][switch]:focus-visible {
    outline: 2px solid var(--_cjar-focus);
    outline-offset: 2px;
  }

  input[type='checkbox'][switch].switch-fallback {
    appearance: none;
    position: relative;
    width: 42px;
    height: 24px;
    border-radius: 999px;
    border: 1px solid var(--_cjar-control-border);
    background: var(--_cjar-bg);
    vertical-align: middle;
    transition: background-color 140ms ease, border-color 140ms ease;
  }

  input[type='checkbox'][switch].switch-fallback::before {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--_cjar-muted);
    transition: transform 140ms ease, background-color 140ms ease;
  }

  input[type='checkbox'][switch].switch-fallback:checked {
    background: var(--_cjar-accent);
    border-color: var(--_cjar-accent);
  }

  input[type='checkbox'][switch].switch-fallback:checked::before {
    transform: translateX(18px);
    background: var(--_cjar-accent-fg);
  }

  input[type='checkbox'][switch]:disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }

  dialog[part~='modal'] > form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 14px 20px;
    border-top: 1px solid var(--_cjar-border);
  }

  @media (max-width: 560px) {
    :host([position='bottom-left']) dialog[part~='modal'],
    :host([position='bottom-right']) dialog[part~='modal'] {
      margin: auto 12px 12px;
      width: calc(100vw - 24px);
    }

    dialog[part~='modal'] > form {
      width: 100%;
    }

    dialog[part~='modal'] > form [part~='button'] {
      flex: 1 1 auto;
    }
  }

  :host([skin='soft']) dialog[part~='modal'] {
    border-radius: calc(var(--_cjar-radius) + 2px);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.16);
  }

  :host([skin='soft']) [part~='close'] {
    border-color: var(--_cjar-control-border);
    border-radius: calc(var(--_cjar-radius) - 2px);
  }

  :host([skin='soft']) .categories {
    gap: 10px;
    border-top: 0;
    border-bottom: 0;
  }

  :host([skin='soft']) [part~='category'] {
    border: 1px solid var(--_cjar-border);
    border-radius: calc(var(--_cjar-radius) - 2px);
    padding: 13px 16px;
    background: var(--_cjar-surface);
  }

  :host([skin='soft']) [part~='category']:first-child {
    border-top: 1px solid var(--_cjar-border);
  }

  :host([skin='glass']) dialog[part~='modal'] {
    border-radius: calc(var(--_cjar-radius) + 2px);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.2);
  }

  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) and
    (background: color-mix(in srgb, white 50%, transparent)) {
    :host([skin='glass']) {
      --_cjar-glass-modal-alpha: 66%;
    }

    @media (prefers-color-scheme: dark) {
      :host([skin='glass']:not([theme='light'])) {
        --_cjar-glass-modal-alpha: 82%;
      }
    }

    :host([skin='glass'][theme='dark']) {
      --_cjar-glass-modal-alpha: 82%;
    }

    :host([skin='glass']) dialog[part~='modal'] {
      --_cjar-muted: var(
        --cjar-muted,
        color-mix(in srgb, var(--_cjar-fg) 90%, var(--_cjar-bg))
      );
      background:
        linear-gradient(
          135deg,
          var(--_cjar-glass-sheen-top),
          transparent 55%,
          var(--_cjar-glass-sheen-bottom)
        ),
        color-mix(in srgb, var(--_cjar-bg) var(--_cjar-glass-modal-alpha), transparent);
      -webkit-backdrop-filter: blur(16px) saturate(180%);
      backdrop-filter: blur(16px) saturate(180%);
      border-color: color-mix(in srgb, var(--_cjar-fg) 16%, transparent);
      box-shadow:
        inset 0 1px 0 var(--_cjar-glass-highlight),
        inset 0 -1px 0 color-mix(in srgb, black 10%, transparent),
        0 24px 56px rgba(0, 0, 0, 0.28);
    }

    :host([skin='glass']) [part~='category'] {
      background: color-mix(
        in srgb,
        var(--_cjar-surface) var(--_cjar-glass-control-alpha),
        transparent
      );
      border-color: color-mix(in srgb, var(--_cjar-fg) 14%, transparent);
    }
  }

  :host([skin='glass']) [part~='close'] {
    border-color: var(--_cjar-control-border);
    border-radius: calc(var(--_cjar-radius) - 4px);
  }

  :host([skin='glass']) .categories {
    gap: 10px;
    border-top: 0;
    border-bottom: 0;
  }

  :host([skin='glass']) [part~='category'] {
    border: 1px solid var(--_cjar-border);
    border-radius: calc(var(--_cjar-radius) - 4px);
    padding: 13px 16px;
  }

  :host([skin='glass']) [part~='category']:first-child {
    border-top: 1px solid var(--_cjar-border);
  }

  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    :host([skin='glass']) dialog[part~='modal'] {
      --_cjar-muted: var(--cjar-muted, var(--_cjar-muted-resolved));
      --_cjar-link: var(--cjar-link, var(--_cjar-accent));
      background: var(--_cjar-bg);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    input[type='checkbox'][switch].switch-fallback,
    input[type='checkbox'][switch].switch-fallback::before {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    dialog[part~='modal'] {
      border: 1px solid CanvasText;
      background: Canvas;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    [part~='close'] {
      border: 1px solid ButtonText;
    }

    input[type='checkbox'][switch].switch-fallback {
      border-color: ButtonText;
      background: Canvas;
    }

    input[type='checkbox'][switch].switch-fallback::before {
      background: ButtonText;
    }

    input[type='checkbox'][switch].switch-fallback:checked {
      background: Highlight;
      border-color: Highlight;
    }

    input[type='checkbox'][switch].switch-fallback:checked::before {
      background: HighlightText;
    }
  }
`;

export const CJAR_STYLES = `
@layer base, theme;

@layer base {
${CJAR_BANNER_BASE_RULES}
${CJAR_MODAL_RULES}
}
`;

let cachedSheet: CSSStyleSheet | null | undefined;

export function getStyleSheet(): CSSStyleSheet | null {
  if (cachedSheet !== undefined) {
    return cachedSheet;
  }
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    typeof CSSStyleSheet.prototype.replaceSync === 'function'
  ) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CJAR_STYLES);
      cachedSheet = sheet;
      return cachedSheet;
    } catch {
      cachedSheet = null;
      return null;
    }
  }
  cachedSheet = null;
  return null;
}
