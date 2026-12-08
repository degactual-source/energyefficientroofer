# Energy Efficient Roofer

Static marketing website for Energy Efficient Roofer — roofing, siding, gutters, and insurance claims services.

## Pages

- `index.html` — Home
- `about.html` — About
- `contact.html` — Contact
- `insurance-claims.html` — Insurance Claims
- `services/` — Roofing, Siding, Gutters, Commercial
- `resources/` — Blog, Roofing Guide

## Deployment

Hosted via GitHub Pages on the `main` branch.

## Tracking & instant estimator lead funnel

- Config: `js/tracking-config.js` — set `metaPixelId` (and optional Google IDs)
- Loader: `js/eer-tracking.js` — Meta Pixel PageView, AddToCart, InitiateCheckout, Lead, AbandonCart
- Estimator: `js/instant-estimator.js` — public $ range from address + home size + reason (`$700/sq` deck target)
- Landing: `lp/storm-quote.html` — **single clean form** (address → estimate, name, email, phone, reason)
- Styles: lead funnel + resume bar in `styles.css` (navy `#1B2A4A` / gold `#C5A258`)

Abandoned cart = estimate started / draft filled, form not submitted. Leaving fires `AbandonCart` once per session; other pages show a resume bar.

### CRM webhook
Set in `js/tracking-config.js`:
- `leadWebhookUrl` — e.g. your `marketing_agent.lead_webhook` `/leads` URL
- `leadWebhookToken` — optional Bearer token

On submit the form POSTs name, email, phone, address, reason, and estimate notes to CRM (JobNimbus + local log). Mailto remains a fallback if the webhook is empty or fails.
