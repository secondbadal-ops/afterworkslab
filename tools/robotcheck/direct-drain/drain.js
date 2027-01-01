(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const form=$('robot-direct-drain-check'),result=$('drain-result'),model=$('model'),box=$('measurements');
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'robotcheck',...params});};
 const active=()=>['vr90','vr80'].includes(model.value);
 function clear(){result.textContent='';form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));}
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 function reset(){for(const id of ['supply','drain','height'])$(id).value='';$('environment').value='unknown';box.hidden=!active();clear();}
 model.addEventListener('change',reset);reset();
 function fail(id,msg){const el=$(id);el.setAttribute('aria-invalid','true');result.textContent=msg;el.focus();}
 function read(id,min,max,scale){const el=$(id),n=el.valueAsNumber,scaled=Math.round(n*scale);if(!el.value.trim()||el.validity.badInput||!Number.isFinite(n)||Math.abs(n*scale-scaled)>1e-7||scaled<min||scaled>max)throw Error(id);return scaled;}
 const f=(n,scale)=>(n/scale).toLocaleString('ko-KR',{maximumFractionDigits:2});
 function show(outcome,text){result.textContent=text;event('robot_direct_drain_check',{model:model.value,outcome});}
 form.addEventListener('submit',e=>{
   e.preventDefault();clear();
   if(!model.value){fail('model','실제 제품 모델을 선택하세요.');return;}
   if(!active()){show('unknown_model','해당 모델의 공식 설치 기준 미확인: 삼성 두 모델의 거리 기준을 대신 적용하지 않습니다.');return;}
   const env=$('environment').value;
   if(env==='no'){show('blocked_environment','제조사 설치 제한에 해당합니다. 거리와 관계없이 설치 가능으로 판정하지 않습니다. 전문 설치팀에 확인하세요.');return;}
   let s,d,h;
   try{s=read('supply',1,10000,100);d=read('drain',1,10000,100);h=read('height',0,3000,10);}
   catch(err){const id=err.message;if(!['supply','drain','height'].includes(id))throw err;fail(id,id==='height'?'배수 높이는 0~300cm, 0.1cm 단위로 입력하세요.':'호스 길이는 0.01~100m, 0.01m 단위로 입력하세요.');return;}
   const lines=['급수 '+f(s,100)+'m / 배수 '+f(d,100)+'m / 배수 높이 '+f(h,10)+'cm'];
   if(s>800)lines.push('급수 최대 8m 기준 '+f(s-800,100)+'m 초과');
   if(d>800)lines.push('배수 최대 8m 기준 '+f(d-800,100)+'m 초과');
   if(h>400)lines.push('배수 높이 40cm 기준 '+f(h-400,10)+'cm 초과');
   if(lines.length>1){lines.push('입력한 거리 조건이 공식 한도를 초과합니다. 설치 가능으로 판정하지 않습니다.');show('over_limit',lines.join('\n'));return;}
   const extension=s>600||d>600,edge=s===800||d===800||h===400;
   lines.push(extension?'기본 6m 초과·최대 8m 이내: 연장 가능 여부 및 비용 확인 필요':'두 호스 모두 기본 6m 이내');
   if(edge)lines.push('최대 거리 또는 높이 경계와 같습니다: 실제 시공 경로를 다시 측정해야 합니다.');
   if(env!=='yes'){lines.push('기타 설치 조건 미확인: 최종 판정 보류.');show('hold_environment',lines.join('\n'));return;}
   lines.push('입력한 수치와 선택한 조건의 사전 대조 결과입니다. 전문 설치팀 확인 전 설치 가능을 확정하지 않습니다.');
   show(extension?'extended_range':'basic_range',lines.join('\n'));
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('direct_drain_to_bag_check',{destination:a.dataset.next})));
})();
