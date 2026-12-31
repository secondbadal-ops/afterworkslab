(function(){
  'use strict';
  const $=id=>document.getElementById(id), form=$('desc-check'),result=$('desc-result');
  const manuals={
    essenza:{url:'https://www.nespresso.com/ecom/medias/sys_master/public/52474551402526/19037-MA-WEB-ORIGINAL-ESSENZA-MINI-Z3-2026-05-07.pdf#page=17',guide:'nespresso-original',system:'original'},
    pop:{url:'https://www.nespresso.com/shared_res/mos/free_html/kr/b2c/SKU138782_VERTUO-POP_Local%20Manual_F_Unpath_version202411.pdf#page=7',guide:'nespresso-vertuo',system:'vertuo'},
    plus:{url:'https://www.nespresso.com/shared_res/mos/free_html/kr/images/Nespresso-Vertuo-Plus_User-Manual_Cluster-kr.pdf#page=19',guide:'nespresso-vertuo',system:'vertuo'}
  };
  const support='https://www.nespresso.com/kr/ko/technical-support-usage';
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'capsule-check',...params});};
  const sync=()=>{
    const m=$('machine').value,s=$('status').value;
    result.textContent='';$('desc-manual').hidden=true;$('manual-link').removeAttribute('href');$('desc-next').hidden=true;$('next-link').removeAttribute('href');delete $('next-link').dataset.system;
    $('usage').hidden=s!=='normal'||!manuals[m];
    $('count-field').hidden=!['pop','plus'].includes(m)||!['alarm','normal'].includes(s);
  };
  form.addEventListener('input',sync);form.addEventListener('change',sync);sync();
  $('machine').addEventListener('change',()=>{$('count').value='';});
  const show=(m,outcome,title,detail,ready=false,manual=true)=>{
    const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=detail;result.append(h,p);
    if(manual){$('manual-link').href=manuals[m]?.url||support;$('manual-link').textContent=manuals[m]?'선택 모델 공식 설명서 (디스케일링)':'공식 머신 사용법·기술 지원';$('desc-manual').hidden=false;}
    if(ready&&manuals[m]){$('next-link').href='../'+manuals[m].guide+'/';$('next-link').dataset.system=manuals[m].system;$('desc-next').hidden=false;}
    event('nespresso_descale_check',{machine:m,outcome});
  };
  function checkCount(m){
    if(m==='essenza'||$('count').value==='yes')return true;
    show(m,'hold_count','초기 추출 횟수 조건 확인 필요','버츄오 팝·플러스 공식 안내의 최소 추출 조건을 확인하기 전 임의로 디스케일링 모드를 실행하지 마세요.');return false;
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();sync();
    const m=$('machine').value,s=$('status').value;
    if(!m||!s){result.textContent='머신과 상태를 선택하세요.';$(m?'status':'machine').focus();return;}
    if(s==='danger'){show(m,'stop','사용 중단 · 공식 지원 확인','누수·타는 냄새 등은 디스케일링으로 해결한다고 판단하지 마세요.',false,false);return;}
    if(!manuals[m]||s==='unclear'){show(m,'hold_model_status','정확한 모델·알람 확인 필요','다른 모델의 버튼 조작을 따라하지 말고 공식 지원에서 모델과 알람의 의미를 확인하세요.');return;}
    if(s==='complete'){show(m,'complete','사용자가 관리 완료·이상 없음으로 확인','정상 작동 여부를 스스로 확인한 경우에만 캡슐 안내로 이어가세요.',true);return;}
    if(s==='alarm'){
      if(m==='essenza'){show(m,'hold_alarm','에센자 미니는 자동 디스케일링 알람이 없는 모델','다른 깜박임을 디스케일링 알람으로 단정하지 말고 설명서에서 의미를 확인하세요.');return;}
      if(!checkCount(m))return;
      show(m,'alarm','공식 디스케일링 알람 우선','설명서대로 진행하세요. 다른 모델의 버튼 조작 또는 임의 용액 사용은 피하세요.');return;
    }
    const fields=[$('weekly'),$('elapsed')],bad=fields.find(f=>!f.value.trim()||!f.validity.valid||!Number.isFinite(f.valueAsNumber));
    if(bad){result.textContent='주간 추출량과 경과 개월에 유효한 정수를 입력하세요.';bad.focus();return;}
    const [weekly,elapsed]=fields.map(f=>f.valueAsNumber);
    if(weekly===0){show(m,'hold_idle','장기 미사용 조건은 별도 확인','물탱크·내부 세척 등 재사용 전 안내를 공식 설명서에서 확인하세요.');return;}
    const period=weekly<=10?12:weekly===40?6:null;
    if(period===null){show(m,'hold_usage','공식 예시 범위 밖의 사용량','주 10잔 이하 12개월, 주 40잔 6개월 기준 외에는 임의로 주기를 계산하지 않습니다.');return;}
    if(elapsed>=period){
      if(!checkCount(m))return;
      show(m,'due','공식 권장 시점 도달','입력한 사용 조건의 공식 예시는 '+period+'개월입니다. 정확한 설명서의 디스케일링 절차를 확인하세요.');return;
    }
    show(m,'not_due','공식 예시 주기까지 약 '+(period-elapsed)+'개월','알람·작동 이상이 생기면 날짜와 관계없이 공식 설명서를 우선 확인하세요.',true);
  });
  $('next-link').addEventListener('click',()=>{const system=$('next-link').dataset.system;if(system)event('descale_to_capsule',{system});});
})();
