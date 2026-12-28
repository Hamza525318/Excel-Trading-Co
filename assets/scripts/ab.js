// A/B test: the Quick-Actions bar (Add to Quote / WhatsApp / jump to sizes) under the page hero.
// Loaded in <head> (not deferred) so the bar is hidden before first paint, with no flicker.
//   Variant "shown"  = bar visible (control)
//   Variant "hidden" = bar removed
// Each visitor is assigned once at random (50/50) and keeps that variant on every page and visit.
// Preview either variant with ?ab_bar=shown or ?ab_bar=hidden (this also pins it for your browser).
// To end the test: remove this script tag from the pages and delete the bars you don't keep.
(function () {
  var EXPERIMENT = 'quick_bar_2026_12';
  var KEY = 'excel_ab_' + EXPERIMENT;
  var VARIANTS = ['shown', 'hidden'];

  var variant = null;
  try {
    var forced = new URLSearchParams(location.search).get('ab_bar');
    if (VARIANTS.indexOf(forced) !== -1) localStorage.setItem(KEY, forced);
    variant = localStorage.getItem(KEY);
    if (VARIANTS.indexOf(variant) === -1) {
      variant = VARIANTS[Math.random() < 0.5 ? 0 : 1];
      localStorage.setItem(KEY, variant);
    }
  } catch (e) {
    // Storage blocked: keep the page as it was and leave this visitor out of the test.
    return;
  }

  if (variant === 'hidden') {
    var style = document.createElement('style');
    style.textContent = '[data-ab="quick-bar"]{display:none!important}';
    document.head.appendChild(style);
  }

  // quote.js reads this to tag the enquiry in the Website Enquiries sheet.
  window.EXCEL_AB = { experiment: EXPERIMENT, variant: variant };

  if (typeof gtag === 'function') {
    // Every later GA event on this page (quote_open, quote_submit, contact_click...) carries the variant.
    gtag('set', { ab_quick_bar: variant });
    gtag('event', 'experiment_impression', { experiment_id: EXPERIMENT, variant_id: variant, page_path: location.pathname });
  }
})();
