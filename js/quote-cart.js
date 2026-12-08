/**
 * Landing-page quote "cart" — package select → details → contact.
 * Fires AddToCart / InitiateCheckout / Lead via EER.cart; abandon on leave.
 */
(function () {
  var PACKAGES = [
    {
      id: "free_inspection",
      name: "Free Roof Inspection",
      value: 0,
      blurb: "On-site inspection + photo report. No obligation.",
    },
    {
      id: "storm_claim_assist",
      name: "Storm Claim Assist Package",
      value: 1,
      blurb: "Damage docs, adjuster meeting support, supplement help.",
    },
    {
      id: "full_replacement_quote",
      name: "Full Replacement Quote",
      value: 1,
      blurb: "Layer-by-layer estimate for energy-efficient roof systems.",
    },
  ];

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function renderPackages(root) {
    root.innerHTML = PACKAGES.map(function (p) {
      return (
        '<button type="button" class="quote-pkg" data-id="' +
        p.id +
        '" data-name="' +
        p.name +
        '" data-value="' +
        p.value +
        '">' +
        "<strong>" +
        p.name +
        "</strong>" +
        "<span>" +
        p.blurb +
        "</span>" +
        "</button>"
      );
    }).join("");
  }

  function setStep(n) {
    document.querySelectorAll("[data-quote-step]").forEach(function (el) {
      el.hidden = String(el.getAttribute("data-quote-step")) !== String(n);
    });
    document.querySelectorAll("[data-step-indicator]").forEach(function (el) {
      var s = Number(el.getAttribute("data-step-indicator"));
      el.classList.toggle("is-active", s === n);
      el.classList.toggle("is-done", s < n);
    });
  }

  function selectedSummary() {
    var cart = window.EER && EER.cart.read();
    var el = $("#quote-selected");
    if (!el) return;
    if (!cart || !cart.items.length) {
      el.textContent = "No package selected yet.";
      return;
    }
    el.textContent = cart.items.map(function (i) {
      return i.name;
    }).join(", ");
  }

  function boot() {
    var pkgRoot = $("#quote-packages");
    if (!pkgRoot || !window.EER) return;

    renderPackages(pkgRoot);
    selectedSummary();

    var existing = EER.cart.read();
    if (existing && existing.status === "open" && existing.step === "checkout") {
      setStep(2);
    } else if (existing && existing.status === "open" && existing.items.length) {
      setStep(1);
    } else {
      setStep(1);
    }

    pkgRoot.addEventListener("click", function (e) {
      var btn = e.target.closest(".quote-pkg");
      if (!btn) return;
      pkgRoot.querySelectorAll(".quote-pkg").forEach(function (b) {
        b.classList.remove("is-selected");
      });
      btn.classList.add("is-selected");
      EER.cart.addToCart({
        id: btn.getAttribute("data-id"),
        name: btn.getAttribute("data-name"),
        value: btn.getAttribute("data-value"),
      });
      selectedSummary();
      $("#quote-to-details").disabled = false;
    });

    $("#quote-to-details").addEventListener("click", function () {
      var cart = EER.cart.read();
      if (!cart || !cart.items.length) return;
      setStep(2);
    });

    $("#quote-to-contact").addEventListener("click", function () {
      var town = $("#quote-town").value.trim();
      var issue = $("#quote-issue").value;
      if (!town) {
        $("#quote-town").focus();
        return;
      }
      EER.cart.initiateCheckout({ town: town, issue: issue });
      selectedSummary();
      setStep(3);
    });

    $("#quote-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#quote-name").value.trim();
      var phone = $("#quote-phone").value.trim();
      var email = $("#quote-email").value.trim();
      if (!name || !phone) return;

      var cart = EER.cart.read() || { items: [] };
      var pkg = (cart.items[0] && cart.items[0].name) || "Free Roof Inspection";
      var town = cart.town || "";
      var issue = cart.issue || "";
      var body =
        "Quote request via landing page%0A" +
        "Package: " +
        encodeURIComponent(pkg) +
        "%0A" +
        "Town: " +
        encodeURIComponent(town) +
        "%0A" +
        "Issue: " +
        encodeURIComponent(issue) +
        "%0A" +
        "Name: " +
        encodeURIComponent(name) +
        "%0A" +
        "Phone: " +
        encodeURIComponent(phone) +
        "%0A" +
        "Email: " +
        encodeURIComponent(email);

      EER.cart.completeLead({ name: name, phone: phone, email: email });
      setStep(4);
      // Prefer mailto handoff until CRM webhook is wired
      window.location.href =
        "mailto:mdemo@georgeshs.com?subject=" +
        encodeURIComponent("Landing quote — " + pkg) +
        "&body=" +
        body;
    });

    document.querySelectorAll("[data-quote-back]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setStep(Number(btn.getAttribute("data-quote-back")));
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
