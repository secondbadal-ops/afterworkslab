(function(){
 'use strict';
 const $=id=>document.getElementById(id),form=$('filter-disposal-check'),result=$('disposal-result'),next=$('next-filter');
 const fields=['local','fit','case','replacement'];
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'airfilter-check',...params});};
 function clear(){result.textContent='';next.hidden=true;}
 function reset(){fields.forEach(id=>$(id).value='');$('filter-fields').hidden=$('kind').value!=='spent';clear();}
 $('kind').addEventListener('change',reset);form.addEventListener('input',clear);form.addEventListener('change',clear);reset();
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();
  const kind=$('kind').value;let outcome,detail;
  if(!kind){result.textContent='배출 대상을 먼저 선택하세요.';$('kind').focus();return;}
  if(kind==='body'){outcome='appliance';detail='본체는 폐가전 수거 기준을 확인하세요. 분리의정석은 무상방문수거(1599-0903)를 안내하며, 이용하기 어려우면 지역 대형폐기물 절차를 확인하도록 안내합니다.';}
  else if(kind==='washable'){outcome='washable_hold';detail='세척·재사용 부품은 교체용 폐필터와 다릅니다. 제조사 관리법을 확인하고, 폐기하는 경우 부품 재질과 지역 기준을 확인하세요.';}
  else if(kind!=='spent'){outcome='unknown_hold';detail='종류·오염 상태가 확인되지 않았습니다. 일반 가정용 폐필터 기준으로 확정하지 말고 제조사 및 담당 기관에 확인하세요.';}
  else {
   const local=$('local').value,fit=$('fit').value;
   if(local==='different'){outcome='local_override';detail='거주지 별도 배출 또는 회수 기준을 우선 적용하세요. 일반 종량제 배출로 확정하지 않습니다.';}
   else if(local!=='standard'){outcome='local_hold';detail='지역 기준 확인 필요. 일반적으로 종량제 대상이지만 해당 지역 안내부터 확인하세요.';}
   else if(fit==='no'){outcome='oversize';detail='큰 폐필터: 지역 대형폐기물 신고 가능 품목과 규격·비용을 확인하세요. 봉투에 넣으려고 강제로 자르지 마세요.';}
   else if(fit==='yes'){outcome='bag';detail='입력한 지역 기준과 실제 봉투 적합성에 따르면 일반 종량제 경로입니다.';}
   else {outcome='fit_hold';detail='봉투 적합성 확인 필요. 지역 허용 규격으로 정상적으로 묶을 수 있는지 먼저 확인하세요.';}
   if($('case').value==='separate')detail+='\n분리형 외부 케이스는 제조사 방식으로 분리해 지역 플라스틱 배출 기준을 대조하세요. 폐필터 여과재와 같은 경로로 간주하지 않습니다.';
   else detail+='\n케이스를 억지로 떼거나 필터를 분해하지 마세요.';
   next.hidden=$('replacement').value!=='need';
  }
  result.textContent=detail;
  event('airfilter_disposal_check',{kind,outcome,replacement:kind==='spent'?($('replacement').value||'unknown'):'not_applicable'});
 });
 document.querySelector('[data-next]').addEventListener('click',()=>event('disposal_to_filter',{destination:'main'}));
})();
