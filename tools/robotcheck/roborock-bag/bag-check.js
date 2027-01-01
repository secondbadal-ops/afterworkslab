(function(){
 'use strict';
 const $=id=>document.getElementById(id),form=$('roborock-bag-check'),result=$('bag-result'),source=$('source-result'),link=$('source-link');
 const a=['s8maxv','s8max','qrevo','qrevomaxv','qrevopro'],b=['s8pro','s8plus','s7maxv','s7max','s7pro','q8plus','q5pro','q5max'];
 const urls={a:'https://us.roborock.com/products/roborock-dust-bag-6pcs-for-q-revo',b:'https://us.roborock.com/products/dust-bag-6-pcs-for-s7-maxv-ultra-q5-auto-empty-dock'};
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'robotcheck',...params});};
 function clear(){result.textContent='';source.hidden=true;link.removeAttribute('href');form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));}
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 for(const id of ['model','candidate'])$(id).addEventListener('change',()=>{$('local').value='unknown';clear();});
 function fail(id){const el=$(id);el.setAttribute('aria-invalid','true');result.textContent=el.labels[0].textContent+'을(를) 선택하세요.';el.focus();}
 function show(model,expected,outcome,message){
   result.textContent=message;
   if(expected){link.href=urls[expected];source.hidden=false;}
   event('roborock_bag_match',{model,group:expected||'unknown',outcome});
 }
 form.addEventListener('submit',e=>{
   e.preventDefault();clear();
   const m=$('model').value,c=$('candidate').value,local=$('local').value;
   if(!m){fail('model');return;}
   if(!c){fail('candidate');return;}
   const group=a.includes(m)?'a':b.includes(m)?'b':null;
   const name=$('model').selectedOptions[0].textContent;
   const prefix=group?name+': 미국 공식 상품 적용 표기에서 '+group.toUpperCase()+'군에 해당합니다.\n':'';
   if(local==='no'){show(m,group,'blocked_local',prefix+'실제 도크 제외 또는 구매 옵션 불일치: 이 옵션의 주문 확인을 중단하세요.');return;}
   if(!group){show(m,null,'unknown_model','등록되지 않은 모델입니다. 다른 모델의 봉투 표기를 적용하지 않습니다. 해당 지역 제조사에 도크와 봉투 품번을 확인하세요.');return;}
   if(c==='unknown'){show(m,group,'hold_candidate',prefix+'후보 상품이 공식 두 제품 중 어느 쪽인지 미확인입니다. 판매자 공용 문구나 호환품 표기만으로 주문 적합을 확정하지 않습니다.');return;}
   if(c!==group){show(m,group,'not_listed',prefix+'선택한 '+c.toUpperCase()+'군의 미국 공식 적용 목록에 해당 모델이 명시된 것으로 확인되지 않습니다. 이 옵션은 보류하고 제조사 자료를 다시 확인하세요.');return;}
   if(local!=='yes'){show(m,group,'hold_local',prefix+'공식 상품군은 일치하지만 실제 판매 지역·도크·봉투 옵션 확인이 남았습니다. 한국 판매 상품의 호환은 확정하지 않습니다.');return;}
   show(m,group,'matched_label',prefix+'공식 상품군이 일치하며 지역별 정품 옵션을 직접 확인했다고 입력했습니다. 주문 전 판매 옵션의 실제 품번을 재확인하세요. 표시 대조 결과이며 실제 호환이나 정품 여부를 보증하지 않습니다.');
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('roborock_bag_to_tools',{destination:a.dataset.next})));
})();
