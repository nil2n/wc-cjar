# @nil2n/cjar

Zero-dependency standalone Web Component (`<cjar-consent>`) for frontend-only Cookie Consent Management, GDPR opt-in, Google Consent Mode v2, and deferred third-party script execution.

## Features

- **Zero runtime dependencies**: Pure TypeScript + Shadow DOM + native `<dialog>` + native `<input type="checkbox" switch>` (with graceful fallback).
- **Single `<script>` tag deployment**: Drop-in minified IIFE bundle (`dist/cjar.iife.js`).
- **GDPR & ePrivacy ready**: Opt-in blocking before consent, equal-prominence Accept All / Reject All / Preferences buttons, policy versioning, and 1st-party cookie cleanup on withdrawal.
- **Google Consent Mode v2**: Synchronous `consent default` push on script load (`dataLayer` + `arguments`) and automatic `consent update` across all 7 signals (`ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`, `functionality_storage`, `personalization_storage`, `security_storage`).
- **Deferred script & iframe gating**: Activates `<script type="text/plain" data-cookie-category="...">` and `<iframe data-cookie-category="..." data-cookie-src="...">` (including dynamically added nodes via `MutationObserver`).
- **Reopen from anywhere**: Add `data-cjar-open` to any footer button or link, or call `window.Cjar.openPreferences()`.

## Editions: Standard (`<cjar-consent>`) vs Banner (`<cjar-banner>`)

| Edition              | Custom Element   | Bundle / Import                                   | UI & Consent Model                                                      |
| :------------------- | :--------------- | :------------------------------------------------ | :---------------------------------------------------------------------- |
| **Standard Edition** | `<cjar-consent>` | `dist/cjar.iife.js` / `@nil2n/cjar`               | Banner + `<dialog>` preferences modal with 4-category switches          |
| **Banner Edition**   | `<cjar-banner>`  | `dist/cjar-banner.iife.js` / `@nil2n/cjar/banner` | Notification banner only (`Accept` / `Reject` all-or-nothing, no modal) |

---

## Standard Edition (`<cjar-consent>`)

### Quick Start (1-Line `<script>` Tag)

Place in `<head>` before Google Tag Manager / `gtag.js` so `consent default` runs synchronously:

```html
<script
  src="/dist/cjar.iife.js"
  data-auto-mount
  data-gcm="true"
  data-lang="ja"
  data-policy-version="1.0"
  data-policy-url="/privacy"
  data-policy-target="_blank"
></script>
```

_(Privacy policy links default to `target="_blank"` with `rel="noopener noreferrer"`, an external-link icon, and screen-reader notice; set `data-policy-target="_self"` or `policy-target="_self"` to open in the same tab.)_

### Declarative `<cjar-consent>` + JSON Config

Place `<cjar-consent>` at the top of `<body>` (for example, right after a skip link) so keyboard users can reach the consent banner immediately without tabbing past the footer. Auto-mounting (`data-auto-mount` or `Cjar.init()`) also inserts right after any leading skip link(s) (`a[href^="#"]`) or prepends to `<body>`. The banner uses the browser Top Layer (`popover="manual"`) so host-page `z-index` or `isolation` stacking contexts cannot cover it.

```html
<script src="/dist/cjar.iife.js"></script>

<cjar-consent lang="ja" gcm="true" policy-version="1.0" policy-url="/privacy">
  <script type="application/json">
    {
      "gcm": {
        "enabled": true,
        "waitForUpdate": 500,
        "adsDataRedaction": true
      }
    }
  </script>
</cjar-consent>
```

You can also override `messages` and `categories` via attributes (`banner-title`, `banner-description`, `accept-label`, `reject-label`, `policy-label`) or `<script type="application/json">` (`messages` / `categories`):

```html
<cjar-consent lang="ja" policy-url="/privacy" policy-label="Cookieポリシー">
  <script type="application/json">
    {
      "messages": {
        "bannerDescription": "当サイト独自のバナー説明文です。",
        "modalDescription": "当サイト独自の設定モーダル説明文です。"
      }
    }
  </script>
</cjar-consent>
```

---

## Banner Edition (`<cjar-banner>`)

If you only need a notification banner without the 4-category preferences modal, use `<cjar-banner>` (`dist/cjar-banner.iife.js` / `@nil2n/cjar/banner`). Instead of per-category toggles, `<cjar-banner>` uses a single **all-or-nothing** consent decision (Strictly Necessary always active; all optional tags gated together on Accept / Reject):

