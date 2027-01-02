(()=>{
 'use strict';
 const $=id=>document.getElementById(id),form=$('duvet-attachment-check'),result=$('attachment-result'),box=$('buy-options'),buy=$('buy');
 const positions=[['tl','왼쪽 위 모서리'],['tr','오른쪽 위 모서리'],['bl','왼쪽 아래 모서리'],['br','오른쪽 아래 모서리'],['t','위 중앙'],['b','아래 중앙'],['l','왼쪽 중앙'],['r','오른쪽 중앙']];
 const patterns={4:['tl','tr','bl','br'],'6v':['tl','tr','bl','br','t','b'],'6h':['tl','tr','bl','br','l','r'],8:positions.map(p=>p[0])};
 const products={ss:['슈퍼싱글','blanket-ss','https://link.coupang.com/a/jEJB89A3oa'],queen:['퀸','blanket-queen','https://link.coupang.com/a/jEJKNuOhrM'],king:['킹','blanket-king','https://link.coupang.com/a/jEJTiDrp4S']};
 const opts='<option value="unknown">미확인</option><option value="yes">있음</option><option value="no">없음</option>';
 $('positions').innerHTML=positions.map(([id,label])=>'<div class="position" id="row-'+id+'"><strong>'+label+'</strong><label for="cover-'+id+'">커버 끈<select id="cover-'+id+'" aria-label="'+label+' 커버 끈">'+opts+'</select></label><label for="insert-'+id+'">솜 고리<select id="insert-'+id+'" aria-label="'+label+' 솜 고리">'+opts+'</select></label></div>').join('');
 const emit=(name,fields)=>{if(typeof gtag==='function')gtag('event',name,{tool_id:'blanket-check',...fields});};
 function clear(){result.textContent='';box.hidden=true;buy.removeAttribute('href');delete buy.dataset.product;buy.textContent='';}
 function required(){return patterns[$('need').value]||patterns[4];}
 function updateRows(){const need=required();positions.forEach(([id])=>{$('row-'+id).hidden=!need.includes(id);});}
 form.addEventListener('input',clear);form.addEventListener('change',()=>{clear();updateRows();});updateRows();
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();const need=required();let matched=[],missing=[],unknown=[];
  positions.filter(([id])=>need.includes(id)).forEach(([id,label])=>{
   const c=$('cover-'+id).value,i=$('insert-'+id).value;
   if(c==='no'||i==='no')missing.push(label+' ('+[c==='no'?'커버 끈 없음':'',i==='no'?'솜 고리 없음':''].filter(Boolean).join('·')+')');
   else if(c==='yes'&&i==='yes')matched.push(label);else unknown.push(label);
  });
  const size=$('size').value,want=$('wanted').value,actual=$('actual').value;
  const closure=want==='any'?'not_required':(want==='other'||actual==='unknown'||actual==='other')?'unknown':want===actual?'match':'mismatch';
  const outcome=missing.length||size==='no'||closure==='mismatch'?'mismatch':unknown.length||size!=='yes'||closure==='unknown'?'hold':'match';
  const lines=[outcome==='match'?'입력한 고정 위치·치수·여밈 조건 충족':outcome==='mismatch'?'구매 전 불일치 조건 확인 필요':'판정 보류 · 아직 확인할 항목이 있습니다',
   '필요 '+need.length+'곳 중 연결 확인 '+matched.length+'곳',
   '연결 누락 '+missing.length+'곳'+(missing.length?': '+missing.join(', '):''),
   '위치 미확인 '+unknown.length+'곳'+(unknown.length?': '+unknown.join(', '):''),
   '치수: '+(size==='yes'?'확인됨':size==='no'?'불일치':'미확인'),
   '여밈: '+({not_required:'선호 없음',match:'선호 일치',mismatch:'선호 불일치',unknown:'판매자 확인 필요'}[closure]),
   '실제 끈 길이·고리 폭과 장착 상태는 별도로 확인하세요.'];
  result.textContent=lines.join('\n');
  const key=$('discover').value;
  if(outcome==='match'&&Object.hasOwn(products,key)){
   const [label,product,url]=products[key];buy.href=url;buy.dataset.product=product;buy.textContent='쿠팡에서 '+label+' 이불 후보 보기 (옵션·고리 위치 별도 확인)';box.hidden=false;
  }
  emit('duvet_cover_attachment_check',{outcome,pattern:$('need').value,closure});
 });
 document.querySelectorAll('[data-next]').forEach(a=>a.addEventListener('click',()=>emit('duvet_cover_to_bedding',{destination:a.dataset.next})));
})();
