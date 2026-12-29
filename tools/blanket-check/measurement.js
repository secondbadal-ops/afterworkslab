// 이불 맞나? 측정 — GA4 초기화 + 제휴 링크 클릭 이벤트 위임 (먼지봉투 맞나?와 같은 측정 ID·이벤트명)
(function () {
  var MEASUREMENT_ID = 'G-TNNYVBCH7Q';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, { anonymize_ip: true });

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-affiliate]');
    if (!link) return;
    gtag('event', 'affiliate_click', {
      tool_id: 'blanket-check',
      affiliate: link.getAttribute('data-affiliate'),
      product: link.getAttribute('data-product') || '',
      link_url: link.href,
      page_path: window.location.pathname
    });
  });
})();
