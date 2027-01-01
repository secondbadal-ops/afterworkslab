(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const form=$('goose-down-label-check'),result=$('down-result');
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...params});};
 const fmt=n=>(n/10).toLocaleString('ko-KR',{maximumFractionDigits:1});
 const clear=()=>{result.textContent='';form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));};
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 const read=(id,max,optional=false)=>{
   const e=$(id),raw=e.value.trim();
   if(!raw&&!e.validity.badInput&&optional)return null;
   const n=Number(raw),scaled=Math.round(n*10);
   if(!raw||e.validity.badInput||!Number.isFinite(n)||Math.abs(n*10-scaled)>1e-7||scaled<(optional?1:0)||scaled>max*10)throw Error(id);
   return scaled;
 };
 const species={goose:'거위',duck:'오리',mixed:'혼합·기타','':'미확인'};
 const item=x=>({species:species[$(x+'-species').value],down:read(x+'-down',100),feather:read(x+'-feather',100),fp:read(x+'-fp',100000,true),unit:$(x+'-unit').value});
 function fail(id,msg){const el=$(id);el.setAttribute('aria-invalid','true');result.textContent=msg;el.focus();}
 form.addEventListener('submit',e=>{
   e.preventDefault();clear();let a,b;
   try{a=item('a');b=item('b');}catch(err){const id=err.message;if(!/^[ab]-(down|feather|fp)$/.test(id))throw err;const el=$(id);fail(id,el.labels[0].textContent+': '+(id.endsWith('-fp')?'0.1~100,000':'0~100')+' 사이 수치(소수점 한 자리까지)를 입력하세요.');return;}
   for(const [x,p] of [['a',a],['b',b]])if(p.down+p.feather>1000){fail(x+'-feather','상품 '+x.toUpperCase()+': 솜털·깃털 합계가 100%를 초과합니다. 라벨을 다시 확인하세요.');return;}
   const lines=['A: '+a.species+' 표기 · 솜털 '+fmt(a.down)+'% · 깃털 '+fmt(a.feather)+'%','B: '+b.species+' 표기 · 솜털 '+fmt(b.down)+'% · 깃털 '+fmt(b.feather)+'%'];
   const complete=a.down+a.feather===1000&&b.down+b.feather===1000;
   if(complete){
     const diff=a.down-b.down;
     lines.push(diff===0?'솜털 표기 함량 동일':(diff>0?'A':'B')+'의 솜털 표기 함량이 '+fmt(Math.abs(diff))+'%p 높음');
   }else lines.push('솜털·깃털 합계가 100% 미만인 상품이 있어 구성 비교 보류: 나머지 충전재 또는 라벨 누락 확인 필요');
   const comparable=a.fp!==null&&b.fp!==null&&['in3','cm3'].includes(a.unit)&&a.unit===b.unit&&$('same-method').checked;
   if(comparable){
     const delta=a.fp-b.fp,unit=a.unit==='in3'?'in³/oz':'cm³/30g';
     lines.push('필파워 A '+fmt(a.fp)+' / B '+fmt(b.fp)+' '+unit);
     lines.push(delta===0?'동일 시험 조건의 필파워 수치 동일':(delta>0?'A':'B')+'의 필파워 수치가 '+fmt(Math.abs(delta))+' '+unit+' 높음');
   }else lines.push('필파워 비교 보류: 두 수치·동일 단위·동일 시험 및 전처리 조건 확인이 필요합니다.');
   lines.push('라벨 수치 대조이며, 보온성·품질·인증·구매 적합성의 우열 판정은 아닙니다.');
   result.textContent=lines.join('\n');
   event('goose_down_label_compare',{composition:complete?'compared':'hold',fill_power:comparable?'compared':'hold'});
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('goose_down_to_bedding',{destination:a.dataset.next})));
})();
