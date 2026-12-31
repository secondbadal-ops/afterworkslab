(function(){
  const $=id=>document.getElementById(id);
  const result=$('fill-result');
  const parts=['a','b'].map(k=>['w','l','unit','value'].map(s=>$('fill-'+k+'-'+s)));
  parts.flat().forEach(el=>{const reset=()=>result.textContent='';el.addEventListener('input',reset);el.addEventListener('change',reset);});
  function num(el){return el.value.trim()!==''&&el.checkValidity()&&Number.isFinite(el.valueAsNumber)?el.valueAsNumber:null;}
  function read([w,l,unit,value]){
    const width=num(w), length=num(l), amount=num(value), u=unit.value;
    if(width===null||length===null||amount===null||!['g','gsm'].includes(u))return null;
    const area=width*length/10000;
    return {area,gram:u==='g'?amount:amount*area,gsm:u==='g'?amount/area:amount};
  }
  const f=n=>Number(n.toFixed(1)).toLocaleString('ko-KR',{maximumFractionDigits:1});
  $('fill-run').addEventListener('click',()=>{
    result.textContent='';
    const a=read(parts[0]),b=read(parts[1]);
    if(!a||!b){result.textContent='두 후보 모두 실제 치수(50~300cm, 0.5cm 단위), 충전재 단위와 숫자(1~10,000 정수)를 입력하세요. 전체 무게만 있으면 비교를 보류합니다.';return;}
    const x=Math.round(a.gsm*10),y=Math.round(b.gsm*10);
    const outcome=x===y?'same_rounded':x>y?'a_higher':'b_higher';
    const text=[
      'A: 면적 '+f(a.area)+'m² · 충전재 총량 '+f(a.gram)+'g · 면적당 '+f(a.gsm)+'g/m²',
      'B: 면적 '+f(b.area)+'m² · 충전재 총량 '+f(b.gram)+'g · 면적당 '+f(b.gsm)+'g/m²',
      x===y?'표시 정밀도(0.1g/m²)에서 면적당 충전량이 같습니다.':(x>y?'A':'B')+'의 면적당 충전량이 약 '+f(Math.abs(x-y)/10)+'g/m² 높습니다. 보온성 순위는 아닙니다.'
    ];
    text.forEach(t=>{const p=document.createElement('p');p.textContent=t;result.append(p);});
    if(typeof gtag==='function')gtag('event','blanket_fill_weight_compare',{tool_id:'blanket-check',outcome});
  });
  document.querySelectorAll('[data-fill-next]').forEach(a=>a.addEventListener('click',()=>{if(typeof gtag==='function')gtag('event','fill_to_size',{tool_id:'blanket-check',destination:a.dataset.fillNext});}));
})();
