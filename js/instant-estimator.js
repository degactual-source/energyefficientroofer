/**
 * Instant public estimate range from address + optional size hint.
 * Uses the same sell target as the inspection-deck pricebook ($700/sq base)
 * and shows a RANGE only — never an exact quote.
 */
(function (w) {
  var BASE_PER_SQ = 700; // aligned with eer-inspection-deck pricebook
  var LOW_MULT = 0.88;
  var HIGH_MULT = 1.18;

  // Typical CT/Westchester roof squares when only living area is known (~1.1–1.4× footprint)
  var SIZE_PRESETS = {
    small: { label: "Under 1,500 sq ft living", squares: 18 },
    medium: { label: "1,500–2,500 sq ft living", squares: 25 },
    large: { label: "2,500–3,500 sq ft living", squares: 32 },
    xl: { label: "Over 3,500 sq ft living", squares: 40 },
    unknown: { label: "Not sure", squares: 25 },
  };

  var REASON_MULTIPLIER = {
    repair: 0.22, // partial scope — show as repair band of full replace
    replacement: 1,
    storm: 1,
    inspection: 0, // free inspection — no dollar range
    gutters: 0.12,
    solar: 1.05,
    other: 1,
  };

  function money(n) {
    return Math.round(n / 100) * 100;
  }

  function estimate(opts) {
    opts = opts || {};
    var reason = opts.reason || "replacement";
    var sizeKey = opts.sizeKey || "unknown";
    var preset = SIZE_PRESETS[sizeKey] || SIZE_PRESETS.unknown;
    var squares = Number(opts.squares) || preset.squares;
    var mult = REASON_MULTIPLIER[reason];
    if (mult == null) mult = 1;

    if (reason === "inspection" || mult === 0) {
      return {
        kind: "inspection",
        squares: squares,
        sizeLabel: preset.label,
        low: 0,
        high: 0,
        mid: 0,
        label: "Free on-site inspection — $0 today",
        note: "Exact scope and pricing after we measure your roof at " + (opts.address || "your address") + ".",
      };
    }

    var base = squares * BASE_PER_SQ * mult;
    var low = money(base * LOW_MULT);
    var high = money(base * HIGH_MULT);
    var mid = money((low + high) / 2);
    var kindLabel =
      reason === "repair"
        ? "Typical repair / partial scope range"
        : reason === "gutters"
          ? "Typical gutter / edge-system range"
          : "Typical full-system replacement range";

    return {
      kind: "range",
      squares: squares,
      sizeLabel: preset.label,
      low: low,
      high: high,
      mid: mid,
      label: kindLabel,
      note:
        "Instant estimate for ~" +
        squares +
        " squares (from home size). Final price comes from a measured roof and inspection at " +
        (opts.address || "the property") +
        ". Not a binding quote.",
    };
  }

  function formatRange(est) {
    if (!est) return "";
    if (est.kind === "inspection") return est.label;
    return (
      "$" +
      est.low.toLocaleString() +
      " – $" +
      est.high.toLocaleString()
    );
  }

  w.EER_ESTIMATOR = {
    SIZE_PRESETS: SIZE_PRESETS,
    estimate: estimate,
    formatRange: formatRange,
    BASE_PER_SQ: BASE_PER_SQ,
  };
})(window);
