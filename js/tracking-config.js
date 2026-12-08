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
  // Events endpoint for UTM / A-B / geo (defaults to same host /events)
  eventsWebhookUrl: "", // e.g. "https://leads.example.com/events"
  leadWebhookToken: "", // optional Bearer token (LEAD_WEBHOOK_TOKEN)
  // Default A/B variant when ?v= / ?variant= missing (set per LP deploy)
  defaultVariant: "A",
  debug: false,
  brand: "Energy Efficient Roofer",
  site: "https://www.theenergyefficientroofer.com",
};
