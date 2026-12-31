(function(){
  const $=id=>document.getElementById(id);
  const label=$('laundry-label'),manual=$('laundry-manual'),weight=$('laundry-weight'),limit=$('laundry-limit'),result=$('laundry-result');
  [label,manual,weight,limit].forEach(el=>{const clear=()=>result.textContent='';el.addEventListener('input',clear);el.addEventListener('change',clear);});
  function read(el){return el.value.trim()!==''&&el.checkValidity()&&Number.isFinite(el.valueAsNumber)?Math.round(el.valueAsNumber*10):null;}
  function show(outcome,text){result.textContent=text;if(typeof gtag==='function')gtag('event','blanket_laundry_check',{tool_id:'blanket-check',outcome});}
  $('laundry-run').addEventListener('click',()=>{
    result.textContent='';
    if(!label.value||!manual.value){result.textContent='케어라벨과 모델 설명서 확인 상태를 선택하세요.';return;}
    if(label.value==='no'||manual.value==='no'){show('blocked','기계세탁을 진행하지 마세요. 라벨 금지 또는 모델 설명서 제한이 있습니다. 해당 제조사와 세탁 방법을 확인하세요.');return;}
    if(label.value!=='yes'||manual.value!=='yes'){show('hold','라벨·이불코스 소재·크기·부피 조건이 확인되기 전에는 세탁 가능 판정을 보류합니다.');return;}
    const w=read(weight),l=read(limit);
    if(w===null||l===null){result.textContent='건조 상태 이불 무게와 설명서의 이불코스 건조 중량 한도를 0.1~30kg (0.1kg 단위)으로 입력하세요.';return;}
    const delta=l-w;
    if(delta<0)show('over_limit','입력한 이불 무게가 설명서 한도를 '+(-delta/10)+'kg 초과합니다. 해당 조건에서는 이불코스를 사용하지 마세요.');
    else if(delta===0)show('at_limit','입력한 중량이 설명서 한도와 같습니다. 무게 오차·실제 부피를 재확인하세요. 적합을 보증하지 않습니다.');
    else show('under_limit','입력한 중량보다 설명서 한도가 '+(delta/10)+'kg 높습니다. 중량 기준만 여유가 있고 최종 세탁 가능 여부는 라벨과 모델 설명서로 확인하세요.');
  });
  document.querySelectorAll('[data-laundry-next]').forEach(a=>a.addEventListener('click',()=>{
    if(typeof gtag==='function')gtag('event','laundry_to_size',{tool_id:'blanket-check',destination:a.dataset.laundryNext});
  }));
})();
