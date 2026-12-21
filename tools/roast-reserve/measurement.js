// 로스트리저브 측정 — GA4 초기화 + 비식별 사용 이벤트 (다른 도구와 같은 측정 ID)
// 입력한 재고·주문 값과 이름은 어떤 이벤트에도 넣지 않는다.
(function () {
  var MEASUREMENT_ID = 'G-RK33Z9GQX3';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, { anonymize_ip: true });
  window.roastMeasure = function (name) {
    gtag('event', name, { page_path: window.location.pathname });
  };
})();