```html
<!-- 1. Mount the banner edition -->
<script
  src="/dist/cjar-banner.iife.js"
  data-auto-mount
  data-lang="ja"
  data-policy-version="1.0"
  data-policy-url="/cookie-policy"
  data-reserve-space="true"
></script>

<!-- 2. Gate optional tags (e.g., analytics / embeds) -->
<script
  type="text/plain"
  data-cookie-category="analytics"
  async
  src="https://example.com/analytics.js"
></script>

<!-- 3. Reopen banner or reset consent from footer -->
<button type="button" data-cjar-open>Cookie設定を変更（バナー再表示）</button>
<button type="button" data-cjar-reset>同意をリセット</button>
```

Or declaratively (with attributes or JSON `messages` overrides for title, description, policy link label, and Accept/Reject button labels):

```html
<script src="/dist/cjar-banner.iife.js"></script>
<cjar-banner
  lang="ja"
  policy-version="1.0"
  policy-url="/cookie-policy"
  policy-label="Cookieポリシー"
  banner-description="アクセス解析のために Cookie を利用します。"
  reserve-space="true"
>
  <script type="application/json">
    {
      "messages": {
        "bannerTitle": "Cookie の利用について",
        "acceptAll": "同意する",
        "rejectAll": "拒否する"
      }
    }
  </script>
</cjar-banner>
```

- **All-or-nothing consent**: Clicking Accept grants all optional categories together; clicking Reject denies all optional categories.
- **Footer restoration**: Adding `data-cjar-open` to any footer button or link (or calling `window.Cjar.openBanner()`) re-displays the banner without clearing saved consent; pressing `Escape` dismisses a reopened banner without changing consent. `data-cjar-reset` clears consent and re-opens the banner.
- **Storage compatibility**: `<cjar-banner>` uses the exact same `cjar_consent` record format, Google Consent Mode v2 signals, and deferred script/iframe gating as `<cjar-consent>`.

## `data-*` Attributes Reference

| Attribute                 | Target                       | Values                                                       | Default                                       | Description                                                                                |
| :------------------------ | :--------------------------- | :----------------------------------------------------------- | :-------------------------------------------- | :----------------------------------------------------------------------------------------- |
| `data-auto-mount`         | `<script>`                   | boolean presence                                             | disabled                                      | Auto-mounts `<cjar-consent>` on load                                                       |
| `data-mount-target`       | `<script>`                   | CSS selector                                                 | after leading skip link(s) / `<body>` top     | Target container element for auto-mounted `<cjar-consent>`                                 |
| `data-lang`               | `<script>`                   | `'ja' \| 'en'`                                               | `'ja'`                                        | Display language                                                                           |
| `data-policy-version`     | `<script>`                   | string                                                       | `'1.0'`                                       | Policy version (changing triggers re-consent)                                              |
| `data-policy-url`         | `<script>`                   | `http:` / `https:` / `/` URL                                 | —                                             | Privacy policy link URL                                                                    |
| `data-policy-label`       | `<script>`                   | string                                                       | `'Privacy policy'` / `'プライバシーポリシー'` | Policy link label                                                                          |
| `data-banner-title`       | `<script>`                   | string                                                       | built-in copy                                 | Banner heading text                                                                        |
| `data-banner-description` | `<script>`                   | string                                                       | built-in copy                                 | Banner description text                                                                    |
| `data-accept-label`       | `<script>`                   | string                                                       | built-in copy                                 | Accept button label                                                                        |
| `data-reject-label`       | `<script>`                   | string                                                       | built-in copy                                 | Reject button label                                                                        |
| `data-policy-target`      | `<script>`                   | `'_blank' \| '_self'`                                        | `'_blank'`                                    | Policy link target (new tab + icon/SR notice by default)                                   |
| `data-storage`            | `<script>`                   | `'cookie' \| 'localStorage'`                                 | `'cookie'`                                    | Consent persistence target                                                                 |
| `data-cookie-name`        | `<script>`                   | string                                                       | `'cjar_consent'`                              | Cookie / storage key name                                                                  |
| `data-cookie-domain`      | `<script>`                   | domain string                                                | —                                             | Cookie `Domain` (ignored when `__Host-` is used)                                           |
| `data-cookie-days`        | `<script>`                   | positive integer                                             | `180`                                         | Cookie max-age in days                                                                     |
| `data-host-prefix`        | `<script>`                   | `'true' \| 'false'`                                          | `'false'`                                     | Add `__Host-` prefix on HTTPS origins                                                      |
| `data-observe-mutations`  | `<script>`                   | `'true' \| 'false'`                                          | `'false'`                                     | Enable `MutationObserver` for dynamically added tags                                       |
| `data-reserve-space`      | `<script>`                   | `'true' \| 'false'`                                          | `'false'`                                     | Add bottom padding to `document.body` (and `--cjar-banner-height`) while banner is visible |
| `data-position`           | `<script>`                   | `'bottom' \| 'bottom-left' \| 'bottom-right'`                | `'bottom'`                                    | Banner placement                                                                           |
| `data-theme`              | `<script>`                   | `'auto' \| 'light' \| 'dark' \| 'light-only' \| 'dark-only'` | `'auto'`                                      | Light/dark color scheme                                                                    |
| `data-skin`               | `<script>`                   | `'minimal' \| 'soft' \| 'glass'`                             | `'minimal'`                                   | Geometry skin                                                                              |
| `data-palette`            | `<script>`                   | `'navy' \| 'green' \| 'neutral'`                             | `'navy'`                                      | Color palette preset                                                                       |
| `data-gcm`                | `<script>`                   | `'true' \| 'false'`                                          | `'false'`                                     | Enable Google Consent Mode v2 (`consent default`)                                          |
| `data-wait-for-update`    | `<script>`                   | non-negative int (ms)                                        | `500`                                         | GCM v2 `wait_for_update` timeout                                                           |
| `data-gcm-region`         | `<script>`                   | comma-separated regions                                      | —                                             | GCM v2 `region` list (e.g. `JP,EU`)                                                        |
| `data-ads-data-redaction` | `<script>`                   | `'true' \| 'false'`                                          | `'false'`                                     | Enable GCM v2 `ads_data_redaction`                                                         |
| `data-url-passthrough`    | `<script>`                   | `'true' \| 'false'`                                          | `'false'`                                     | Enable GCM v2 `url_passthrough`                                                            |
| `data-cookie-category`    | `<script>` / `<iframe>`      | category ID (`analytics`, etc.)                              | —                                             | Required consent category before activation                                                |
| `data-cookie-type`        | `<script type="text/plain">` | `'text/javascript' \| 'module'`                              | `'text/javascript'`                           | Executed script `type` once consented                                                      |
| `data-cookie-src`         | `<iframe>`                   | `http:` / `https:` / `/` URL                                 | —                                             | Deferred `src` applied once consented                                                      |
| `data-cjar-open`          | `<button>` / `<a>`           | boolean presence                                             | —                                             | Opens the preferences modal on click                                                       |
| `data-cjar-reset`         | `<button>` / `<a>`           | boolean presence                                             | —                                             | Resets consent and re-opens the banner on click                                            |

