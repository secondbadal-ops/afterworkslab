(function(){
 'use strict';
 const $=id=>document.getElementById(id),form=$('capsule-holder-check'),result=$('holder-result'),guide=$('holder-guide'),custom=$('custom-fields');
 const paths={original:'../nespresso-original/',vertuo:'../nespresso-vertuo/'};
 const catalog={small:{original_loose:[10,true]},large:{original_loose:[100,true],vertuo_loose:[45,true]},insert:{vertuo_loose:[45,false]},drawer:{original_sleeve:[6,false]}};
 const event=(name,params)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'capsule-check',...params});};
 function clear(){result.textContent='';guide.hidden=true;guide.removeAttribute('href');delete guide.dataset.system;}
 function resetCustom(){$('confirmed').value='';$('capacity').value='';}
 form.querySelectorAll('select,input').forEach(el=>{el.addEventListener('input',clear);el.addEventListener('change',clear);});
 for(const id of ['system','mode','product'])$(id).addEventListener('change',()=>{resetCustom();custom.hidden=$('product').value!=='custom';});
 function integer(id,max){const raw=$(id).value.trim();if(!/^\d+$/.test(raw))return null;const n=Number(raw);return Number.isInteger(n)&&n>=1&&n<=max?n:null;}
 function showHold(msg,system,product,mode){result.textContent=msg;event('capsule_holder_capacity_check',{system,product,mode,outcome:'hold'});}
 const fmt=n=>n.toLocaleString('ko-KR');
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();
  const system=$('system').value,mode=$('mode').value,product=$('product').value;
  if(!Object.hasOwn(paths,system)){result.textContent='오리지널 또는 버츄오 중 하나를 확인하세요. 혼합 보관은 계산하지 않습니다.';return;}
  if(!['loose','sleeve'].includes(mode)||(!Object.hasOwn(catalog,product)&&product!=='custom')){result.textContent='보관 방식과 제품을 선택하세요.';return;}
  const qty=integer('quantity',10000),boxes=integer('boxes',100);
  if(qty===null||boxes===null){result.textContent='보관 수량 1~10,000, 같은 보관함 수 1~100의 정수를 입력하세요.';return;}
  let capacity,approx=false;
  if(product==='custom'){
   if($('confirmed').value!=='yes'){showHold('상품 용량이 같은 규격과 낱개/슬리브 단위인지 확인하세요.',system,product,mode);return;}
   capacity=integer('capacity',10000);
   if(capacity===null){result.textContent='확인된 1개당 용량을 1~10,000의 정수로 입력하세요.';return;}
  }else{
   const data=catalog[product][system+'_'+mode];
   if(!data){showHold('선택한 규격·보관 방식의 수용량은 공식 표기에서 확인하지 못했습니다. 다른 규격의 숫자를 대신 적용하지 않습니다.',system,product,mode);return;}
   [capacity,approx]=data;
  }
  const unit=mode==='loose'?'개':'상자',limit=capacity*boxes,needed=Math.ceil(qty/capacity),delta=limit-qty;
  const outcome=delta<0?'overflow':delta===0?'boundary':'within';
  const note=approx?'대략적인 용량 기준으로 계산한 값이며 실제 수납량을 보장하지 않습니다.':'제조사 최대 표기값 기준이며 실제 크기·배치는 별도 확인하세요.';
  result.textContent=(approx?'약 ':'')+'보관함 1개당 '+fmt(capacity)+unit+' / '+fmt(boxes)+'개 용량 '+fmt(limit)+unit+'\n'+(delta<0?'넘치는 수량 '+fmt(-delta)+unit:'남는 공간 '+fmt(delta)+unit+'분')+'\n계산상 필요한 보관함 '+fmt(needed)+'개'+(needed>boxes?' (추가 '+fmt(needed-boxes)+'개)':'')+'\n'+note;
  guide.href=paths[system];guide.hidden=false;guide.dataset.system=system;
  event('capsule_holder_capacity_check',{system,product,mode,outcome});
 });
 guide.addEventListener('click',()=>{if(!guide.hidden&&guide.dataset.system)event('holder_to_capsule',{destination:guide.dataset.system});});
 document.querySelector('[data-next=main]').addEventListener('click',()=>event('holder_to_capsule',{destination:'main'}));
})();
