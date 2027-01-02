(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('winter-duvet-share'),result=$('share-result'),box=$('buy-options'),links=[$('buy-a'),$('buy-b')];
 const products={ss:['슈퍼싱글','blanket-ss','https://link.coupang.com/a/jEJB89A3oa'],queen:['퀸','blanket-queen','https://link.coupang.com/a/jEJKNuOhrM'],king:['킹','blanket-king','https://link.coupang.com/a/jEJTiDrp4S']};
 const sizeIds=['bed','drop','overlap','length','aw','al','bw','bl'],priceIds=['ap','bp'];
 const event=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...fields});};
 const cm=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2})+'cm',won=n=>n.toLocaleString('ko-KR')+'원';
 function clear(){result.textContent='';box.hidden=true;for(const link of links){link.hidden=true;link.removeAttribute('href');delete link.dataset.product;link.textContent='';}form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));}
 function read(id){
  const el=$(id),raw=el.value.trim(),n=el.valueAsNumber;
  if(!raw&&!el.validity.badInput&&priceIds.includes(id))return null;
  if(!raw||!Number.isFinite(n)||!el.validity.valid)throw Error(id);
  return n;
 }
 function offer(link,ok,key,label){
  if(!ok||!Object.hasOwn(products,key))return;
  const [size,product,url]=products[key];link.href=url;link.dataset.product=product;
  link.textContent=label+' · 쿠팡에서 '+size+' 이불 보기 (실제 옵션 확인)';link.hidden=false;box.hidden=false;
 }
 const describe=(label,w,l,need,length)=>label+': '+(w>=need&&l>=length?'입력 치수 충족':'치수 부족')+'\n  가로 '+(w>=need?'여유 ':'부족 ')+cm(Math.abs(w-need))+' / 세로 '+(l>=length?'여유 ':'부족 ')+cm(Math.abs(l-length));
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();let v={};
  try{for(const id of [...sizeIds,...priceIds])v[id]=read(id);}
  catch(err){const el=$(err.message);if(!el)throw err;el.setAttribute('aria-invalid','true');result.textContent=el.labels[0].textContent+': '+el.min+'~'+el.max+' 범위, '+el.step+' 단위 숫자를 입력하세요.';el.focus();event('winter_duvet_share_compare',{outcome:'invalid'});return;}
  const needA=v.bed+2*v.drop,needB=v.bed/2+v.drop+v.overlap/2,okA=v.aw>=needA&&v.al>=v.length,okB=v.bw>=needB&&v.bl>=v.length;
  const outcome=okA&&okB?'both':okA?'shared_only':okB?'separate_only':'neither';
  const lines=['공동 1장 최소 폭 '+cm(needA),'각자 2장 한 장당 최소 폭 '+cm(needB),'목표 길이 '+cm(v.length),describe('A 공동 1장',v.aw,v.al,needA,v.length),describe('B 각자 2장(한 장당)',v.bw,v.bl,needB,v.length)];
  if(v.ap!==null)lines.push('A 1장 결제액 '+won(v.ap));
  if(v.bp!==null)lines.push('B 2장 결제액 '+won(v.bp));
  if(okA&&okB&&v.ap!==null&&v.bp!==null)lines.push(v.ap===v.bp?'두 선택지 결제액 동일':(v.ap<v.bp?'A 공동 1장':'B 각자 2장')+'이 '+won(Math.abs(v.ap-v.bp))+' 저렴 (입력한 치수·결제액 기준)');
  else if(v.ap===null||v.bp===null)lines.push('가격 비교: 두 주문의 결제액을 입력하면 비교할 수 있습니다.');
  else lines.push('치수 미충족 후보가 있어 저렴한 쪽을 구매 적합으로 추천하지 않습니다.');
  result.textContent=lines.join('\n');
  offer(links[0],okA,$('as').value,'A 공동 1장');offer(links[1],okB,$('bs').value,'B 각자 2장');
  event('winter_duvet_share_compare',{outcome});
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>event('winter_duvet_to_bedding',{destination:a.dataset.next})));
})();
