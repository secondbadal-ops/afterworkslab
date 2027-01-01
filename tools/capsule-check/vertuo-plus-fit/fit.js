(function(){
 'use strict';
 const $=id=>document.getElementById(id),form=$('vertuo-plus-fit'),result=$('fit-result');
 const models={small:{side:[220,349,325],rear:[142,412,325]},large:{side:[232,359,325],rear:[142,423,325]}};
 const fields=['width','depth','height'],axes=['폭','깊이','높이'];
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'capsule-check',...params});};
 form.addEventListener('input',()=>result.textContent='');form.addEventListener('change',()=>result.textContent='');
 function read(id){const el=$(id),n=el.valueAsNumber;return el.value.trim()&&el.validity.valid&&Number.isFinite(n)&&n>=1&&n<=500?Math.round(n*10):null;}
 function cm(mm){return (Math.abs(mm)/10).toFixed(1)+'cm';}
 function check(space,need){const gaps=space.map((n,i)=>n-need[i]);return {gaps,ok:gaps.every(n=>n>=0),tight:gaps.some(n=>n===0)};}
 function line(prefix,r){
  const status=!r.ok?'표기 치수 초과':r.tight?'표기 치수 일치 (일부 방향 여유 없음)':'표기 치수 이내';
  return prefix+': '+status+'\n'+r.gaps.map((n,i)=>axes[i]+' '+(n<0?cm(n)+' 부족':n===0?'여유 0cm':cm(n)+' 남음')).join(' · ');
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();result.textContent='';
  const variant=$('variant').value;if(!variant){result.textContent='설명서와 일치하는 구성을 선택하세요.';$('variant').focus();return;}
  if(!Object.hasOwn(models,variant)){result.textContent='판정 보류: 정확한 모델과 물통 방향별 공식 치수를 먼저 확인하세요.';event('vertuo_plus_fit_check',{variant:'unknown',outcome:'hold'});return;}
  const space=fields.map(read),bad=space.indexOf(null);if(bad!==-1){result.textContent=axes[bad]+'에 1~500cm 범위의 소수점 한 자리 이내 숫자를 입력하세요.';$(fields[bad]).focus();return;}
  const model=models[variant],side=check(space,model.side),rear=check(space,model.rear);
  const outcome=side.ok&&rear.ok?'both':side.ok?'side':rear.ok?'rear':'none';
  const summary={both:'두 방향 모두 표기 치수 이내',side:'물통 옆 방향만 표기 치수 이내',rear:'물통 뒤 방향만 표기 치수 이내',none:'두 방향 모두 표기 치수 초과'}[outcome];
  result.textContent=[summary,line('물통 옆',side),line('물통 뒤',rear),'실제 사용 가능 여부는 미확정: 헤드 개방·물통 탈착·코드 및 설치 여유를 별도 확인하세요.'].join('\n\n');
  event('vertuo_plus_fit_check',{variant,outcome});
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('vertuo_plus_to_capsule',{destination:a.dataset.next})));
})();
