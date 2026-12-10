# TimeBill — Social share & comparison

## Share line
TimeBill: local time tracking and invoice draft builder, $19 once, local-first.

## TimeBill vs time-tracking SaaS

| | TimeBill | Time-tracking SaaS |
|---|---|---|
| Price | $19 once | $10–30+/month (typical subscription) |
| Scope | Timer + manual entry, local | Team timesheets + payroll |
| Access | Export CSV, no team account | Per-user cloud account required |

## Facts
- Storage: Local by default (IndexedDB)
- AI: Bring-your-own-key Gemini — we are not in the middle
- Export: CSV
- Price: $19 one-time (Pro); Free tier with soft monthly limits
- Privacy: No servers, no accounts, no telemetry

## FAQ
- **Does it create invoices?** No. v1 tracks time and totals billable amounts, then hands the draft to your invoice tool (InvoiceKit). It does not create or send invoices.
- **Where are my time entries stored?** On your device in IndexedDB. Nothing is uploaded to us; AI sends only the current scope note from your browser to your provider.
- **Does it use AI?** Optionally — rate suggestions with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **What does Pro cost?** $19 one-time, no subscription.
