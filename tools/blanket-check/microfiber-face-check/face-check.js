(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('microfiber-face-check'),result=$('face-result'),box=$('buy-options'),buy=$('buy');
 const products={ss:['슈퍼싱글','blanket-ss','https://link.coupang.com/a/jEJB89A3oa'],queen:['퀸','blanket-queen','https://link.coupang.com/a/jEJKNuOhrM'],king:['킹','blanket-king','https://link.coupang.com/a/jEJTiDrp4S']};
 const emit=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...fields});};
 const won=n=>n.toLocaleString('ko-KR')+'원';
 function clear(){result.textContent='';box.hidden=true;buy.removeAttribute('href');delete buy.dataset.product;buy.textContent='';form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));}
 function sync(){const compare=$('count').value==='2';$('b-fields').hidden=!compare;$('b-fields').disabled=!compare;}
 $('count').addEventListener('change',sync);form.addEventListener('input',clear);form.addEventListener('change',clear);sync();
 function read(p,kind,goal){
  const get=k=>$(p+'-'+k).value,raw=get('price'),el=$(p+'-price'),price=raw?el.valueAsNumber:null;
  if(el.validity.badInput||(raw&&(!el.validity.valid||!Number.isFinite(price))))throw Error(p+'-price');
  let missing=[],unknown=[];
  function need(value,wanted,label){if(!value)unknown.push(label+' 미확인');else if(value!==wanted)missing.push(label+' 불일치');}
  need(get('kind'),kind,'구성');need(get('inner'),'micro','안감');need(get('fit'),'yes','치수');
  if(goal==='both')need(get('outer'),'micro','겉감');
  if(goal==='mixed')need(get('outer'),'other','겉감');
  const status=missing.length?'mismatch':unknown.length?'hold':'match';
  return {status,price,details:[...missing,...unknown]};
 }
 function describe(label,candidate){return label+': '+({match:'입력한 요구 조건 충족',mismatch:'불일치',hold:'판정 보류'}[candidate.status])+(candidate.details.length?' · '+candidate.details.join(' / '):'')+(candidate.price!==null?'\n결제액 '+won(candidate.price):'');}
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();const kind=$('kind').value,goal=$('goal').value,count=$('count').value;
  let a,b=null;
  try{a=read('a',kind,goal);if(count==='2')b=read('b',kind,goal);}
  catch(err){const el=$(err.message);if(!el)throw err;el.setAttribute('aria-invalid','true');result.textContent='결제액은 비워 두거나 1~10,000,000원 사이의 정수로 입력하세요.';el.focus();emit('microfiber_face_check',{goal,kind,outcome:'invalid'});return;}
  const matches=[a,b].filter(c=>c&&c.status==='match').length;
  const lines=[describe('A',a)];
  if(b){lines.push(describe('B',b));if(matches===2&&a.price!==null&&b.price!==null)lines.push(a.price===b.price?'입력 결제액 동일':(a.price<b.price?'A':'B')+'가 '+won(Math.abs(a.price-b.price))+' 저렴 (입력 조건 충족 후보끼리 비교)');else if(matches===2)lines.push('두 결제액을 입력하면 비용 비교 가능');else lines.push('불일치·미확인 후보를 저렴하다는 이유로 추천하지 않습니다.');}
  if(matches===0)lines.push('판매 상세에 확인되지 않은 조건을 먼저 문의하세요.');
  lines.push('원단 표기 대조일 뿐 보온·촉감·뒤집어 사용 가능 여부는 별도 확인하세요.');
  result.textContent=lines.join('\n');
  const key=$('size').value;
  if(matches>0&&kind==='filled'&&Object.hasOwn(products,key)){const [label,product,url]=products[key];buy.href=url;buy.dataset.product=product;buy.textContent='쿠팡에서 '+label+' 이불 후보 보기 (극세사·구성 별도 확인)';box.hidden=false;}
  emit('microfiber_face_check',{goal,kind,outcome:b?'compare_'+matches:a.status,a_status:a.status,b_status:b?b.status:'not_used'});
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>emit('microfiber_face_to_bedding',{destination:a.dataset.next})));
})();
