(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const form=$('pad-rotation-check'), result=$('rotation-result');
  const limits={beds:[1,10],interval:[1,365],turnaround:[1,8760],owned:[0,10000],price:[1,100000000]};
  const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...params});};
  const read=id=>{
    const el=$(id), raw=el.value.trim(), [min,max]=limits[id];
    if(!raw&&!el.validity.badInput&&id==='price')return null;
    const n=Number(raw);
    if(!raw||el.validity.badInput||!Number.isSafeInteger(n)||n<min||n>max)throw Error(id);
    return n;
  };
  const won=n=>n.toLocaleString('ko-KR')+'원';
  const clear=()=>{result.textContent='';form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));};
  form.addEventListener('input',clear);
  form.addEventListener('submit',e=>{
    e.preventDefault();clear();
    let beds,interval,turnaround,owned,price;
    try{beds=read('beds');interval=read('interval');turnaround=read('turnaround');owned=read('owned');price=read('price');}
    catch(err){
      const id=err.message;
      if(!Object.hasOwn(limits,id))throw err;
      const el=$(id),[min,max]=limits[id];
      el.setAttribute('aria-invalid','true');
      result.textContent=el.labels[0].textContent+': '+min+'~'+max+' 사이의 정수를 입력하세요.';
      el.focus();return;
    }
    const each=1+Math.ceil(turnaround/(interval*24)), total=beds*each;
    const buy=Math.max(0,total-owned), spare=Math.max(0,owned-total);
    const lines=['한 침대당 최소 '+each+'장','전체 최소 필요 '+total+'장','추가 구매 '+buy+'장'];
    if(spare)lines.push('필요 수량보다 '+spare+'장 더 보유 중');
    if(price!==null)lines.push('추가 구매 예상액 '+won(buy*price)+' (배송비 제외)');
    else if(!buy)lines.push('추가 구매 예상액 0원');
    else lines.push('가격 미입력: 추가 결제액 계산 보류');
    if(turnaround%(interval*24)===0)lines.push('건조 완료와 교체 시각이 같습니다. 사용 시점까지 완전히 마르지 않으면 더 긴 시간을 넣으세요.');
    result.textContent=lines.join('\n');
    event('pad_rotation_plan',{outcome:buy?'shortage':'enough'});
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('pad_rotation_to_bedding',{destination:a.dataset.next})));
})();
