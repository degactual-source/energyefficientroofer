/**
 * Meta Pixel + Google tags + abandoned-quote cart events.
 * Depends on /js/tracking-config.js (window.EER_TRACKING).
 */
(function (w, d) {
  var cfg = w.EER_TRACKING || {};
  var STORAGE_KEY = "eer_quote_cart_v1";
  var ABANDON_FLAG = "eer_abandon_fired_v1";
  var ATTR_KEY = "eer_mkt_attr_v1";

  function log() {
    if (cfg.debug && w.console) console.log.apply(console, ["[EER tracking]"].concat([].slice.call(arguments)));
  }

  function qs() {
    try {
      return new URLSearchParams(w.location.search || "");
    } catch (e) {
      return { get: function () { return null; } };
    }
  }

  function captureAttribution() {
    var p = qs();
    var existing = null;
    try {
      existing = JSON.parse(w.sessionStorage.getItem(ATTR_KEY) || "null");
    } catch (e) {
      existing = null;
    }
    var attr = existing || {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
      var v = p.get(k);
      if (v) attr[k] = v;
    });
    var variant = p.get("variant") || p.get("v") || p.get("ab");
    if (variant) attr.variant = String(variant).toUpperCase();
    if (!attr.variant) attr.variant = cfg.defaultVariant || "A";
    if (p.get("campaign_id")) attr.campaign_id = p.get("campaign_id");
    if (!attr.campaign_id && attr.utm_campaign) attr.campaign_id = attr.utm_campaign;
    if (p.get("city")) attr.city = p.get("city");
    attr.page = w.location.pathname;
    attr.capturedAt = Date.now();
    try {
      w.sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
    } catch (e2) { /* ignore */ }
    return attr;
  }

  function getAttribution() {
    try {
      var a = JSON.parse(w.sessionStorage.getItem(ATTR_KEY) || "null");
      if (a) return a;
    } catch (e) { /* ignore */ }
    return captureAttribution();
  }

  function postEvent(eventName, params) {
    params = params || {};
    var attr = getAttribution();
    var url =
      (cfg.eventsWebhookUrl || "").trim() ||
      ((cfg.leadWebhookUrl || "").trim().replace(/\/leads\/?$/, "/events"));
    if (!url) return;
    var body = {
      event_name: eventName,
      event: eventName,
      variant: attr.variant || params.variant,
      variant_key: attr.variant || params.variant,
      campaign_id: attr.campaign_id || params.campaign_id || "",
      channel: attr.utm_source || "",
      city: params.city || attr.city || "",
      state: params.state || "",
      zip: params.zip || "",
      value: params.value,
      utm_source: attr.utm_source,
      utm_medium: attr.utm_medium,
      utm_campaign: attr.utm_campaign,
      utm_content: attr.utm_content,
      utm_term: attr.utm_term,
      page: attr.page || w.location.pathname,
      meta: params,
    };
    var headers = { "Content-Type": "application/json" };
    if (cfg.leadWebhookToken) headers.Authorization = "Bearer " + cfg.leadWebhookToken;
    try {
      if (w.navigator && typeof w.navigator.sendBeacon === "function") {
        var blob = new Blob([JSON.stringify(body)], { type: "application/json" });
        w.navigator.sendBeacon(url, blob);
        return;
      }
      fetch(url, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
        mode: "cors",
        keepalive: true,
      }).catch(function () {});
    } catch (err) {
      log("postEvent error", err);
    }
  }

  /* ---------- Meta Pixel ---------- */
  function initMeta() {
    if (!cfg.metaPixelId) {
      log("Meta Pixel id empty — PageView stub only");
      w.fbq = w.fbq || function () {
        (w.fbq.q = w.fbq.q || []).push(arguments);
      };
      return;
    }
    if (w.fbq && w.fbq._eerInit) return;
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(w, d, "script", "https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("init", cfg.metaPixelId);
    w.fbq("track", "PageView");
    w.fbq._eerInit = true;
    log("Meta Pixel init", cfg.metaPixelId);
  }

  /* ---------- Google (gtag) ---------- */
  function initGoogle() {
    var ids = [cfg.googleAnalyticsId, cfg.googleAdsId].filter(Boolean);
    if (!ids.length) return;
    var s = d.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ids[0];
    d.head.appendChild(s);
    w.dataLayer = w.dataLayer || [];
    function gtag() {
      w.dataLayer.push(arguments);
    }
    w.gtag = gtag;
    gtag("js", new Date());
    ids.forEach(function (id) {
      gtag("config", id);
    });
    log("Google tags", ids);
  }

  function track(eventName, params) {
    params = params || {};
    var attr = getAttribution();
    params.utm_source = params.utm_source || attr.utm_source;
    params.utm_campaign = params.utm_campaign || attr.utm_campaign;
    params.variant = params.variant || attr.variant;
    try {
      if (typeof w.fbq === "function") {
        if (eventName.indexOf("Abandon") === 0 || eventName.indexOf("Resume") === 0) {
          w.fbq("trackCustom", eventName, params);
        } else {
          w.fbq("track", eventName, params);
        }
      }
      if (typeof w.gtag === "function") {
        w.gtag("event", eventName, params);
      }
    } catch (err) {
      log("track error", err);
    }
    // Mirror key funnel events to marketing analytics (split tests / geo)
    if (
      eventName === "ViewContent" ||
      eventName === "AddToCart" ||
      eventName === "InitiateCheckout" ||
      eventName === "Lead" ||
      eventName === "AbandonCart" ||
      eventName.indexOf("Abandon") === 0
    ) {
      postEvent(eventName, params);
    }
    log(eventName, params);
  }

  /* ---------- Quote cart (localStorage) ---------- */
  function readCart() {
    try {
      return JSON.parse(w.localStorage.getItem(STORAGE_KEY) || "null") || null;
    } catch (e) {
      return null;
    }
  }

  function writeCart(cart) {
    cart = cart || {};
    cart.updatedAt = Date.now();
    w.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    return cart;
  }

  function clearCart() {
    w.localStorage.removeItem(STORAGE_KEY);
    w.sessionStorage.removeItem(ABANDON_FLAG);
  }

  function cartValue(cart) {
    if (!cart || !cart.items || !cart.items.length) return 0;
    return cart.items.reduce(function (sum, it) {
      return sum + (Number(it.value) || 0);
    }, 0);
  }

  function contentIds(cart) {
    return (cart && cart.items ? cart.items : []).map(function (it) {
      return it.id;
    });
  }

  function addToCart(item) {
    var cart = readCart() || { items: [], step: "select", status: "open" };
    cart.items = cart.items.filter(function (x) {
      return x.id !== item.id;
    });
    cart.items.push({
      id: item.id,
      name: item.name,
      value: Number(item.value) || 0,
      currency: item.currency || "USD",
    });
    cart.step = cart.step || "select";
    cart.status = "open";
    writeCart(cart);
    w.sessionStorage.removeItem(ABANDON_FLAG);
    track("AddToCart", {
      content_name: item.name,
      content_ids: [item.id],
      content_type: "product",
      value: Number(item.value) || 0,
      currency: "USD",
    });
    return cart;
  }

  function initiateCheckout(extra) {
    var cart = readCart();
    if (!cart || !cart.items.length) return null;
    cart.step = "checkout";
    cart.status = "open";
    if (extra) Object.keys(extra).forEach(function (k) { cart[k] = extra[k]; });
    writeCart(cart);
    track("InitiateCheckout", {
      content_ids: contentIds(cart),
      num_items: cart.items.length,
      value: cartValue(cart),
      currency: "USD",
    });
    return cart;
  }

  function completeLead(extra) {
    var cart = readCart() || { items: [] };
    cart.status = "submitted";
    cart.step = "done";
    if (extra) Object.keys(extra).forEach(function (k) { cart[k] = extra[k]; });
    writeCart(cart);
    track("Lead", {
      content_name: (cart.items[0] && cart.items[0].name) || "quote",
      content_ids: contentIds(cart),
      value: cartValue(cart),
      currency: "USD",
    });
    track("CompleteRegistration", {
      content_name: "quote_request",
      status: true,
    });
    // Submitted = not abandoned
    w.sessionStorage.setItem(ABANDON_FLAG, "1");
    setTimeout(clearCart, 500);
    return cart;
  }

  function fireAbandonIfNeeded(reason) {
    var cart = readCart();
    if (!cart || cart.status !== "open" || !cart.items || !cart.items.length) return;
    if (w.sessionStorage.getItem(ABANDON_FLAG) === "1") return;
    w.sessionStorage.setItem(ABANDON_FLAG, "1");
    cart.status = "abandoned";
    cart.abandonReason = reason || "leave";
    writeCart(cart);
    track("AbandonCart", {
      content_ids: contentIds(cart),
      content_name: (cart.items[0] && cart.items[0].name) || "quote",
      value: cartValue(cart),
      currency: "USD",
      num_items: cart.items.length,
      step: cart.step || "unknown",
      reason: reason || "leave",
    });
  }

  function resumeBanner() {
    var cart = readCart();
    if (!cart || !cart.items || !cart.items.length) return;
    if (cart.status === "submitted") return;
    if (d.getElementById("eer-resume-cart")) return;

    var bar = d.createElement("div");
    bar.id = "eer-resume-cart";
    bar.className = "eer-resume-cart";
    bar.innerHTML =
      '<div class="eer-resume-inner">' +
      "<strong>Pick up where you left off</strong>" +
      "<span>Your " +
      (cart.items[0].name || "quote") +
      " request is saved.</span>" +
      '<a class="btn btn-primary btn-sm" href="/lp/storm-quote.html#lead-funnel">Resume estimate</a>' +
      '<button type="button" class="eer-resume-dismiss" aria-label="Dismiss">×</button>' +
      "</div>";
    d.body.appendChild(bar);
    track("ResumeCartShown", {
      content_ids: contentIds(cart),
      step: cart.step,
    });
    bar.querySelector(".eer-resume-dismiss").addEventListener("click", function () {
      bar.remove();
    });
  }

  /* ---------- lifecycle ---------- */
  function bindAbandon() {
    var firing = false;
    function maybeFire(reason) {
      if (firing) return;
      firing = true;
      fireAbandonIfNeeded(reason);
      setTimeout(function () {
        firing = false;
      }, 1000);
    }
    w.addEventListener("pagehide", function () {
      maybeFire("pagehide");
    });
    d.addEventListener("visibilitychange", function () {
      if (d.visibilityState === "hidden") maybeFire("hidden");
    });
  }

  function boot() {
    captureAttribution();
    initMeta();
    initGoogle();
    bindAbandon();
    // Site-wide ViewContent for landing paths
    if (/\/lp\//.test(w.location.pathname)) {
      track("ViewContent", {
        content_name: d.title,
        content_category: "landing",
      });
    }
    // Show resume bar on non-LP pages when cart open
    if (!/\/lp\/storm-quote/.test(w.location.pathname)) {
      resumeBanner();
    }
  }

  w.EER = w.EER || {};
  w.EER.track = track;
  w.EER.attribution = { capture: captureAttribution, get: getAttribution };
  w.EER.cart = {
    read: readCart,
    write: writeCart,
    clear: clearCart,
    addToCart: addToCart,
    initiateCheckout: initiateCheckout,
    completeLead: completeLead,
    fireAbandon: fireAbandonIfNeeded,
  };

  if (d.readyState === "loading") {
    d.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window, document);
