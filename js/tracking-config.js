/**
 * Energy Efficient Roofer — tracking config
 * Set META_PIXEL_ID (and optional Google IDs) before go-live.
 * Keep secrets out of chat; paste IDs here or inject at deploy time.
 */
window.EER_TRACKING = window.EER_TRACKING || {
  metaPixelId: "", // e.g. "123456789012345"
  googleAdsId: "", // e.g. "AW-XXXXXXXXX"
  googleAnalyticsId: "", // e.g. "G-XXXXXXXX"
  // CRM webhook (openclaw marketing_agent.lead_webhook) — POST JSON lead
  leadWebhookUrl: "", // e.g. "https://leads.example.com/leads"
  leadWebhookToken: "", // optional Bearer token (LEAD_WEBHOOK_TOKEN)
  debug: false,
  brand: "Energy Efficient Roofer",
  site: "https://www.theenergyefficientroofer.com",
};
