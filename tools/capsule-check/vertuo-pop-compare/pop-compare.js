(function(){
  'use strict';
  const $=id=>document.getElementById(id),form=$('pop-compare'),result=$('pop-result');
  const sizes=[25,40,80,150,230,355];
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'capsule-check',...params});};
  const clear=()=>{result.textContent='';};form.addEventListener('input',clear);form.addEventListener('change',clear);
  form.addEventListener('submit',e=>{
    e.preventDefault();clear();
    const vol=Number($('volume').value),cups=$('cups'),h=$('cup-height');
    const bad=!sizes.includes(vol)?$('volume'):(!cups.value.trim()||!cups.validity.valid||!Number.isFinite(cups.valueAsNumber))?cups:(h.value.trim()&&(!h.validity.valid||!Number.isFinite(h.valueAsNumber)))?h:null;
    if(bad){result.textContent='추출량·잔 수·선택 컵 높이에 유효한 값을 입력하세요.';bad.focus();return;}
    const n=cups.valueAsNumber;
    const plan=capacity=>{const per=Math.floor(capacity/vol);return {per,refills:Math.max(0,Math.ceil(n/per)-1),left:capacity-(n%per||per)*vol};};
    const pop=plan(560),plus=plan(750),difference=pop.refills-plus.refills;
    const bin=vol===40?8:vol===230?5:null;
    const binText=bin?'두 모델 모두 공식 '+bin+'개 기준, 시작할 때 비운 통을 가정하면 추출 도중 최소 '+Math.floor((n-1)/bin)+'회 비우기 (마지막 사용 후 비우기는 별도).':'이 레시피 캡슐의 공식 통 용량 수치는 미확인입니다. 8개·5개로 임의 계산하지 않습니다.';
    const height=h.value.trim()?Math.round(h.valueAsNumber*10):null;
    const cupStatus=height===null?'unknown':height<138?'below':height===138?'boundary':'above';
    const cupText=height===null?'컵 높이 미입력: 두 모델의 실제 컵받침 조건을 확인하세요.':'팝: 공식 컵 높이 수치 미확인. 팝+: '+(cupStatus==='below'?'입력 높이는 표시 13.8cm 이하입니다. 실제 여유·컵 폭은 확인하세요.':cupStatus==='boundary'?'13.8cm 한도와 같습니다. 여유가 없으므로 직접 확인하세요.':'표시 최대 13.8cm를 초과합니다. 다른 컵을 확인하세요.');
    const lines=[difference>0?'이론상 팝+의 물 추가 보충 '+difference+'회 적음':'입력 조건에서는 물 추가 보충 횟수가 같습니다.',
      '표시 추출량 합계 '+(vol*n).toLocaleString('ko-KR')+'ml (실제 물 사용량 아님)',
      '팝 560ml: 가득 채운 물통으로 최대 '+pop.per+'잔, 추출 도중 추가 보충 '+pop.refills+'회',
      '팝+ 750ml: 가득 채운 물통으로 최대 '+plus.per+'잔, 추출 도중 추가 보충 '+plus.refills+'회',
      binText,cupText];
    lines.forEach((line,i)=>{const node=document.createElement(i===0?'h2':'p');node.textContent=line;result.append(node);});
    event('vertuo_pop_compare',{volume_ml:vol,outcome:difference>0?'plus_fewer_refills':'same_refills',cup_height_status:cupStatus});
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('pop_compare_to_capsule',{destination:a.dataset.next})));
})();
