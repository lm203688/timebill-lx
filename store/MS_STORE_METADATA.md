# TimeBill — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **TimeBill**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | TimeBill — Local time tracking and invoice draft builder |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($19 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/timebill-lx/ |
| Web manifest URL | https://lm203688.github.io/timebill-lx/manifest.webmanifest |
| Package name | com.lxstudio.timebill |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/timebill-lx/ |

## Short description (45 chars, limit 100)

> Local time tracking and invoice draft builder

## Long description

Track time per project and client (timer or manual entry), set an hourly or fixed rate, total hours and billable amount, then hand the draft to your invoice tool. Export CSV. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- New projects (up to 3/month) + AI rate suggestions (up to 20/month)
- up to 20 AI rate suggestions per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($19 once).

**FAQ**

- **Does it create invoices?** No. v1 tracks time and totals billable amounts, then hands the draft to your invoice tool (InvoiceKit). It does not create or send invoices.
- **Where are my time entries stored?** On your device in IndexedDB. Nothing is uploaded to us; AI sends only the current scope note from your browser to your provider.
- **Does it use AI?** Optionally — rate suggestions with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **What does Pro cost?** $19 one-time, no subscription.

## Keywords (8)

time, time tracking, timer, timesheet, billing, invoice, freelance, hours

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Project and client time tracking with a live timer |
| `screenshots/02-shot2.png` | Manual time entry (project, client, date, hours, note) |
| `screenshots/03-shot3.png` | Hourly or fixed project rate |
| `screenshots/04-shot4.png` | Per-project hours and billable total |
| `screenshots/05-shot5.png` | AI rate suggestion from a short scope note (your own key) |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/timebill-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/timebill-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/timebill-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
