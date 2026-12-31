(function(){
  const $=id=>document.getElementById(id);
  const fields=['queen-insert-w','queen-insert-l','queen-cover-w','queen-cover-l'].map($);
  const rotation=$('queen-cover-rotate'),result=$('queen-cover-result'),spec=$('queen-cover-spec'),next=$('queen-cover-next');
  function reset(){result.textContent='';spec.textContent='';spec.hidden=true;next.hidden=true;}
  [...fields,rotation].forEach(el=>{el.addEventListener('input',reset);el.addEventListener('change',reset);});
  function read(el){return el.value.trim()!==''&&el.checkValidity()&&Number.isFinite(el.valueAsNumber)?el.valueAsNumber:null;}
  function gap(label,n){return n===0?label+' 동일':label+' 커버가 솜보다 '+Math.abs(n)+'cm '+(n>0?'큼':'작음');}
  $('queen-cover-run').addEventListener('click',()=>{
    reset();
    const nums=fields.map(read);
    if(nums.includes(null)){result.textContent='가로·세로 4칸 모두 50~300cm, 0.5cm 단위의 숫자로 입력하세요.';return;}
    const [iw,il,cw,cl]=nums;
    const direct=cw===iw&&cl===il;
    const rotated=!direct&&rotation.value==='yes'&&cw===il&&cl===iw;
    const status=direct?'same':rotated?'rotated_same':'different';
    const details=gap('가로',cw-iw)+' · '+gap('세로',cl-il);
    if(direct)result.textContent='기재 치수 동일: '+details+'. 실제 봉제·두께 조건은 별도 확인하세요.';
    else if(rotated)result.textContent='90도 회전 시 기재 치수 동일. 고정끈·방향·봉제 조건을 다시 확인하세요. 정방향: '+details+'.';
    else result.textContent='기재 치수 차이: '+details+'. 판매처 권장 솜 치수를 확인하기 전에는 적합으로 판단하지 마세요.';
    spec.textContent='찾을 커버 내부 치수 기준: '+iw+'×'+il+'cm'+(rotation.value==='yes'&&iw!==il?' (회전 가능 시 '+il+'×'+iw+'cm도 대조)':'')+'. 상품 상세에서 이불솜에 맞는 권장 규격을 확인하세요.';
    spec.hidden=false;next.hidden=status==='different';
    if(typeof window.gtag==='function')window.gtag('event','queen_cover_size_check',{tool_id:'blanket-check',result:status});
  });
})();
