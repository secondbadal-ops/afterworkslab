(function(){
  'use strict';
  const $=id=>document.getElementById(id),form=$('mattress-cover-check'),result=$('cover-result');
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'blanket-check',...params});};
  const clear=()=>{result.textContent='';};form.addEventListener('input',clear);form.addEventListener('change',clear);
  $('sample').addEventListener('click',()=>{
    $('type').value='fitted';$('cover-w').value='150';$('cover-l').value='200';$('height-kind').value='rated';$('max-h').value='26';$('min-h').value='';
    result.textContent='IKEA DVALA 150×200cm 예시의 상품 조건만 입력했습니다. 내 침대를 직접 측정해 입력하세요.';
  });
  const mm=f=>Math.round(f.valueAsNumber*10),cm=mm=>Number((mm/10).toFixed(1)).toLocaleString('ko-KR')+'cm';
  const valid=f=>f.value.trim()&&f.validity.valid&&Number.isFinite(f.valueAsNumber);
  function show(outcome,title,detail){const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=detail;result.append(h,p);event('mattress_cover_fit_check',{outcome});}
  function fail(f){result.textContent='빈칸 또는 범위를 벗어난 치수를 확인하세요. 추가층이 없다면 0을 입력합니다.';f.focus();}
  form.addEventListener('submit',e=>{
    e.preventDefault();clear();
    if($('type').value!=='fitted'){show('hold_type','고무밴드형 여부 확인 필요','지퍼형이나 평면 시트의 적용 치수 판정에는 이 도구를 사용하지 않습니다.');return;}
    if($('shape').value!=='same'){show('hold_shape','층의 형태·가로 세로 확인 필요','토퍼가 돌출되거나 불규칙한 경우 동일 직사각형의 두께 합산을 적용하지 않습니다.');return;}
    const fields=['bed-w','bed-l','bed-h','extra-h','cover-w','cover-l'].map($),bad=fields.find(f=>!valid(f));
    if(bad){fail(bad);return;}
    const [w,l,h,extra,cw,cl]=fields.map(mm),total=h+extra;
    const detail='매트리스 '+cm(h)+' + 추가층 '+cm(extra)+' = '+cm(total)+'. ';
    if(w!==cw||l!==cl){
      show('size_mismatch','적용 매트리스 가로·세로 표기 불일치','실측 '+cm(w)+' × '+cm(l)+', 상품 적용 '+cm(cw)+' × '+cm(cl)+'. '+detail+'치수 오차나 제조사 허용범위를 별도로 확인하세요.');return;
    }
    if($('height-kind').value!=='rated'){show('hold_depth','최대 적용 매트리스 두께 확인 필요',detail+'포켓 깊이·옆면 원단 길이를 최대 두께로 간주하지 않습니다.');return;}
    const max=$('max-h'),min=$('min-h');
    if(!valid(max)){fail(max);return;}
    if(min.value.trim()&&!valid(min)){fail(min);return;}
    const maxMm=mm(max),minMm=min.value.trim()?mm(min):null;
    if(minMm!==null&&minMm>maxMm){result.textContent='최소 적용 두께가 최대 적용 두께보다 큽니다. 제조사 표기를 다시 확인하세요.';min.focus();return;}
    const range='제조사 최대 '+cm(maxMm)+(minMm===null?', 최소 미확인':', 최소 '+cm(minMm))+'. ';
    if(total>maxMm){show('too_thick','최대 적용 두께를 '+cm(total-maxMm)+' 초과합니다.',detail+range+'같은 커버 안에 넣을 층을 다시 확인하세요.');return;}
    if(minMm!==null&&total<minMm){show('too_thin','최소 적용 두께보다 '+cm(minMm-total)+' 얇습니다.',detail+range+'제조사 조건을 다시 확인하세요.');return;}
    const lim=total===maxMm||(minMm!==null&&total===minMm);
    show(lim?'boundary':'within',lim?'제조사 두께 한도와 같습니다.':'입력한 적용 치수·두께 범위 안입니다.',detail+range+'최대까지 '+cm(maxMm-total)+' 여유. 실제 장착은 모서리 형태·밴드 탄력·세탁 변화를 별도 확인하세요.');
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('mattress_cover_to_size',{destination:a.dataset.next})));
})();
