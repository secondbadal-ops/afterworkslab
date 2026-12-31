(function(){
  'use strict';
  const form=document.getElementById('blanket-storage-fit'), result=document.getElementById('storage-result');
  const $=id=>document.getElementById(id);
  const dimensions=['sw','sd','sh','bw','bd','bh','count'];
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'blanket-check',...params});};
  const clear=()=>{result.textContent='';$('care-box').hidden=$('mode').value==='plain';};
  form.addEventListener('input',clear);form.addEventListener('change',clear);
  $('example').addEventListener('click',()=>{
    $('mode').value='vacuum';$('care').value='yes';$('evidence').value='filled';
    [100,60,36,50,40,12,4].forEach((n,i)=>$(dimensions[i]).value=n);
    $('stack').value='multi';clear();result.textContent='가상 예시입니다. 실제 수납공간과 보관 팩 치수를 입력하세요.';
  });
  function show(lines,outcome,mode){
    lines.forEach((line,i)=>{const node=document.createElement(i===0?'h2':'p');node.textContent=line;result.append(node);});
    event('blanket_storage_fit_check',{outcome,mode});
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();clear();
    const mode=$('mode').value,care=$('care').value,proof=$('evidence').value;
    if(!mode){result.textContent='보관 방식을 선택하세요.';$('mode').focus();return;}
    if(mode==='vacuum'&&care!=='yes'){
      show([care==='no'?'압축 보관하지 마세요.':'압축 보관 허용 여부 확인 필요','제조사 관리 안내를 확인하거나 압축하지 않는 보관함을 선택하세요.'],care==='no'?'blocked':'hold_care',mode);return;
    }
    if(proof!=='filled'){
      show(['실제 채운 팩 치수가 필요합니다.','표시된 빈 압축팩 치수나 임의 압축률만으로 수납 개수를 확정하지 않습니다.'],'hold_size',mode);return;
    }
    const fields=dimensions.map($),invalid=fields.find(f=>!f.value.trim()||!f.validity.valid||!Number.isFinite(f.valueAsNumber));
    if(invalid){result.textContent='빈칸 또는 유효 범위를 벗어난 치수·수량을 확인하세요.';invalid.focus();return;}
    const [w,d,h,bw,bd,bh]=fields.slice(0,6).map(f=>Math.round(f.valueAsNumber*10));
    const count=fields[6].valueAsNumber, multi=$('stack').value==='multi';
    const layers=multi?Math.floor(h/bh):(bh<=h?1:0);
    const fit=(x,y)=>({columns:Math.floor(w/x),rows:Math.floor(d/y),layers,quantity:Math.floor(w/x)*Math.floor(d/y)*layers,x,y});
    const a=fit(bw,bd),b=fit(bd,bw),best=a.quantity>=b.quantity?a:b;
    const allowed=Math.min(count,best.quantity),remain=count-allowed;
    const cm=n=>(n/10).toLocaleString('ko-KR',{maximumFractionDigits:1});
    const lines=[
      allowed+'개 수납 가능 치수 · '+remain+'개 추가 공간 필요',
      '정방향 '+a.quantity.toLocaleString('ko-KR')+'개 / 90도 방향 '+b.quantity.toLocaleString('ko-KR')+'개 (같은 방향 정렬)',
      best.quantity?'더 많이 들어가는 방향: '+(best===a?'정방향':'90도')+' · 가로 '+best.columns+'개 × 깊이 '+best.rows+'개 × '+layers+'층':'현재 치수로는 한 개도 직육면체 배치되지 않습니다.'
    ];
    if(best.quantity){
      const gaps=[w-best.columns*best.x,d-best.rows*best.y,h-layers*bh];
      lines.push('최대 배치 기준 남는 폭·깊이·높이: '+gaps.map(cm).join(' / ')+'cm');
      if(gaps.includes(0))lines.push('한 축 이상 남는 여유가 0cm입니다. 실제 넣고 뺄 여유와 밸브 돌출을 다시 확인하세요.');
    }
    show(lines,best.quantity===0?'none':remain>0?'partial':'fit',mode);
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('storage_to_size',{destination:a.dataset.next})));
})();
