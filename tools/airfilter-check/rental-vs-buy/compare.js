(function(){
  'use strict';
  const form=document.getElementById('rental-compare');
  const result=document.getElementById('compare-result');
  const ids=['months','monthly-total','rent-extra','ownership','purchase','first','cycle','set-price','buy-extra'];
  const fields=ids.map(id=>document.getElementById(id));
  const money=n=>n.toLocaleString('ko-KR')+'원';
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'airfilter-check',...params});};
  const clear=()=>{result.textContent='';};
  form.addEventListener('input',clear);form.addEventListener('change',clear);
  document.getElementById('example').addEventListener('click',()=>{
    [36,720000,0,'own',350000,'included',12,60000,0].forEach((n,i)=>fields[i].value=n);
    result.textContent='가상 예시입니다. 실제 견적 금액과 필터 조건을 입력한 뒤 비교하세요.';
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();clear();
    const invalid=fields.find(f=>!f.value.trim()||!f.validity.valid||(f.type==='number'&&!Number.isFinite(f.valueAsNumber)));
    if(invalid){result.textContent='빈칸 또는 범위를 벗어난 값이 있습니다. 실제 견적 조건을 입력하세요.';invalid.focus();return;}
    const [months,monthly,extra,own,buy,first,cycle,price,buyExtra]=fields.map(f=>f.type==='number'?f.valueAsNumber:f.value);
    const changes=Math.floor((months-1)/cycle);
    const sets=changes+(first==='separate'?1:0);
    const rent=monthly+extra, buyTotal=buy+sets*price+buyExtra, diff=rent-buyTotal;
    const outcome=diff>0?'buy_lower':diff<0?'rent_lower':'equal';
    const ownership=own==='own'?'렌탈 완납 후 소유권 이전으로 입력했습니다.':'렌탈 종료 시 소유권/인수 비용이 다르거나 미확인입니다. 동일 소유 조건의 비교는 보류하세요.';
    const lines=[
      months+'개월 기준 · 렌탈 총 결제액 '+money(rent)+' (월평균 약 '+money(Math.round(rent/months))+')',
      '일시불 구매 총 결제액 '+money(buyTotal)+' (월평균 약 '+money(Math.round(buyTotal/months))+')',
      '교체 '+changes+'회 · 별도 필터 구매 총 '+sets+'세트 · '+money(sets*price),
      diff>0?'입력한 구매 쪽 결제액이 '+money(diff)+' 적습니다.':diff<0?'입력한 렌탈 쪽 결제액이 '+money(-diff)+' 적습니다.':'입력한 양쪽 결제액이 같습니다.',
      ownership+' 가격 차이만 비교한 값이며 케어·보증·전기 등은 별도입니다.'
    ];
    lines.forEach((line,i)=>{const node=document.createElement(i===3?'h2':'p');node.textContent=line;result.append(node);});
    event('airfilter_rental_buy_compare',{outcome,ownership:own});
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('rental_to_filter',{destination:a.dataset.next})));
})();
