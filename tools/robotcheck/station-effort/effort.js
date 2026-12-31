(function(){
  'use strict';
  const form=document.getElementById('station-effort');
  const result=document.getElementById('result');
  const ids=['manual-count','manual-min','station-count','station-min','bags','pack','price'];
  const fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:1});
  const event=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,{tool_id:'robotcheck',...params});};
  form.addEventListener('input',()=>{result.textContent='';});
  document.getElementById('example').addEventListener('click',()=>{
    [3,3,2,5,6,5,15000].forEach((n,i)=>document.getElementById(ids[i]).value=n);
    result.textContent='가상 예시입니다. 실제 횟수·가격으로 바꾼 뒤 계산하세요.';
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();result.textContent='';
    const fields=ids.map(id=>document.getElementById(id));
    const invalid=fields.find(f=>!f.value.trim()||!f.validity.valid||!Number.isFinite(f.valueAsNumber));
    if(invalid){result.textContent='빈칸 또는 범위를 벗어난 값이 있습니다. 각 항목의 유효한 숫자를 입력하세요.';invalid.focus();return;}
    const [mcount,mmin,scount,smin,bags,pack,price]=fields.map(f=>f.valueAsNumber);
    const manual=Math.round(mcount*mmin*52*10)/10;
    const station=Math.round(scount*smin*12*10)/10;
    const saved=Math.round((manual-station)*10)/10;
    const packs=Math.ceil(bags/pack),cost=packs*price,left=packs*pack-bags;
    const outcome=saved>0?'less_time':saved<0?'more_time':'same_time';
    const difference=saved>0?'자동 비움 후보에서 연 '+fmt(saved/60)+'시간 절감':saved<0?'자동 비움 후보에서 연 '+fmt(-saved/60)+'시간 추가':'연간 직접 관리 시간 동일';
    const hourly=saved>0?'절감 시간당 봉투 구매비 약 '+Math.round(cost/(saved/60)).toLocaleString('ko-KR')+'원 (봉투 비용만)':'시간당 절감 비용은 비교하지 않습니다.';
    const lines=['A 직접 관리 '+fmt(manual/60)+'시간/년 · B 직접 관리 '+fmt(station/60)+'시간/년',difference,'봉투 '+bags+'매 사용 → '+packs+'팩 구매 · '+cost.toLocaleString('ko-KR')+'원 · '+left+'매 남음',hourly];
    lines.forEach((line,i)=>{const node=document.createElement(i===1?'h2':'p');node.textContent=line;result.append(node);});
    event('robot_station_effort_compare',{outcome});
  });
  document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('station_to_bag_check',{destination:a.dataset.next})));
})();
