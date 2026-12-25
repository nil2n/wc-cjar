export const CJAR_BANNER_BASE_RULES = `
  :host {
    display: block;
    color-scheme: light dark;
    font-family: var(
      --cjar-font-family,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      'Noto Sans JP',
      sans-serif
    );
    font-size: 14px;
    line-height: 1.5;

    --_cjar-bg-light: #ffffff;
    --_cjar-bg-dark: #111113;
    --_cjar-surface-light: #f5f6f8;
    --_cjar-surface-dark: #1c1c1f;
    --_cjar-fg-light: #18181b;
    --_cjar-fg-dark: #f4f4f5;
    --_cjar-muted-light: #52525b;
    --_cjar-muted-dark: #a1a1aa;
    --_cjar-border-light: #d4d4d8;
    --_cjar-border-dark: #3f3f46;
    --_cjar-control-border-light: #85858d;
    --_cjar-control-border-dark: #71717a;
    --_cjar-accent-light: #1b3a63;
    --_cjar-accent-dark: #769fd1;
    --_cjar-accent-fg-light: #ffffff;
    --_cjar-accent-fg-dark: #0b1422;
    --_cjar-focus-light: #1b3a63;
    --_cjar-focus-dark: #769fd1;

    --_cjar-bg-resolved: var(--_cjar-bg-light);
    --_cjar-surface-resolved: var(--_cjar-surface-light);
    --_cjar-fg-resolved: var(--_cjar-fg-light);
    --_cjar-muted-resolved: var(--_cjar-muted-light);
    --_cjar-border-resolved: var(--_cjar-border-light);
    --_cjar-control-border-resolved: var(--_cjar-control-border-light);
    --_cjar-accent-resolved: var(--_cjar-accent-light);
    --_cjar-accent-fg-resolved: var(--_cjar-accent-fg-light);
    --_cjar-focus-resolved: var(--_cjar-focus-light);

    --_cjar-bg: var(--cjar-bg, var(--_cjar-bg-resolved));
    --_cjar-surface: var(--cjar-surface, var(--_cjar-surface-resolved));
    --_cjar-fg: var(--cjar-fg, var(--_cjar-fg-resolved));
    --_cjar-muted: var(--cjar-muted, var(--_cjar-muted-resolved));
    --_cjar-border: var(--cjar-border, var(--_cjar-border-resolved));
    --_cjar-control-border: var(
      --cjar-control-border,
      var(--_cjar-control-border-resolved)
    );
    --_cjar-accent: var(--cjar-accent, var(--_cjar-accent-resolved));
    --_cjar-accent-fg: var(--cjar-accent-fg, var(--_cjar-accent-fg-resolved));
    --_cjar-link: var(--cjar-link, var(--_cjar-accent));
    --_cjar-focus: var(--cjar-focus, var(--_cjar-focus-resolved));
    --_cjar-radius: var(--cjar-radius, 2px);
  }

  @media (prefers-color-scheme: dark) {
    :host {
      --_cjar-bg-resolved: var(--_cjar-bg-dark);
      --_cjar-surface-resolved: var(--_cjar-surface-dark);
      --_cjar-fg-resolved: var(--_cjar-fg-dark);
      --_cjar-muted-resolved: var(--_cjar-muted-dark);
      --_cjar-border-resolved: var(--_cjar-border-dark);
      --_cjar-control-border-resolved: var(--_cjar-control-border-dark);
      --_cjar-accent-resolved: var(--_cjar-accent-dark);
      --_cjar-accent-fg-resolved: var(--_cjar-accent-fg-dark);
      --_cjar-focus-resolved: var(--_cjar-focus-dark);
    }
  }

  @supports (color: light-dark(white, black)) {
    :host {
      --_cjar-bg-resolved: light-dark(var(--_cjar-bg-light), var(--_cjar-bg-dark));
      --_cjar-surface-resolved: light-dark(
        var(--_cjar-surface-light),
        var(--_cjar-surface-dark)
      );
      --_cjar-fg-resolved: light-dark(var(--_cjar-fg-light), var(--_cjar-fg-dark));
      --_cjar-muted-resolved: light-dark(
        var(--_cjar-muted-light),
        var(--_cjar-muted-dark)
      );
      --_cjar-border-resolved: light-dark(
        var(--_cjar-border-light),
        var(--_cjar-border-dark)
      );
      --_cjar-control-border-resolved: light-dark(
        var(--_cjar-control-border-light),
        var(--_cjar-control-border-dark)
      );
      --_cjar-accent-resolved: light-dark(
        var(--_cjar-accent-light),
        var(--_cjar-accent-dark)
      );
      --_cjar-accent-fg-resolved: light-dark(
        var(--_cjar-accent-fg-light),
        var(--_cjar-accent-fg-dark)
      );
      --_cjar-focus-resolved: light-dark(
        var(--_cjar-focus-light),
        var(--_cjar-focus-dark)
      );
    }
  }

  :host([theme='light']) {
    color-scheme: only light;
    --_cjar-bg-resolved: var(--_cjar-bg-light);
    --_cjar-surface-resolved: var(--_cjar-surface-light);
    --_cjar-fg-resolved: var(--_cjar-fg-light);
    --_cjar-muted-resolved: var(--_cjar-muted-light);
    --_cjar-border-resolved: var(--_cjar-border-light);
    --_cjar-control-border-resolved: var(--_cjar-control-border-light);
    --_cjar-accent-resolved: var(--_cjar-accent-light);
    --_cjar-accent-fg-resolved: var(--_cjar-accent-fg-light);
    --_cjar-focus-resolved: var(--_cjar-focus-light);
  }

  :host([theme='dark']) {
    color-scheme: only dark;
    --_cjar-bg-resolved: var(--_cjar-bg-dark);
    --_cjar-surface-resolved: var(--_cjar-surface-dark);
    --_cjar-fg-resolved: var(--_cjar-fg-dark);
    --_cjar-muted-resolved: var(--_cjar-muted-dark);
    --_cjar-border-resolved: var(--_cjar-border-dark);
    --_cjar-control-border-resolved: var(--_cjar-control-border-dark);
    --_cjar-accent-resolved: var(--_cjar-accent-dark);
    --_cjar-accent-fg-resolved: var(--_cjar-accent-fg-dark);
    --_cjar-focus-resolved: var(--_cjar-focus-dark);
  }

  :host([theme='light']) [part~='banner'] {
    color-scheme: only light;
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    accent-color: var(--_cjar-accent);
  }

  :host([theme='dark']) [part~='banner'] {
    color-scheme: only dark;
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    accent-color: var(--_cjar-accent);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  button,
  input {
    font: inherit;
    color: inherit;
  }

  [part~='banner'][hidden] {
    display: none;
  }

  [part~='banner'] {
    position: fixed;
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    height: auto;
    z-index: var(--cjar-z-index, auto);
    isolation: isolate;
    margin: 0;
    max-width: none;
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    accent-color: var(--_cjar-accent);
    border: 0;
    border-top: 1px solid var(--_cjar-border);
    border-radius: 0;
    padding: 16px max(20px, calc((100% - 920px) / 2));
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  [part~='banner']:focus {
    outline: none;
  }

  [part~='banner']:popover-open {
    display: flex;
  }

  :host([position='bottom-left']) [part~='banner'] {
    left: 16px;
    right: auto;
    bottom: 16px;
    max-width: 360px;
    border: 1px solid var(--_cjar-border);
    border-radius: var(--_cjar-radius);
    padding: 14px 16px;
    gap: 12px;
  }

  :host([position='bottom-right']) [part~='banner'] {
    left: auto;
    right: 16px;
    bottom: 16px;
    max-width: 360px;
    border: 1px solid var(--_cjar-border);
    border-radius: var(--_cjar-radius);
    padding: 14px 16px;
    gap: 12px;
  }

  :host([position='bottom-left']) .banner-content,
  :host([position='bottom-right']) .banner-content {
    flex-basis: 100%;
  }

  :host([position='bottom-left']) .banner-actions,
  :host([position='bottom-right']) .banner-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .banner-content {
    flex: 1 1 320px;
    min-width: 0;
  }

  [part~='banner'] h2 {
    margin: 0 0 4px;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .banner-desc {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.55;
    color: var(--_cjar-muted);
    text-wrap: pretty;
  }

  .banner-desc p {
    margin: 0;
  }

  .banner-desc ::slotted(*) {
    margin: 0;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
  }

  .banner-desc ::slotted(a) {
    color: var(--_cjar-link);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  [part~='policy-link'] {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
    font-size: 0.875rem;
    color: var(--_cjar-link);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  [part~='policy-link'] svg {
    width: 13px;
    height: 13px;
    flex-shrink: 0;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  [part~='policy-link'][hidden] {
    display: none;
  }

  .banner-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  [part~='button'] {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 36px;
    padding: 7px 14px;
    border-radius: var(--_cjar-radius);
    border: 1px solid var(--_cjar-control-border);
    background: var(--_cjar-bg);
    color: var(--_cjar-fg);
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.2;
    cursor: pointer;
    white-space: nowrap;
  }

  [part~='button']:hover {
    background: var(--_cjar-surface);
  }

  [part~='button-primary'] {
    background: var(--_cjar-accent);
    color: var(--_cjar-accent-fg);
    border-color: var(--_cjar-accent);
  }

  [part~='button-primary']:hover {
    filter: brightness(0.92);
    background: var(--_cjar-accent);
  }

  [part~='button']:focus-visible,
  [part~='policy-link']:focus-visible {
    outline: 2px solid var(--_cjar-focus);
    outline-offset: 2px;
  }

  @media (max-width: 560px) {
    [part~='banner'] {
      left: 0;
      right: 0;
      bottom: 0;
      padding: 14px 16px calc(26px + env(safe-area-inset-bottom, 0px));
    }

    :host([position='bottom-left']) [part~='banner'],
    :host([position='bottom-right']) [part~='banner'] {
      left: 12px;
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      max-width: none;
    }

    .banner-actions {
      width: 100%;
    }

    .banner-actions [part~='button'] {
      flex: 1 1 auto;
    }
  }

  :host([palette='green']) {
    --_cjar-bg-light: #ffffff;
    --_cjar-bg-dark: #141715;
    --_cjar-surface-light: #f6f7f6;
    --_cjar-surface-dark: #1c211e;
    --_cjar-fg-light: #1c1f1d;
    --_cjar-fg-dark: #eef1ef;
    --_cjar-muted-light: #57605a;
    --_cjar-muted-dark: #9ea8a1;
    --_cjar-border-light: #dde2de;
    --_cjar-border-dark: #2d3530;
    --_cjar-control-border-light: #808983;
    --_cjar-control-border-dark: #6b7770;
    --_cjar-accent-light: #15803d;
    --_cjar-accent-dark: #52b788;
    --_cjar-accent-fg-light: #ffffff;
    --_cjar-accent-fg-dark: #0d1f17;
    --_cjar-focus-light: #15803d;
    --_cjar-focus-dark: #74c69d;
  }

  :host([palette='neutral']) {
    --_cjar-bg-light: #ffffff;
    --_cjar-bg-dark: #111113;
    --_cjar-surface-light: #f5f5f5;
    --_cjar-surface-dark: #1b1b1e;
    --_cjar-fg-light: #18181b;
    --_cjar-fg-dark: #f4f4f5;
    --_cjar-muted-light: #52525b;
    --_cjar-muted-dark: #a1a1aa;
    --_cjar-border-light: #d4d4d8;
    --_cjar-border-dark: #3f3f46;
    --_cjar-control-border-light: #76767e;
    --_cjar-control-border-dark: #71717a;
    --_cjar-accent-light: #18181b;
    --_cjar-accent-dark: #e4e4e7;
    --_cjar-accent-fg-light: #ffffff;
    --_cjar-accent-fg-dark: #111113;
    --_cjar-focus-light: #18181b;
    --_cjar-focus-dark: #e4e4e7;
  }

  :host([skin='soft']) {
    --_cjar-radius: var(--cjar-radius, 8px);
  }

  :host([skin='soft']) [part~='banner'] {
    left: 16px;
    right: 16px;
    bottom: 16px;
    margin: 0 auto;
    max-width: 920px;
    border: 1px solid var(--_cjar-border);
    border-radius: var(--_cjar-radius);
    padding: 16px 20px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  }

  :host([skin='soft'][position='bottom-left']) [part~='banner'] {
    left: 16px;
    right: auto;
    max-width: 360px;
    padding: 14px 16px;
  }

  :host([skin='soft'][position='bottom-right']) [part~='banner'] {
    left: auto;
    right: 16px;
    max-width: 360px;
    padding: 14px 16px;
  }

  :host([skin='soft']) [part~='button'] {
    min-height: 38px;
    padding: 8px 14px;
    border-radius: calc(var(--_cjar-radius) - 2px);
  }

  @media (max-width: 560px) {
    :host([skin='soft']) [part~='banner'],
    :host([skin='glass']) [part~='banner'] {
      left: 12px;
      right: 12px;
      bottom: 12px;
      max-width: none;
      padding: 14px 16px;
    }
  }

  :host([skin='glass']) {
    --_cjar-radius: var(--cjar-radius, 12px);
  }

  :host([skin='glass']) [part~='banner'] {
    left: 16px;
    right: 16px;
    bottom: 16px;
    margin: 0 auto;
    max-width: 920px;
    border: 1px solid var(--_cjar-border);
    border-radius: var(--_cjar-radius);
    padding: 16px 20px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
  }

  :host([skin='glass'][position='bottom-left']) [part~='banner'] {
    left: 16px;
    right: auto;
    max-width: 360px;
    padding: 14px 16px;
  }

  :host([skin='glass'][position='bottom-right']) [part~='banner'] {
    left: auto;
    right: 16px;
    max-width: 360px;
    padding: 14px 16px;
  }

  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) and
    (background: color-mix(in srgb, white 50%, transparent)) {
    :host([skin='glass']) {
      --_cjar-glass-alpha: 54%;
      --_cjar-glass-control-alpha: 50%;
      --_cjar-glass-sheen-top: color-mix(in srgb, white 14%, transparent);
      --_cjar-glass-sheen-bottom: color-mix(in srgb, white 6%, transparent);
      --_cjar-glass-highlight: color-mix(in srgb, white 70%, transparent);
    }

    @media (prefers-color-scheme: dark) {
      :host([skin='glass']:not([theme='light'])) {
        --_cjar-glass-alpha: 76%;
        --_cjar-glass-control-alpha: 70%;
        --_cjar-glass-sheen-top: color-mix(in srgb, white 7%, transparent);
        --_cjar-glass-sheen-bottom: color-mix(in srgb, white 2%, transparent);
        --_cjar-glass-highlight: color-mix(in srgb, white 20%, transparent);
        --_cjar-link: var(--cjar-link, color-mix(in srgb, var(--_cjar-accent) 45%, white));
      }
    }

    :host([skin='glass'][theme='dark']) {
      --_cjar-glass-alpha: 76%;
      --_cjar-glass-control-alpha: 70%;
      --_cjar-glass-sheen-top: color-mix(in srgb, white 7%, transparent);
      --_cjar-glass-sheen-bottom: color-mix(in srgb, white 2%, transparent);
      --_cjar-glass-highlight: color-mix(in srgb, white 20%, transparent);
      --_cjar-link: var(--cjar-link, color-mix(in srgb, var(--_cjar-accent) 45%, white));
    }

    :host([skin='glass']) [part~='banner'] {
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
        color-mix(in srgb, var(--_cjar-bg) var(--_cjar-glass-alpha), transparent);
      -webkit-backdrop-filter: blur(16px) saturate(180%);
      backdrop-filter: blur(16px) saturate(180%);
      border-color: color-mix(in srgb, var(--_cjar-fg) 16%, transparent);
      box-shadow:
        inset 0 1px 0 var(--_cjar-glass-highlight),
        inset 0 -1px 0 color-mix(in srgb, black 10%, transparent),
        0 12px 32px rgba(0, 0, 0, 0.16);
    }

    :host([skin='glass']) [part~='button']:not([part~='button-primary']) {
      background: color-mix(in srgb, var(--_cjar-bg) var(--_cjar-glass-control-alpha), transparent);
      box-shadow: inset 0 1px 0 color-mix(in srgb, var(--_cjar-glass-highlight) 70%, transparent);
    }
  }

  :host([skin='glass']) [part~='button'] {
    min-height: 38px;
    padding: 8px 14px;
    border-radius: calc(var(--_cjar-radius) - 4px);
  }

  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    :host([skin='glass']) [part~='banner'] {
      --_cjar-muted: var(--cjar-muted, var(--_cjar-muted-resolved));
      --_cjar-link: var(--cjar-link, var(--_cjar-accent));
      background: var(--_cjar-bg);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }

  @media (forced-colors: active) {
    [part~='banner'] {
      border: 1px solid CanvasText;
      background: Canvas;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    [part~='button'] {
      border: 1px solid ButtonText;
    }

    [part~='button-primary'] {
      background: Highlight;
      color: HighlightText;
      border-color: Highlight;
    }
  }
`;

export const CJAR_BANNER_STYLES = `
@layer base, theme;

@layer base {
${CJAR_BANNER_BASE_RULES}
}
`;

let cachedBannerSheet: CSSStyleSheet | null | undefined;

export function getBannerStyleSheet(): CSSStyleSheet | null {
  if (cachedBannerSheet !== undefined) {
    return cachedBannerSheet;
  }
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    typeof CSSStyleSheet.prototype.replaceSync === 'function'
  ) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CJAR_BANNER_STYLES);
      cachedBannerSheet = sheet;
      return cachedBannerSheet;
    } catch {
      cachedBannerSheet = null;
      return null;
    }
  }
  cachedBannerSheet = null;
  return null;
}
