(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('lg-filter-order'),result=$('lg-result'),box=$('buy-options'),buy=$('buy');
 const models=new Set(['AS181DAW','AS281DAW']),plans=new Set(['now','later','none']),approved='https://link.coupang.com/a/jKbtAcctgW';
 const emit=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool:'airfilter-check',tool_id:'airfilter-check',...fields});};
 const won=n=>n.toLocaleString('ko-KR')+'원';
 function clear(){result.textContent='';box.hidden=true;buy.removeAttribute('href');delete buy.dataset.model;form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));}
 function sync(){const two=$('model').value==='AS281DAW';$('lower').hidden=!two;if(!two)$('bottom').value='';}
 $('model').addEventListener('change',()=>{$('top').value='';$('bottom').value='';$('stock').value='';$('option').value='';$('one').value='';$('two').value='';sync();clear();});
 form.addEventListener('input',clear);form.addEventListener('change',clear);sync();
 function read(id,optional=false){const el=$(id);if(optional&&!el.value&&!el.validity.badInput)return null;if(!el.value||!el.validity.valid||!Number.isFinite(el.valueAsNumber))throw Error(id);return el.valueAsNumber;}
 function report(lines,model,outcome,qty='unknown'){result.textContent=lines.join('\n');emit('lg_filter_order_plan',{model,outcome,now_qty:qty});}
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();const model=$('model').value,known=models.has(model),opt=$('option').value,top=$('top').value,bottom=$('bottom').value,ps=model==='AS281DAW'?[top,bottom]:[top];
  if(!known){report(['판정 보류: AS181DAW·AS281DAW 본체 모델을 확인하세요.'], 'unknown','hold');return;}
  if(opt==='no'){report(['주문 보류: PFSAJC01 대응 전체 교체용 필터·모델 조건이 다릅니다.'],model,'mismatch');return;}
  if(opt!=='yes'||ps.some(p=>!plans.has(p))){report(['판정 보류: 필터 옵션과 모든 적용 단의 교체 계획을 확인하세요.'],model,'hold');return;}
  let stock,one,two;
  try{stock=read('stock');one=read('one',true);two=read('two',true);}
  catch(err){const el=$(err.message);if(!el)throw err;el.setAttribute('aria-invalid','true');report([el.labels[0].textContent+': '+el.min+'~'+el.max+'의 정수를 입력하세요.'],model,'invalid');el.focus();return;}
  const due=ps.filter(p=>p==='now').length,later=ps.filter(p=>p==='later').length,now=Math.max(0,due-stock),remain=Math.max(0,stock-due),next=Math.max(0,later-remain),total=now+next;
  const lines=['지금 교체 예정 '+due+'개 / 다음 교체 예정 '+later+'개','보유 재고 '+stock+'개 → 지금 교체 후 재고 '+remain+'개','지금 추가 구매 '+now+'개 / 다음 추가 구매 '+next+'개','계획 기준 총 추가 구매 '+total+'개'];
  if(!now)lines.push('지금 필요한 추가 주문은 없습니다. 다음 교체분은 필요 시 다시 확인하세요.');
  if(total===0)lines.push('보유 재고로 입력한 계획을 충족합니다.');
  else if(total===1){if(one!==null)lines.push('필요한 1개 결제액 '+won(one));if(two!==null)lines.push('2개 구매 시 필요량보다 1개 많음 · '+won(two)+' (불필요한 선구매 비교용)');}
  else if(total===2){
   if(one!==null)lines.push('1개씩 두 번 주문 가정 '+won(2*one));
   if(two!==null)lines.push('2개 한 번에 주문 '+won(two));
   if(one!==null&&two!==null){const diff=2*one-two;lines.push(diff===0?'총 결제액 동일':(diff>0?'2개 한 주문':'1개씩 두 번')+'이 '+won(Math.abs(diff))+' 저렴 (동일 1개 결제액 가정)');if(now===1)lines.push('지금 1개 대신 2개 미리 주문 시 결제액 차이 '+(two>=one?'+':'−')+won(Math.abs(two-one))+' · 1개는 다음 교체용 보관');}
  }
  if(one===null&&two===null&&total>0)lines.push('가격 미입력: 수량만 비교했습니다.');
  report(lines,model,now>0?'buy_now':next>0?'later_only':'stock_ok',String(now));
  if(now>0){buy.href=approved;buy.dataset.model=model;box.hidden=false;}
 });
 buy.addEventListener('click',()=>{if(!box.hidden&&models.has(buy.dataset.model)&&buy.getAttribute('href')===approved)emit('affiliate_click',{filter_code:'PFSAJC01',model:buy.dataset.model,placement:'lg-filter-order-plan'});});
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>emit('lg_filter_order_to_hub',{destination:a.dataset.next})));
})();
