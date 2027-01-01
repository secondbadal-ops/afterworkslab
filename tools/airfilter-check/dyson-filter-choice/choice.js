(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('dyson-filter-choice'),result=$('dyson-result'),box=$('compatible-buy'),aff=$('dyson-affiliate'),official=$('official-buy');
 const models=new Set(['TP07','TP04','PH01']);
 const kinds=new Set(['standard','kcarbon','compatible']);
 const approved='https://link.coupang.com/a/jKqarMwcj6';
 const products={standard:['965432-01','https://www.dyson.co.kr/360-glass-hepa-activated-carbon-filter-965432-01'],kcarbon:['974527-04','https://www.dyson.co.kr/360-combi-hepa-k-carbon-air-purifier-filter-974527-04']};
 const event=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool:'airfilter-check',tool_id:'airfilter-check',...fields});};
 function clear(){result.textContent='';box.hidden=true;aff.removeAttribute('href');delete aff.dataset.model;official.hidden=true;official.removeAttribute('href');}
 function show(message,model,kind,outcome){result.textContent=message;event('dyson_filter_choice',{model,kind,outcome});}
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();
  const m=$('model').value,k=$('kind').value,l=$('listed').value,c=$('complete').value;
  const model=models.has(m)?m:'unknown',kind=kinds.has(k)?k:'unknown';
  if(!models.has(m)||!kinds.has(k)){show('판정 보류: TP07·TP04·PH01과 지원된 세 가지 상품 옵션 중 하나를 정확히 선택하세요. 그 외 모델·품번은 공식몰 또는 허브에서 별도로 확인하세요.',model,kind,'hold');return;}
  if(l==='no'||c==='no'){show('주문 보류: 해당 모델이 제외되거나 전체 교체용 헤파+탄소 1세트가 아닙니다. 옵션을 다시 확인하세요.',m,k,'mismatch');return;}
  if(l!=='yes'||c!=='yes'){show('판정 보류: 적용 모델과 전체 1세트 구성 확인이 모두 필요합니다.',m,k,'hold');return;}
  if(k==='compatible'){
   show(m+' · 965432-01 대응 호환품\n입력 기준으로 모델·전체 세트 조건을 확인했습니다. 실제 제조사 호환성·여과 성능·수명·보증은 확인되지 않았으므로 구매 페이지에서 별도 검증하세요.',m,k,'compatible_candidate');
   aff.href=approved;aff.dataset.model=m;box.hidden=false;return;
  }
  const [code,href]=products[k];
  show(m+' · 한국 공식 품번 '+code+'\n공식 적용 모델 목록과 선택 조건이 일치합니다. '+(k==='kcarbon'?'K탄소 정품 선택지입니다. 기존 일반 호환품 링크와 다른 제품입니다.':'일반 헤파+활성탄소 정품 선택지입니다.')+'\n실제 판매 옵션과 포장 품번을 다시 보세요.',m,k,'official_match');
  official.href=href;official.hidden=false;
 });
 aff.addEventListener('click',()=>{if(!box.hidden&&models.has(aff.dataset.model)&&aff.getAttribute('href')===approved)event('affiliate_click',{filter_code:'965432-01',model:aff.dataset.model,placement:'dyson-filter-choice'});});
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('dyson_filter_to_hub',{destination:a.dataset.next})));
})();
