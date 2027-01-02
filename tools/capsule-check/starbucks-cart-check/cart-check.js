(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('starbucks-cart-check'),result=$('cart-result'),box=$('approved-buy'),aff=$('approved-link');
 const approved='https://link.coupang.com/a/jMyhREsEyi';
 const products={
  house50:['original','house'], 'house-original':['original','house'], 'house-dolce':['dolce','house'], 'house-neo':['neo','house'],
  'pike-original':['original','pike'], 'pike-vertuo':['vertuo','pike'], 'pike-dolce':['dolce','pike']
 };
 const machines=new Set(['original','vertuo','dolce','neo']),flavors=new Set(['house','pike','any']);
 const event=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool:'capsule-check',tool_id:'capsule-check',...fields});};
 function clear(){result.textContent='';box.hidden=true;aff.removeAttribute('href');}
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 function classify(m,f,c){
  if(!Object.hasOwn(products,c))return ['hold','판정 보류 · 지원 상품 및 실제 포장 확인 필요'];
  const [system,taste]=products[c];
  if(system!==m)return ['wrong_system','구매 제외 · 머신 규격 불일치'];
  if(f!=='any'&&f!==taste)return ['wrong_flavor','구매 제외 · 원하는 커피 이름 불일치'];
  return ['match','입력 기준 일치 · 머신 규격과 커피 이름 모두 일치'];
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();
  const m=$('machine').value,f=$('flavor').value,a=$('candidate-a').value,b=$('candidate-b').value;
  if(!machines.has(m)||!flavors.has(f)||!a){
   result.textContent='판정 보류: 내 머신 규격, 원하는 커피, 상품 A 포장을 선택하세요.';
   event('starbucks_cart_check',{system:machines.has(m)?m:'unknown',flavor:flavors.has(f)?f:'unknown',outcome:'hold'});return;
  }
  const candidates=b?[[a,'A'],[b,'B']]:[[a,'A']];
  const decisions=candidates.map(([c,label])=>({c,label,verdict:classify(m,f,c)}));
  const matches=decisions.filter(d=>d.verdict[0]==='match');
  const outcome=matches.length?'match':decisions.some(d=>d.verdict[0]==='hold')?'hold':'mismatch';
  result.textContent=decisions.map(d=>'상품 '+d.label+': '+d.verdict[1]).join('\n')+'\n'+(matches.length?'확인된 구매 후보 '+matches.length+'개. 선택 상품의 최종 포장과 수량을 재확인하세요.':'확인된 구매 후보 0개. 일치 상품을 찾기 전 주문하지 마세요.');
  if(matches.some(d=>d.c==='house50')){aff.href=approved;box.hidden=false;}
  event('starbucks_cart_check',{system:m,flavor:f,outcome,a_status:decisions[0].verdict[0],b_status:b?decisions[1].verdict[0]:'skipped'});
 });
 aff.addEventListener('click',()=>{if(!box.hidden&&aff.getAttribute('href')===approved)event('affiliate_click',{product:'STARBUCKS_HOUSE_BLEND_ORIGINAL',model:'nespresso-original',placement:'starbucks-cart-check'});});
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('starbucks_cart_to_capsule',{destination:a.dataset.next})));
})();
