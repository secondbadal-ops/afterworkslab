(function(){
  'use strict';
  const $=id=>document.getElementById(id),form=$('threshold-check'),result=$('threshold-result');
  const guides={vr90:'samsung/vr90f01aag/',vr30:'samsung/vr30t85513w/',x20:'xiaomi/x20-pro/',other:''};
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'robotcheck',...params});};
  function sync(){
    const model=$('model').value,shape=$('shape').value;
    result.textContent='';$('threshold-next').hidden=true;$('next-link').removeAttribute('href');delete $('next-link').dataset.model;
    const supported=!!model&&(shape==='single'||(shape==='step'&&model==='vr90'));
    $('height-box').hidden=!supported;$('step-box').hidden=!(supported&&shape==='step');
    $('manual-box').hidden=!(supported&&model!=='vr90');$('conditions-box').hidden=!supported;
  }
  form.addEventListener('input',sync);form.addEventListener('change',sync);
  $('model').addEventListener('change',()=>{$('manual-limit').value='';$('conditions').value='';});
  $('shape').addEventListener('change',()=>{$('conditions').value='';$('manual-limit').value='';$('upper').value='';$('gap').value='';});
  sync();
  function show(model,shape,outcome,title,detail,next=false){
    const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=detail;result.append(h,p);
    if(next){$('next-link').href='../'+guides[model];$('next-link').dataset.model=model;$('threshold-next').hidden=false;}
    event('robot_threshold_check',{model,shape,outcome});
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();sync();
    const m=$('model').value,s=$('shape').value;
    if(!Object.hasOwn(guides,m)||!s){result.textContent='본체 모델과 문턱 형태를 선택하세요.';$(m?'shape':'model').focus();return;}
    if(s==='unsafe'){show(m,s,'stop','비교 대상이 아닌 위험 구역','추락·하강 위험이 있거나 불안정하면 진입시키지 말고 접근을 막으세요.');return;}
    if(s!=='single'&&!(m==='vr90'&&s==='step')){show(m,s,'hold_shape','해당 형태의 정확한 조건 확인 필요','단일 문턱의 수치를 카펫·경사·계단형에 적용하지 않습니다. 공식 설명서를 확인하세요.');return;}
    const ids=['height',...(s==='step'?['upper','gap']:[]),...(m==='vr90'?[]:['manual-limit'])];
    if(m!=='vr90'&&!$('manual-limit').value.trim()){show(m,s,'hold_spec','공식 모델 한도 미확인','실제 모델의 공식 설명에서 단일 문턱 최대치를 확인한 뒤 입력하세요.');return;}
    const fields=ids.map($),bad=fields.find(f=>!f.value.trim()||!f.validity.valid||!Number.isFinite(f.valueAsNumber));
    if(bad){result.textContent='치수는 mm 단위의 유효한 숫자로 입력하세요.';bad.focus();return;}
    const [height,second,gap]=fields.map(f=>Math.round(f.valueAsNumber*10));
    const max=m==='vr90'?450:second, stepped=s==='step';
    const beyond=height>max||(stepped&&(second>150||gap<900));
    const exact=height===max||(stepped&&(second===150||gap===900));
    const ref=m==='vr90'?(stepped?'공식 시험 조건: 하부 45mm 이하, 추가 15mm 이하, 평평한 간격 90mm 이상.':'공식 단일 문턱 시험 한도 45mm.'):'직접 입력한 모델 한도 '+(max/10)+'mm (사이트 독립 검증 없음).';
    if(beyond){show(m,s,'outside','수치 조건 초과 또는 간격 부족',ref+' 실제로 넘을 수 있다고 가정하지 마세요.');return;}
    if($('conditions').value!=='yes'){show(m,s,'hold_conditions','수치는 범위 안이지만 적용 조건 미확인',ref+' 설정·안전 조건을 확인하기 전 통과 가능하다고 판단하지 않습니다.');return;}
    show(m,s,exact?'boundary':'within',exact?'한도와 같음 · 여유가 없습니다.':'입력한 수치는 비교 범위 안입니다.',ref+' 실제 통과를 보증하지 않으며 형태·마찰·양방향 주행 여건을 별도로 확인하세요.',true);
  });
  $('next-link').addEventListener('click',()=>{const model=$('next-link').dataset.model;if(model)event('threshold_to_bag_check',{model});});
})();
