/**
 * Single-page lead funnel: address → instant estimate + name/email/phone/reason.
 * No multi-step wizard. Abandoned cart = estimate started, form not submitted.
 */
(function () {
  function $(id) {
    return document.getElementById(id);
  }

  function reasonLabel(value) {
    var map = {
      replacement: "Full roof replacement",
      repair: "Repair",
      storm: "Storm / insurance claim",
      inspection: "Free inspection only",
      gutters: "Gutters / edge systems",
      solar: "Solar-ready / energy efficiency",
      other: "Other",
    };
    return map[value] || value;
  }

  function readInputs() {
    return {
      address: ($("lead-address") && $("lead-address").value.trim()) || "",
      sizeKey: ($("lead-size") && $("lead-size").value) || "unknown",
      reason: ($("lead-reason") && $("lead-reason").value) || "replacement",
      name: ($("lead-name") && $("lead-name").value.trim()) || "",
      phone: ($("lead-phone") && $("lead-phone").value.trim()) || "",
      email: ($("lead-email") && $("lead-email").value.trim()) || "",
    };
  }

  function showEstimate(est) {
    var panel = $("estimate-panel");
    if (!panel || !est) return;
    panel.hidden = false;
    $("estimate-label").textContent = est.label;
    $("estimate-range").textContent = window.EER_ESTIMATOR.formatRange(est);
    $("estimate-note").textContent = est.note;
  }

  function runEstimate(trackAdd) {
    if (!window.EER_ESTIMATOR) return null;
    var data = readInputs();
    if (!data.address) {
      $("lead-address").focus();
      return null;
    }
    var est = EER_ESTIMATOR.estimate({
      address: data.address,
      sizeKey: data.sizeKey,
      reason: data.reason,
    });
    showEstimate(est);

    if (window.EER && EER.cart) {
      var value = est.kind === "inspection" ? 0 : est.mid;
      EER.cart.addToCart({
        id: "instant_" + data.reason,
        name: reasonLabel(data.reason) + " @ " + data.address,
        value: value,
      });
      var cart = EER.cart.read() || {};
      cart.step = "estimate";
      cart.address = data.address;
      cart.reason = data.reason;
      cart.sizeKey = data.sizeKey;
      cart.estimate = est;
      EER.cart.write(cart);
      if (trackAdd !== false) {
        EER.cart.initiateCheckout({
          address: data.address,
          reason: data.reason,
        });
      }
    }
    return est;
  }

  function restoreFromCart() {
    if (!window.EER || !EER.cart) return;
    var cart = EER.cart.read();
    if (!cart || cart.status === "submitted") return;
    if (cart.address && $("lead-address")) $("lead-address").value = cart.address;
    if (cart.sizeKey && $("lead-size")) $("lead-size").value = cart.sizeKey;
    if (cart.reason && $("lead-reason")) $("lead-reason").value = cart.reason;
    if (cart.name && $("lead-name")) $("lead-name").value = cart.name;
    if (cart.phone && $("lead-phone")) $("lead-phone").value = cart.phone;
    if (cart.email && $("lead-email")) $("lead-email").value = cart.email;
    if (cart.estimate) showEstimate(cart.estimate);
  }

  function persistDraft() {
    if (!window.EER || !EER.cart) return;
    var data = readInputs();
    var cart = EER.cart.read() || { items: [], status: "open" };
    cart.status = "open";
    cart.address = data.address;
    cart.reason = data.reason;
    cart.sizeKey = data.sizeKey;
    cart.name = data.name;
    cart.phone = data.phone;
    cart.email = data.email;
    if (data.name || data.phone || data.email) cart.step = "contact";
    EER.cart.write(cart);
  }

  function boot() {
    var form = $("lead-form");
    if (!form) return;

    restoreFromCart();

    $("lead-run-estimate").addEventListener("click", function () {
      runEstimate(true);
    });

    ["lead-size", "lead-reason"].forEach(function (id) {
      $(id).addEventListener("change", function () {
        if ($("lead-address").value.trim()) runEstimate(false);
        persistDraft();
      });
    });

    ["lead-address", "lead-name", "lead-phone", "lead-email"].forEach(function (id) {
      $(id).addEventListener("input", persistDraft);
      $(id).addEventListener("blur", persistDraft);
    });

    $("lead-address").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        runEstimate(true);
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = readInputs();
      if (!data.address) {
        $("lead-address").focus();
        return;
      }
      if (!data.name || !data.phone || !data.email) {
        ($("lead-name").value ? (data.phone ? $("lead-email") : $("lead-phone")) : $("lead-name")).focus();
        return;
      }

      var est = runEstimate(false) || (window.EER && EER.cart.read() && EER.cart.read().estimate);
      var rangeText = est ? EER_ESTIMATOR.formatRange(est) : "n/a";

      var attr =
        (window.EER && EER.attribution && EER.attribution.get && EER.attribution.get()) || {};
      var leadPayload = {
        name: data.name,
        phone: data.phone,
        email: data.email,
        address: data.address,
        reason: data.reason,
        reason_label: reasonLabel(data.reason),
        size_key: data.sizeKey,
        estimate: est || null,
        source: "instant_estimator_lp",
        lead_source: "Website — Instant Estimator",
        notes: "Landing funnel submit. Estimate shown: " + rangeText,
        variant: attr.variant || "",
        variant_key: attr.variant || "",
        campaign_id: attr.campaign_id || attr.utm_campaign || "",
        utm_source: attr.utm_source || "",
        utm_medium: attr.utm_medium || "",
        utm_campaign: attr.utm_campaign || "",
        utm_content: attr.utm_content || "",
        utm_term: attr.utm_term || "",
        utm: {
          utm_source: attr.utm_source || "",
          utm_medium: attr.utm_medium || "",
          utm_campaign: attr.utm_campaign || "",
          utm_content: attr.utm_content || "",
          utm_term: attr.utm_term || "",
        },
        city: attr.city || "",
      };
      if (attr.variant) {
        leadPayload.notes +=
          " | variant=" +
          attr.variant +
          (attr.utm_campaign ? " campaign=" + attr.utm_campaign : "");
      }

      function finishUi() {
        if (window.EER && EER.cart) {
          EER.cart.completeLead(leadPayload);
        }
        $("lead-success").hidden = false;
        form.querySelectorAll("fieldset, .lead-actions, #estimate-panel, #lead-run-estimate").forEach(function (el) {
          if (el) el.hidden = true;
        });
      }

      function mailtoFallback() {
        var body =
          "Instant estimate lead%0A" +
          "Address: " + encodeURIComponent(data.address) + "%0A" +
          "Home size: " + encodeURIComponent(data.sizeKey) + "%0A" +
          "Reason: " + encodeURIComponent(reasonLabel(data.reason)) + "%0A" +
          "Estimate: " + encodeURIComponent(rangeText) + "%0A" +
          "Name: " + encodeURIComponent(data.name) + "%0A" +
          "Phone: " + encodeURIComponent(data.phone) + "%0A" +
          "Email: " + encodeURIComponent(data.email);
        window.location.href =
          "mailto:mdemo@georgeshs.com?subject=" +
          encodeURIComponent("Instant estimate — " + reasonLabel(data.reason)) +
          "&body=" +
          body;
      }

      var cfg = window.EER_TRACKING || {};
      var webhook = (cfg.leadWebhookUrl || "").trim();
      if (!webhook) {
        finishUi();
        mailtoFallback();
        return;
      }

      var headers = { "Content-Type": "application/json" };
      if (cfg.leadWebhookToken) {
        headers.Authorization = "Bearer " + cfg.leadWebhookToken;
      }

      fetch(webhook, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(leadPayload),
        mode: "cors",
        keepalive: true,
      })
        .then(function (res) {
          finishUi();
          if (!res.ok) mailtoFallback();
        })
        .catch(function () {
          finishUi();
          mailtoFallback();
        });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
