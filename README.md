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

## Tracking & abandoned quote cart

- Config: `js/tracking-config.js` — set `metaPixelId` (and optional Google IDs)
- Loader: `js/eer-tracking.js` — Meta Pixel PageView, AddToCart, InitiateCheckout, Lead, AbandonCart
- Landing: `lp/storm-quote.html` — 3-step quote cart with resume bar sitewide
- Styles: quote cart + resume bar in `styles.css` (navy `#1B2A4A` / gold `#C5A258`)

Abandoned cart = unfinished quote package request (not ecommerce SKUs). Leaving mid-flow fires `AbandonCart` once per session.