## Deferred Scripts & Iframes

```html
<script
  type="text/plain"
  data-cookie-category="analytics"
  async
  src="https://example.com/analytics.js"
></script>

<script type="text/plain" data-cookie-category="marketing" data-cookie-type="module">
  console.log('Marketing module activated');
</script>

<iframe
  title="Embedded media"
  data-cookie-category="marketing"
  data-cookie-src="https://example.com/embed"
></iframe>
```

## Reopening Settings from Footer & JS API

```html
<footer>
  <button type="button" data-cjar-open>Cookie設定</button>
</footer>
```

```js
window.Cjar.openPreferences();
window.Cjar.hasConsent('analytics');
window.Cjar.acceptAll();
window.Cjar.rejectAll();
window.Cjar.resetConsent();
```

## Events & External Integration

All events bubble and cross Shadow DOM boundaries (`bubbles: true, composed: true`), so listeners can be attached to `<cjar-consent>`, `document`, or `window`.

- `cjar:ready` — `{ consent, categories, gcm, hasSavedConsent }`
- `cjar:change` — `{ consent, previous, categories, gcm, changedCategories, source }`
- `cjar:reset` — `{ previous, categories, gcm }`
- `cjar:open` — preferences modal opened
- `cjar:close` — `{ reason: 'accept' | 'reject' | 'save' | 'dismiss' }`
- `cjar:theme-change` — `{ theme: 'auto' | 'light' | 'dark' }`
- `cjar:skin-change` — `{ skin: 'minimal' | 'soft' | 'glass' }`
- `cjar:palette-change` — `{ palette: 'navy' | 'green' | 'neutral' }`
- `cjar:lang-change` — `{ lang: 'ja' | 'en' }`

```js
window.Cjar.setLang('en');
window.Cjar.setTheme('dark-only');
window.Cjar.setSkin('soft');
window.Cjar.setPalette('green');
const unsub = window.Cjar.onCategory(
  'analytics',
  (granted, detail) => {
    console.log('analytics granted:', granted, detail.source);
  },
  { immediate: true },
);
```

## Styling (`CSS Custom Properties` & `::part()`)

Theme supports `auto` (OS `prefers-color-scheme`), `light` / `light-only` (`color-scheme: only light`), and `dark` / `dark-only` (`color-scheme: only dark`) via `data-theme`, `<cjar-consent theme="...">`, or `window.Cjar.setTheme('dark-only')`.

