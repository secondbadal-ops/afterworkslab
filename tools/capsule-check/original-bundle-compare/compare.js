(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('original-bundle-compare'),result=$('bundle-result'),guide=$('bundle-guide');
 const event=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'capsule-check',...fields});};
 const fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2});
 const won=n=>fmt(n)+'원';
 const clear=()=>{result.textContent='';guide.hidden=true;};
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 const integer=(id,min,max)=>{
  const raw=$(id).value.trim();if(!/^\d+$/.test(raw))return null;
  const n=Number(raw);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;
 };
 const read=p=>{
  const qty=integer(p+'-qty',1,10000),wanted=integer(p+'-wanted',0,10000),
   price=integer(p+'-price',1,10000000),discount=integer(p+'-discount',0,10000000),shipping=integer(p+'-shipping',0,10000000);
  if([qty,wanted,price,discount,shipping].includes(null)||wanted>qty||discount>price)return null;
  return {qty,wanted,total:price-discount+shipping};
 };
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();
  if($('machine').value!=='original'||$('a-format').value!=='original'||$('b-format').value!=='original'){
   result.textContent='판정 보류: 내 머신과 두 상품 모두 오리지널 규격인지 확인하세요. 다른 규격이나 미확인 옵션은 가격이 낮아도 추천하지 않습니다.';
   event('original_bundle_compare',{outcome:'format_hold'});return;
  }
  const a=read('a'),b=read('b');
  if(!a||!b){result.textContent='입력 오류: 모든 수량·금액을 정수로 채우세요. 마실 수량은 전체 이하, 할인액은 상품 합계 이하입니다. 할인·배송비가 없으면 0을 입력하세요.';return;}
  const describe=(key,v)=>key+' 결제액 '+won(v.total)+' / 전체 개당 '+won(v.total/v.qty)+' / 마실 '+fmt(v.wanted)+'개 / 실사용 개당 '+(v.wanted?won(v.total/v.wanted):'계산 불가');
  if(!a.wanted||!b.wanted){result.textContent=describe('A',a)+'\n'+describe('B',b)+'\n판정 보류: 마실 캡슐이 0개인 후보는 실사용 가격을 비교할 수 없습니다.';event('original_bundle_compare',{outcome:'no_usable'});return;}
  const d=a.total*b.wanted-b.total*a.wanted;
  const outcome=d<0?'a':d>0?'b':'tie';
  const unitDiff=Math.abs(a.total/a.wanted-b.total/b.wanted);
  const gap=unitDiff<0.01&&outcome!=='tie'?'0.01원 미만':won(unitDiff);
  const cash=a.total===b.total?'실제 결제액은 같습니다.':(a.total<b.total?'A':'B')+'가 실제 결제액 '+won(Math.abs(a.total-b.total))+' 적습니다.';
  result.textContent=describe('A',a)+'\n'+describe('B',b)+'\n'+(outcome==='tie'?'실사용 개당가는 같습니다.':outcome.toUpperCase()+'가 실사용 개당 '+gap+' 저렴합니다.')+'\n'+cash+'\n두 후보의 맛·품질·소비기한은 별도로 확인하세요.';
  guide.hidden=false;
  event('original_bundle_compare',{outcome});
 });
 guide.addEventListener('click',()=>{if(!guide.hidden)event('original_bundle_to_capsule',{destination:'purchase_guide'});});
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('original_bundle_to_capsule',{destination:a.dataset.next})));
})();
