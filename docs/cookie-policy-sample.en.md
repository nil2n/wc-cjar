# Cookie Policy (Full / Ad-Enabled: Practical Sample Template)

> [!NOTE]
> For the compact banner-only template (`<cjar-banner>`, without advertising cookies), see [`docs/cookie-policy-compact-sample.en.md`](./cookie-policy-compact-sample.en.md).

> [!WARNING]
> **Important Notice Regarding Legal Review**
> This document is a **practical technical sample template** provided for `@nil2n/cjar` and **does NOT constitute legal advice**.
> Before publishing on any production website, you must customize every placeholder (`{{...}}`) and service row to reflect the actual tags, transmitted data, retention periods, and applicable laws (such as GDPR / ePrivacy, CCPA / CPRA, Japan's Telecommunications Business Act external-transmission rules, APPI, etc.) and **obtain legal review for each site individually**.

- Operator: `{{Company Name}}`
- Website: `{{Site Name}}` (`{{Site URL}}`)
- Policy Version: `{{Version e.g., 1.0}}` (keep in sync with `<cjar-consent policy-version="...">`)
- Effective / Last Updated: `{{Last Updated Date e.g., December 25, 2026}}`

---

## 1. What Are Cookies and Why We Use Them

`{{Company Name}}` ("we", "us", or "our") uses cookies and similar technologies (including browser local storage, session storage, web beacons, and tags/SDKs; collectively, "Cookies") on `{{Site Name}}` (the "Site") to ensure core functionality, improve usability, measure usage, and deliver or measure advertising.

Cookies are small text files stored in your browser when you visit a website. While Cookies generally do not contain directly identifying information such as your name or street address, if they constitute personal data or personally related information under applicable law (for example, when combined with other records), we handle them in accordance with our Privacy Policy (`{{Privacy Policy URL}}`).

We use Cookies for the following purposes:

- Maintaining site security, preventing abuse, and storing your consent state (strictly necessary)
- Remembering user interface choices such as language and color theme
- Measuring aggregate traffic, navigation paths, and performance to improve the Site
- Measuring ad conversions and personalizing advertising (include only if applicable)

## 2. Categories, Typical Cookies, and Retention Periods

We classify Cookies used on this Site into the following four categories. Optional categories are only enabled based on your choices in the consent banner or preferences modal.

| Category               | Required / Optional      | Typical Cookies & Retention                                        | Purpose                                                                                         |
| :--------------------- | :----------------------- | :----------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| **Strictly necessary** | Required (always active) | `cjar_consent` (180 days), session identifiers (until session end) | Essential for core navigation, security, and persisting your consent state. Cannot be disabled. |
| **Preferences**        | Optional (consent-based) | Language / theme preferences (browser storage / `{{Retention}}`)   | Remembers user interface choices such as language or theme preferences.                         |
| **Analytics**          | Optional (consent-based) | `_ga` (up to 2 years), `_ga_*` (up to 2 years), `_gid` (24 hours)  | Measures traffic and usage patterns in aggregate to help us improve the Site.                   |
| **Marketing**          | Optional (consent-based) | `_gcl_au` (90 days), `_fbp` (90 days)                              | Used for ad measurement, attribution, and personalized advertising.                             |

> [!NOTE]
> On Safari (including macOS and iOS WebKit browsers), Intelligent Tracking Prevention (ITP) may cap JavaScript-set cookies and local storage to a maximum of 7 days of non-interaction (or 24 hours in certain link-decoration scenarios). As a result, the consent banner may reappear sooner than the retention periods listed above.

## 3. Third-Party Services & External Transmissions (Sample Table)

Keep only the third-party tags, analytics providers, and embedded services actually active on your Site, and remove or add rows as needed:

| Recipient / Provider          | Service                                 | Data Transmitted (Examples)                                                                                          | Purpose                                                     | Policy / Opt-out                                                                       |
| :---------------------------- | :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| Google LLC                    | Google Analytics 4                      | Page URL, referrer, IP address (truncated/anonymized where configured), device/browser info, Cookie ID (`_ga`, etc.) | Aggregate traffic measurement and site improvement          | `https://policies.google.com/privacy` / `https://tools.google.com/dlpage/gaoptout`     |
| Google LLC                    | Google Ads / Google Consent Mode v2     | Page URL, ad click identifiers, conversion events, consent signal state                                              | Ad measurement, attribution, and consent-aware tag behavior | `https://policies.google.com/technologies/ads` / `https://adssettings.google.com/`     |
| Meta Platforms, Inc.          | Meta Pixel (only if used)               | Page URL, referrer, HTTP headers, conversion events, Cookie ID (`_fbp`)                                              | Ad campaign measurement and audience optimization           | `https://www.facebook.com/privacy/policy/` / `https://www.facebook.com/adpreferences/` |
| `{{e.g., Embedded Provider}}` | `{{e.g., YouTube / Google Maps Embed}}` | Page URL, IP address, browser metadata, playback/interaction events                                                  | Rendering embedded third-party video or map content         | `{{Provider Privacy Policy URL}}`                                                      |

## 4. Managing or Withdrawing Your Consent

### 4-1. Via the Site's Cookie Settings

- You can update or withdraw your consent at any time using the "Cookie Preferences" link/button in the footer (`data-cjar-open`).
- When you withdraw consent, eligible first-party Cookies configured in `cjar` (`_ga`, `_gid`, `_fbp`, etc.) are removed automatically and gated tags stop firing.
- `HttpOnly` cookies and third-party domain cookies cannot be cleared by client-side JavaScript; please use the provider opt-out links above or your browser settings.

### 4-2. Via Browser Settings

You can block or delete Cookies in your browser settings. Disabling strictly necessary Cookies may prevent parts of the Site from working properly:

- **Google Chrome**: Settings → Privacy and security → Third-party cookies / Delete browsing data
- **Safari (macOS / iOS)**: Settings → Privacy → Block all cookies / Manage Website Data
- **Microsoft Edge**: Settings → Cookies and site permissions → Manage and delete cookies and site data
- **Mozilla Firefox**: Settings → Privacy & Security → Cookies and Site Data

## 5. International Transfers & Regional Notices (Include Where Applicable)

- **Cross-Border Transfers**: Where third-party providers listed above are located outside your jurisdiction (such as the United States), disclose applicable safeguards in accordance with your Privacy Policy (`{{Privacy Policy URL}}`).
- **EEA / UK Visitors (if subject to GDPR / ePrivacy)**: Non-essential Cookies are not activated without prior opt-in consent, and you may withdraw consent or exercise data subject rights at any time.

## 6. Changes to This Policy & Contact

We may update this Cookie Policy to reflect legal requirements or changes in the services we use. When material changes or new tags are added, we increment the policy version (currently `{{Version e.g., 1.0}}`) so you are prompted to review your choices.

- Operator: `{{Company Name}}`
- Address: `{{Company Address}}`
- Contact Desk: `{{Privacy / Cookie Compliance Desk}}`
- Contact: `{{Contact URL or Email}}`
- Privacy Policy: `{{Privacy Policy URL}}`
- Revision History: `{{December 25, 2026}}` — Version `{{1.0}}` published

## Official Regulatory References (For Drafting & Legal Review — Remove Before Publishing)

Primary government and regulatory authority sources on cookies, external transmission rules, and valid consent (not legal advice; verify current rules with counsel):

- **Japan (Ministry of Internal Affairs and Communications / MIC)**: [Telecommunications Business Act — External Transmission Rules (Japanese)](https://www.soumu.go.jp/main_sosiki/joho_tsusin/d_syohi/gaibusoushin_kiritsu.html) — Overview of Japan's Telecommunications Business Act External Transmission Rules, guidelines, and FAQs.
- **Japan (Personal Information Protection Commission / PPC)**: [APPI General Guidelines (Japanese)](https://www.ppc.go.jp/personalinfo/legal/guidelines_tsusoku/) — Guidelines on the Act on the Protection of Personal Information (APPI), including "personally referable information" (such as cookies) and third-party provision obligations.
- **EU / EEA (EUR-Lex)**: [ePrivacy Directive 2002/58/EC (Consolidated)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02002L0058-20091219) / [GDPR — Regulation (EU) 2016/679](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679) — Consolidated ePrivacy Directive (Art. 5(3) terminal storage/access rules) and GDPR (legal standard for valid consent).
- **EU / EEA (European Data Protection Board / EDPB)**: [Guidelines 05/2020 on consent under Regulation 2016/679 (PDF)](https://edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_202005_consent_en.pdf) / [Guidelines 2/2023 on Technical Scope of Art. 5(3) of ePrivacy Directive (PDF)](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf) — Criteria for valid consent (no cookie walls, scrolling is not consent) and technical scope of Art. 5(3) covering cookies, `localStorage`, pixels, and similar technologies.
- **United Kingdom (Information Commissioner's Office / ICO)**: [Guidance on the use of cookies and similar technologies (PECR)](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-cookies-and-similar-technologies/) — UK PECR / UK GDPR guidance on prior consent, strictly necessary exemptions, and equal prominence for Accept/Reject controls.
- **United States — California (California Privacy Protection Agency / CPPA)**: [California Privacy Protection Agency Official Portal](https://cppa.ca.gov/) — Official California Privacy Protection Agency portal for CCPA / CPRA regulations and consumer/business resources.
