(function(){
  'use strict';
  const $=id=>document.getElementById(id),form=$('blanket-set-compare'),result=$('set-result');
  const labels={comforter:'완제품 이불·차렵',cover:'이불커버',insert:'이불솜',pad:'침대패드',pillowcase:'베개커버',pillow:'베개솜'};
  const keys=Object.keys(labels),money=n=>n.toLocaleString('ko-KR')+'원';
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'blanket-check',...params});};
  const clear=()=>{result.textContent='';};form.addEventListener('input',clear);form.addEventListener('change',clear);
  $('example').addEventListener('click',()=>{
    $('verified').value='yes';
    const example=[[1,1,60000],[0,0,''],[0,0,''],[1,0,30000],[2,1,10000],[0,0,'']];
    keys.forEach((key,i)=>['need','included','price'].forEach((type,j)=>$(key+'-'+type).value=example[i][j]));
    $('set-price').value=65000;$('ship-set').value=3000;$('ship-single').value=0;
    result.textContent='가상 예시입니다. 실제 상품 구성과 가격으로 바꾼 뒤 계산하세요.';
  });
  const valid=f=>f.value.trim()&&f.validity.valid&&Number.isFinite(f.valueAsNumber);
  function fail(field){result.textContent='필수 수량·가격·배송비에 유효한 정수를 입력하세요. 없는 수량이나 확인된 무료 배송은 0으로 입력합니다.';field.focus();}
  form.addEventListener('submit',e=>{
    e.preventDefault();clear();
    if($('verified').value!=='yes'){result.textContent='품목 종류·치수·비교 조건 확인 전 금액 비교를 보류합니다.';event('blanket_set_compare',{outcome:'hold_spec'});$('verified').focus();return;}
    const rows=[];
    for(const key of keys){
      const need=$(key+'-need'),included=$(key+'-included'),price=$(key+'-price');
      if(!valid(need)){fail(need);return;}if(!valid(included)){fail(included);return;}
      if((need.valueAsNumber>0||price.value.trim())&&!valid(price)){fail(price);return;}
      const n=need.valueAsNumber,i=included.valueAsNumber,p=need.valueAsNumber>0?price.valueAsNumber:0;
      rows.push({key,n,i,p,missing:Math.max(n-i,0),surplus:Math.max(i-n,0)});
    }
    if(!rows.some(r=>r.n>0)){result.textContent='구매할 필요 수량을 하나 이상 입력하세요.';return;}
    const extras=['set-price','ship-set','ship-single'].map($),bad=extras.find(f=>!valid(f));if(bad){fail(bad);return;}
    const [set,shippingSet,shippingSingle]=extras.map(f=>f.valueAsNumber);
    const missingCost=rows.reduce((sum,r)=>sum+r.missing*r.p,0),allCost=rows.reduce((sum,r)=>sum+r.n*r.p,0);
    const setTotal=set+missingCost+shippingSet,singleTotal=allCost+shippingSingle,diff=singleTotal-setTotal;
    const outcome=diff>0?'set_lower':diff<0?'single_lower':'equal';
    const list=(prop)=>rows.filter(r=>r[prop]>0).map(r=>labels[r.key]+' '+r[prop]+'개').join(' · ')||'없음';
    const lines=[diff>0?'세트+부족품 결제액이 '+money(diff)+' 적습니다.':diff<0?'낱개 결제액이 '+money(-diff)+' 적습니다.':'두 방식의 결제액이 같습니다.',
      '세트+부족품 총 '+money(setTotal)+' (세트 '+money(set)+' + 추가품 '+money(missingCost)+' + 배송 '+money(shippingSet)+')',
      '전부 낱개 총 '+money(singleTotal)+' (상품 '+money(allCost)+' + 배송 '+money(shippingSingle)+')',
      '추가 구입할 품목: '+list('missing'),
      '필요 이상으로 포함된 맞는 품목: '+list('surplus')];
    lines.forEach((line,i)=>{const node=document.createElement(i===0?'h2':'p');node.textContent=line;result.append(node);});
    event('blanket_set_compare',{outcome,missing_kinds:rows.filter(r=>r.missing>0).length});
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('set_to_size',{destination:a.dataset.next})));
})();
