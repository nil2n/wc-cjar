# Cookie Policy (Compact Banner-Only, No Advertising Cookies: Practical Sample Template)

> [!NOTE]
> For the full version (`<cjar-consent>`, including advertising cookies and the per-category preferences modal), see [`docs/cookie-policy-sample.en.md`](./cookie-policy-sample.en.md).

> [!WARNING]
> **Important Notice Regarding Legal Review**
> This document is a **practical technical sample template** for sites deploying the compact notification banner (`<cjar-banner>`) without advertising or retargeting cookies, and **does NOT constitute legal advice**.
> Before publishing on any production website, you must customize every placeholder (`{{...}}`) and service row to reflect the actual tags, transmitted data, retention periods, and applicable laws (such as GDPR / ePrivacy, CCPA / CPRA, Japan's Telecommunications Business Act external-transmission rules, APPI, etc.) and **obtain legal review for each site individually**.

- Operator: `{{Company Name}}`
- Website: `{{Site Name}}` (`{{Site URL}}`)
- Policy Version: `{{Version e.g., 1.0}}` (keep in sync with `<cjar-banner policy-version="...">`)
- Effective / Last Updated: `{{Last Updated Date e.g., December 25, 2026}}`

---

## 1. What Are Cookies and Why We Use Them

`{{Company Name}}` ("we", "us", or "our") uses cookies and similar technologies (including browser local storage and session storage; collectively, "Cookies") on `{{Site Name}}` (the "Site") strictly for core functionality, remembering display preferences, and measuring aggregate site traffic.

**This Site does not use marketing or behavioral advertising Cookies.** Cookies generally do not contain directly identifying information such as your name or street address; where any data constitutes personal data or personally related information under applicable law, we handle it in accordance with our Privacy Policy (`{{Privacy Policy URL}}`).

We use Cookies solely for the following purposes:

- Maintaining site security, preventing abuse, and storing your consent state (strictly necessary)
- Remembering user interface choices such as language and color theme
- Measuring aggregate traffic, navigation paths, and performance to improve the Site

## 2. Categories, Typical Cookies, and Retention Periods

You can choose **Accept** or **Reject** all non-essential Cookies in a single step via the notification banner at the bottom of the page. Optional Cookies are only activated when you select **Accept**.

| Category                    | Consent Required          | Typical Cookies & Retention                                                              | Purpose                                                                                         |
| :-------------------------- | :------------------------ | :--------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| **Strictly necessary**      | No (always active)        | `cjar_consent` (180 days), session identifiers (until session end)                       | Essential for core navigation, security, and persisting your consent state. Cannot be disabled. |
| **Preferences & Analytics** | Yes (Accept / Reject all) | Interface preferences, `_ga` (up to 2 years), `_ga_*` (up to 2 years), `_gid` (24 hours) | Remembers display preferences and measures aggregate traffic to help us improve the Site.       |

> [!NOTE]
> On Safari (including macOS and iOS WebKit browsers), Intelligent Tracking Prevention (ITP) may cap JavaScript-set cookies and local storage to a maximum of 7 days of non-interaction (or 24 hours in certain link-decoration scenarios). As a result, the notification banner may reappear sooner than the retention periods listed above.

## 3. Third-Party Services & External Transmissions (Sample Table)

Keep only the third-party analytics and embedded services actually active on your Site, and remove or add rows as needed:

| Recipient / Provider          | Service                                 | Data Transmitted (Examples)                                                                                          | Purpose                                             | Policy / Opt-out                                                                   |
| :---------------------------- | :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Google LLC                    | Google Analytics 4                      | Page URL, referrer, IP address (truncated/anonymized where configured), device/browser info, Cookie ID (`_ga`, etc.) | Aggregate traffic measurement and site improvement  | `https://policies.google.com/privacy` / `https://tools.google.com/dlpage/gaoptout` |
| `{{e.g., Embedded Provider}}` | `{{e.g., YouTube / Google Maps Embed}}` | Page URL, IP address, browser metadata, playback/interaction events                                                  | Rendering embedded third-party video or map content | `{{Provider Privacy Policy URL}}`                                                  |

## 4. Managing or Withdrawing Your Consent

### 4-1. Reopening the Notification Banner

- You can reopen the notification banner at any time using the "Cookie Preferences" link/button in the footer (`data-cjar-open`) to change your choice between Accept and Reject.
- When you select Reject or reset consent, eligible first-party Cookies (`_ga`, `_gid`, etc.) are removed automatically and gated tags stop firing.
- `HttpOnly` cookies and third-party domain cookies cannot be cleared by client-side JavaScript; please use the provider opt-out links above or your browser settings.

### 4-2. Via Browser Settings

- **Google Chrome**: Settings → Privacy and security → Third-party cookies / Delete browsing data
- **Safari (macOS / iOS)**: Settings → Privacy → Block all cookies / Manage Website Data
- **Microsoft Edge**: Settings → Cookies and site permissions → Manage and delete cookies and site data
- **Mozilla Firefox**: Settings → Privacy & Security → Cookies and Site Data

## 5. International Transfers, Changes & Contact

Where third-party providers listed above are located outside your jurisdiction (such as the United States), disclose applicable safeguards in accordance with your Privacy Policy (`{{Privacy Policy URL}}`). When material changes or new tags are added, we increment the policy version (currently `{{Version e.g., 1.0}}`) so you are prompted to review your choice in the notification banner.

- Operator: `{{Company Name}}`
- Address: `{{Company Address}}`
- Contact Desk: `{{Privacy / Cookie Compliance Desk}}`
- Contact: `{{Contact URL or Email}}`
- Privacy Policy: `{{Privacy Policy URL}}`
- Revision History: `{{December 25, 2026}}` — Version `{{1.0}}` published
