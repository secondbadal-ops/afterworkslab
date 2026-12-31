(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const result=$('waterproof-result'), info=$('sample-info'), form=$('waterproof-cover-check');
  const labels={top:'윗면',side:'옆면 전체',bottom:'밑면',seam:'봉제선·여밈'};
  const requirements={top:['top'],five:['top','side','seam'],six:['top','side','bottom','seam']};
  const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...params});};
  function reset(){result.textContent='';info.textContent='';}
  form.querySelectorAll('select').forEach(el=>el.addEventListener('change',reset));
  function sample(which){
    reset();
    $('claim').value='yes';$('top').value='yes';$('side').value=which==='six'?'yes':'';$('bottom').value=which==='six'?'yes':'no';$('seam').value='';
    info.textContent=which==='six'?'6면 방수 표기 예시: 연결부 액체 차단은 별도 미확인.':'5면 감싸는 윗면 방수 표기 예시: 옆면 방수 미확인, 밑면 미포함.';
  }
  $('sample-top').addEventListener('click',()=>sample('top'));
  $('sample-six').addEventListener('click',()=>sample('six'));
  form.addEventListener('submit',e=>{
    e.preventDefault();result.textContent='';
    const goal=$('goal').value;
    if(!Object.hasOwn(requirements,goal)){result.textContent='필요한 보호 범위를 먼저 선택하세요.';return;}
    const missing=requirements[goal].filter(id=>$(id).value==='no').map(id=>labels[id]);
    const unknown=requirements[goal].filter(id=>$(id).value!=='yes'&&$(id).value!=='no').map(id=>labels[id]);
    let outcome,title,detail;
    if($('claim').value==='no'){
      outcome='claim_mismatch';title='방수 기능 표기 미충족';detail='발수·오염 방지 설명을 액체 차단 방수로 판단하지 않습니다.';
    }else if(missing.length){
      outcome='scope_mismatch';title='필요한 범위의 방수 표기 불일치';detail='방수 없음 또는 미포함: '+missing.join(', ')+(unknown.length?' / 별도 미확인: '+unknown.join(', '):'')+'.';
    }else if($('claim').value!=='yes'||unknown.length){
      outcome='hold';title='제조사 표기 추가 확인 필요';detail=[$('claim').value!=='yes'?'방수 기능':null,...unknown].filter(Boolean).join(', ')+' 미확인. 상품명이나 커버 형태만으로 확정하지 않습니다.';
    }else{
      outcome='label_match';title='입력한 보호 범위와 제조사 방수 표기가 일치합니다.';detail='확인된 표기: '+requirements[goal].map(id=>labels[id]).join(', ')+'.'+(goal==='top'?' 옆면 및 봉제선 보호는 판정 범위 밖입니다.':'')+' 실제 성능을 보증하지 않습니다.';
    }
    result.textContent=title+'\n'+detail;
    event('waterproof_cover_scope_check',{goal,outcome});
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('waterproof_to_size',{destination:a.dataset.next})));
})();
