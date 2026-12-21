// benefit-check 측정 — GA4 초기화 (입력값·식별정보 미수집)
(function () {
  var MEASUREMENT_ID = 'G-RK33Z9GQX3';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, { anonymize_ip: true });
})();
