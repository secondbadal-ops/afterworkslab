(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const form=$('blanket-dryer-check'),result=$('dryer-result'),ids=['care','cycle','manual'];
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...params});};
 const clear=()=>{result.textContent='';form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));};
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 function show(outcome,text){
   result.textContent=text;
   event('blanket_dryer_label_check',{outcome});
 }
 form.addEventListener('submit',e=>{
   e.preventDefault();clear();
   const care=$('care').value,cycle=$('cycle').value,manual=$('manual').value;
   // 명시적인 금지 조건은 미입력보다 우선합니다.
   if(care==='no'){show('blocked_label','기계 건조 금지: 저온 코스라도 건조기에 넣지 마세요. 라벨이 지정한 다른 관리법을 따르세요.');return;}
   if(cycle==='no'||manual==='no'){show('blocked_manual','모델 또는 이불의 제한 조건에 해당합니다. 이 조건으로 건조하지 마세요. 제조사 안내를 다시 확인하세요.');return;}
   for(const id of ids){const el=$(id);if(!el.value){el.setAttribute('aria-invalid','true');result.textContent=el.labels[0].textContent+'을(를) 선택하세요.';el.focus();return;}}
   if(care==='natural'||care==='unknown'){show('hold_label','기계 건조 가능 표시가 확인되지 않아 판정을 보류합니다. 자연 건조 표시는 해당 표시대로 따르고, 기계 건조 전에 제조사에 확인하세요.');return;}
   if(cycle==='high'||(care==='mild'&&cycle==='normal')){show('blocked_cycle','선택한 코스가 라벨의 건조 조건과 맞지 않습니다. 이 코스로 진행하지 마세요. 더 약한 코스의 조건을 설명서에서 확인하세요.');return;}
   if(manual!=='yes'||cycle==='unknown'){show('hold_manual','건조기 코스 또는 이불 조건이 미확인입니다. 제조사 설명서에서 부피·중량·소재·열 및 건조 방식 조건을 확인할 때까지 판정을 보류합니다.');return;}
   if((care==='mild'&&cycle==='mild')||(care==='normal'&&['mild','normal'].includes(cycle))){
     show('label_match','입력한 라벨과 코스 조건은 서로 일치합니다. 모든 제조사 조건이 실제로 충족되는지 다시 확인하세요. 건조 결과 및 안전을 보증하지 않습니다.');return;
   }
   show('hold_manual','설명서 조건 확인이 필요합니다.');
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('dryer_label_to_bedding',{destination:a.dataset.next})));
})();
