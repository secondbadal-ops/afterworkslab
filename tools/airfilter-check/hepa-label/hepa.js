(function(){
  'use strict';
  const $=id=>document.getElementById(id),form=$('hepa-label-check'),result=$('hepa-result');
  const rules={h13:{overall:99950,local:99750,label:'EN 1822 H13'},h14:{overall:99995,local:99975,label:'EN 1822 H14'},epa:{overall:99970,local:null,label:'미국 EPA 설명의 0.3μm 효율'}};
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'airfilter-check',...params});};
  function sync(){
    const rule=rules[$('claim').value],exact=$('scope').value==='exact',ready=!!rule&&exact&&$('condition').value==='yes';
    result.textContent='';$('conditions-box').hidden=!(rule&&exact);$('numbers').hidden=!ready;$('local-box').hidden=!(ready&&rule.local!==null);
  }
  form.addEventListener('input',sync);form.addEventListener('change',sync);
  function reset(){['condition','overall','local'].forEach(id=>$(id).value='');sync();}
  $('claim').addEventListener('change',reset);$('scope').addEventListener('change',reset);
  $('condition').addEventListener('change',()=>{$('overall').value='';$('local').value='';sync();});
  sync();
  function show(claim,outcome,title,detail){const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=detail;result.append(h,p);event('hepa_label_check',{claim,outcome});}
  const pct=n=>(n/1000).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:3})+'%';
  form.addEventListener('submit',e=>{
    e.preventDefault();sync();
    const c=$('claim').value,scope=$('scope').value,rule=rules[c];
    if(!c){result.textContent='상품에 표시된 기준을 선택하세요.';$('claim').focus();return;}
    if(!rule){show(c,'hold_standard','기준 확인 필요','ISO 29463이나 다른 규격, 기준 미확인 표기를 EN 1822 H13/H14로 환산하지 않습니다. 해당 규격과 시험 조건을 확인하세요.');return;}
    if(scope!=='exact'){show(c,'hold_scope','동일 품번 완성 필터 성적서 필요','원단 시험, 다른 품번 또는 광고 문구만으로 완성 필터 등급을 판단하지 않습니다.');return;}
    if($('condition').value!=='yes'){show(c,'hold_conditions','시험 조건 확인 필요','MPPS 또는 해당 0.3μm 조건과 시험 유량·방법을 확인하세요. 서로 다른 입자 크기·조건의 수치는 환산하지 않습니다.');return;}
    const fields=[$('overall'),...(rule.local===null?[]:[$('local')])],bad=fields.find(f=>!f.value.trim()||!f.validity.valid||!Number.isFinite(f.valueAsNumber));
    if(bad){result.textContent='성적서의 필요한 효율 항목을 0~100% 유효한 수치로 입력하세요. 미확인 수치는 0으로 대체하지 마세요.';bad.focus();return;}
    const [overall,local]=fields.map(f=>Math.round(f.valueAsNumber*1000));
    const overallOk=overall>=rule.overall,localOk=rule.local===null||local>=rule.local,ok=overallOk&&localOk;
    const detail=rule.label+' 전체 '+pct(overall)+' / 기준 '+pct(rule.overall)+(rule.local===null?'':' · 국부 '+pct(local)+' / 기준 '+pct(rule.local))+'입니다. '+(c==='epa'?'EN 1822 등급과 동일하다는 뜻이 아닙니다.':'두 수치만 대조하며 정식 등급 인증이나 누설 시험 검증은 아닙니다.');
    show(c,ok?'numbers_met':'numbers_below',ok?'입력한 수치 기준 충족 (인증 확인 아님)':'입력한 필수 수치가 기준보다 낮음',detail);
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('hepa_to_filter',{destination:a.dataset.next})));
})();
