(function(){
  const $=id=>document.getElementById('payback-'+id);
  const system=$('system'), fields=['machine','cups','cafe','home','maintenance'].map($), result=$('result');
  [system,...fields].forEach(el=>{const clear=()=>result.textContent='';el.addEventListener('input',clear);el.addEventListener('change',clear);});
  function read(el){return el.value.trim()!==''&&el.checkValidity()&&Number.isInteger(el.valueAsNumber)?el.valueAsNumber:null;}
  const won=n=>n.toLocaleString('ko-KR')+'원';
  $('run').addEventListener('click',()=>{
    result.textContent='';
    if(!['original','vertuo','undecided'].includes(system.value)){result.textContent='고려 중인 머신 시스템을 선택하세요.';return;}
    const vals=fields.map(read);
    if(vals.includes(null)){result.textContent='모든 비용과 잔 수를 표시된 범위의 정수로 입력하세요. 해당 비용이 없으면 0을 입력하세요.';return;}
    const [machine,cups,cafe,home,maint]=vals;
    const cafeMonth=cups*cafe,homeMonth=cups*home+maint,saving=cafeMonth-homeMonth,cafeYear=cafeMonth*12,homeYear=machine+12*homeMonth,net=cafeYear-homeYear;
    const outcome=saving>0?'positive':saving===0?'tie':'negative';
    const recovery=saving>0?(machine===0?'초기 구입비가 없어 별도 회수 기간이 없습니다.':'초기 구입비 회수: 약 '+Math.ceil(machine/saving).toLocaleString('ko-KR')+'개월 (월말 기준).'):(saving===0?'월 절약액이 0원이라 머신 구입비를 절약액으로 회수할 수 없습니다.':'월 절약액이 음수여서 머신 구입비 회수 시점을 계산할 수 없습니다.');
    const rows=[
      '월 카페 비용 '+won(cafeMonth)+' · 집 커피 비용 '+won(homeMonth),
      '월 '+(saving>=0?'절약액 ':'추가 비용 ')+won(Math.abs(saving)),
      '첫해 카페 비용 '+won(cafeYear)+' · 집 커피 비용(머신 포함) '+won(homeYear),
      '첫해 '+(net>=0?'절약액 ':'추가 비용 ')+won(Math.abs(net)),
      recovery
    ];
    rows.forEach((row,i)=>{const p=document.createElement('p');if(i===1||i===4)p.className='big';p.textContent=row;result.append(p);});
    if(typeof gtag==='function')gtag('event','coffee_machine_payback',{tool_id:'capsule-check',system:system.value,outcome});
  });
  document.querySelectorAll('[data-payback-next]').forEach(a=>a.addEventListener('click',()=>{if(typeof gtag==='function')gtag('event','payback_to_capsule',{tool_id:'capsule-check',destination:a.dataset.paybackNext});}));
})();