Skin (`skin` / `data-skin` / `setSkin()`) controls geometry and layout: `minimal` (default, browser-standard hairline bar) or `soft` (floating banner and rounded category cards).

Palette (`palette` / `data-palette` / `setPalette()`) controls the color scheme independently of `skin` and `theme`: `navy` (default corporate dark navy), `green` (calm dark green), or `neutral` (monochrome).

| Variable                | Purpose                                                                               |
| :---------------------- | :------------------------------------------------------------------------------------ |
| `--cjar-bg`             | Banner and modal background                                                           |
| `--cjar-surface`        | Hover and soft category card surface                                                  |
| `--cjar-fg`             | Primary text color                                                                    |
| `--cjar-muted`          | Secondary description text color                                                      |
| `--cjar-border`         | Structural divider border                                                             |
| `--cjar-control-border` | Interactive button & switch border (target ≥ 3:1)                                     |
| `--cjar-accent`         | Primary button & active switch color                                                  |
| `--cjar-accent-fg`      | Text color on primary button                                                          |
| `--cjar-link`           | Privacy policy link color (defaults to `accent`)                                      |
| `--cjar-focus`          | `:focus-visible` outline color                                                        |
| `--cjar-backdrop`       | Modal `::backdrop` overlay color                                                      |
| `--cjar-radius`         | Base border radius                                                                    |
| `--cjar-font-family`    | Font stack inside Shadow DOM                                                          |
| `--cjar-z-index`        | Banner `z-index` fallback when Top Layer (`popover`) is unsupported (default: `auto`) |

```css
cjar-consent {
  --cjar-accent: light-dark(#6d28d9, #c4b5fd);
  --cjar-accent-fg: light-dark(#ffffff, #1e1038);
  --cjar-link: light-dark(#6d28d9, #c4b5fd);
  --cjar-radius: 6px;
}

cjar::part(banner) {
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
}
```

## Security

- **URL allowlisting**: `policy-url`, gated `<script src>`, and `iframe[data-cookie-src]` only accept `http:`, `https:`, or single-slash relative paths (`/`); `javascript:`, `data:`, and protocol-relative `//` URLs are rejected.
- **Script attribute & type allowlist**: Gated `<script type="text/plain">` elements only accept `data-cookie-type` values `text/javascript` or `module`, strip inline event handler attributes (`on*`), and propagate CSP `nonce` values.
- **Opt-in `MutationObserver`**: `observeMutations` defaults to `false` (enable with `data-observe-mutations="true"` or `observe-mutations="true"` only if your site injects gated tags dynamically).
- **`__Host-` cookie prefix**: Set `data-host-prefix="true"` (or `hostPrefix: true`) on HTTPS origins without `cookieDomain` to store consent in a `__Host-` prefixed cookie (`Secure; Path=/`).
- **SRI**: When loading `cjar.iife.js` from an external CDN, always add `integrity` and `crossorigin="anonymous"`.

## Legal & Privacy Policy Pairing

Cookie consent UI alone is not sufficient for legal compliance. Pair `cjar` with an up-to-date privacy/cookie policy:

- **Policy link & versioning**: Provide a privacy or external-transmission notice accessible before consent, and bump the policy version whenever tags or purposes change to trigger re-consent.
- **Jurisdiction differences**: Requirements vary by region — e.g. Japan's Telecommunications Business Act (external transmission disclosures) & APPI, EU/UK GDPR & ePrivacy (prior opt-in with equal Reject/Accept prominence + Google Consent Mode v2 for Google Ads/GA4), and US state laws (CCPA/CPRA opt-out links).
- **Frontend-only limits**: `HttpOnly` and third-party domain cookies cannot be cleared via client-side JavaScript; if server-side audit logs of consent timestamps/versions are required, listen to consent change events and forward records to your backend.
- **Sample policy templates**: Starting templates are provided for both full ad-enabled sites ([`docs/cookie-policy-sample.ja.md`](./docs/cookie-policy-sample.ja.md), [`docs/cookie-policy-sample.en.md`](./docs/cookie-policy-sample.en.md), `policy-sample.html`) and compact banner-only sites without advertising cookies ([`docs/cookie-policy-compact-sample.ja.md`](./docs/cookie-policy-compact-sample.ja.md), [`docs/cookie-policy-compact-sample.en.md`](./docs/cookie-policy-compact-sample.en.md), `policy-sample-compact.html`). These are technical samples, not legal advice — customize them for your actual tags and obtain legal review for each site.

## Development

```bash
pnpm install
pnpm dev       # Start local playground (vp dev)
pnpm build     # Bundle ESM + IIFE + type declarations (vp pack)
pnpm check     # Run format, lint, and type checks (vp check)
pnpm format    # Format all files (vp fmt)
pnpm test      # Run unit tests (vp test run)
```
