(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const form=$('decaf-caffeine-check'), result=$('decaf-result'), official=$('decaf-official'), guide=$('decaf-regular-guide');
  const inputs=['system','cups','swap','regular','decaf-min','decaf-max'].map($);
  const sources={original:'https://www.nespresso.com/kr/ko/order/capsules/original/espresso-volluto-decaf',vertuo:'https://www.nespresso.com/pro/kr/ko/story/capsulecoffee/decaffeinato'};
  const paths={original:'../nespresso-original/',vertuo:'../nespresso-vertuo/'};
  const send=(event,params)=>{if(typeof gtag==='function')gtag('event',event,{tool_id:'capsule-check',...params});};
  const fmt=n=>(n/100).toLocaleString('ko-KR',{maximumFractionDigits:2});
  function reset(){
    result.textContent='';
    for(const link of [official,guide]){link.hidden=true;link.removeAttribute('href');delete link.dataset.system;}
  }
  inputs.forEach(el=>{el.addEventListener('input',reset);el.addEventListener('change',reset);});
  $('range-example').addEventListener('click',()=>{reset();$('decaf-min').value='0';$('decaf-max').value='12';});
  function value(id,lo,hi,decimal){
    const raw=$(id).value.trim();
    if(!raw||!(/^(?:\d+(?:\.\d{1,2})?)$/.test(raw)))return null;
    const n=Number(raw);
    if(!Number.isFinite(n)||n<lo||n>hi||(!decimal&&!Number.isInteger(n)))return null;
    return decimal?Math.round(n*100):n;
  }
  function error(msg){result.textContent=msg;}
  form.addEventListener('submit',e=>{
    e.preventDefault();reset();
    const system=$('system').value;
    if(!Object.hasOwn(sources,system))return error('오리지널 또는 버츄오 규격을 먼저 확인하세요.');
    const cups=value('cups',1,30,false),swap=value('swap',0,30,false);
    const regular=value('regular',0,1000,true),min=value('decaf-min',0,1000,true),max=value('decaf-max',0,1000,true);
    if([cups,swap,regular,min,max].some(v=>v===null))return error('잔 수와 확인된 카페인 수치를 모두 입력하세요. 잔 수는 정수 0~30(현재 잔 수는 1 이상), 카페인은 0~1000mg, 소수점 둘째 자리까지입니다.');
    if(swap>cups)return error('바꿀 잔 수가 현재 잔 수를 초과합니다.');
    if(min>max)return error('디카페인 최소값은 최대값 이하여야 합니다.');
    const before=cups*regular,remain=cups-swap,afterMin=remain*regular+swap*min,afterMax=remain*regular+swap*max;
    const dMin=before-afterMax,dMax=before-afterMin;
    let outcome='unchanged';
    if(dMin>0)outcome='decrease';else if(dMax<0)outcome='increase';else if(dMin!==0||dMax!==0)outcome='uncertain';
    result.textContent='현재 일반 캡슐: '+fmt(before)+'mg/일\n변경 후: '+fmt(afterMin)+'~'+fmt(afterMax)+'mg/일\n감소량(음수는 증가): '+fmt(dMin)+'~'+fmt(dMax)+'mg/일\n일반 '+remain+'잔 · 디카페인 '+swap+'잔';
    if(swap>0){official.href=sources[system];official.hidden=false;official.dataset.system=system;}
    if(remain>0){guide.href=paths[system];guide.hidden=false;guide.dataset.system=system;}
    send('decaf_caffeine_compare',{system,outcome});
  });
  guide.addEventListener('click',()=>{if(!guide.hidden&&guide.dataset.system)send('decaf_to_capsule',{destination:guide.dataset.system});});
  document.querySelector('[data-next=main]').addEventListener('click',()=>send('decaf_to_capsule',{destination:'main'}));
})();
