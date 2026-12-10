# TimeBill
> Local time tracking and invoice draft builder
Track time per project and client (timer or manual entry), set an hourly or fixed rate, total hours and billable amount, then hand the draft to your invoice tool. Export CSV. No servers, no accounts, no telemetry.
## Features
- Project and client time tracking with a live timer
- Manual time entry (project, client, date, hours, note)
- Hourly or fixed project rate
- Per-project hours and billable total
- AI rate suggestion from a short scope note (your own key)
- CSV export and hand-off to your invoice tool
## Privacy
All data stays on your device. No servers, no accounts, no telemetry. AI features use your own key (Google Gemini (bring your own key)): requests go directly from your browser to the provider you configure. We are not in the middle.
## Pricing
- **Free**: New projects (up to 3/month) + AI rate suggestions (up to 20/month)
- Free includes up to 20 AI rate suggestions per month.
- **Pro**: Everything in Free, no monthly limits — $19.
## Scope
v1 tracks time and totals billable amounts. Invoice drafts are handed off to your invoice tool (InvoiceKit) — TimeBill does not create invoices itself.
## Install
- **PWA**: deploy to any static host and install from the browser.
- **Microsoft Store**: packaged via PWABuilder (MSIX).
## License
MIT.
