// SpotSeam measurement — GA4 init + anonymous usage events (same measurement ID as the other tools).
// Audio, file names, cue times and measured levels are never put in any event.
// The auto-running demo is reported with source_type 'demo' so weekly metrics can count
// only real local-file checks (source_type 'local_wav').
(function () {
  var MEASUREMENT_ID = 'G-RK33Z9GQX3';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID);
  window.spotseamMeasure = function (name, params) {
    var payload = { page_path: window.location.pathname };
    if (params) { for (var key in params) payload[key] = params[key]; }
    gtag('event', name, payload);
  };
})();
