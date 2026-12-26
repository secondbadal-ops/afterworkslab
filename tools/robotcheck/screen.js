(() => {
'use strict';
const $=id=>document.getElementById(id);
const E=globalThis.DustEngine,C=globalThis.DustCSV,D=globalThis.DustData;
function el(tag,text='',cls=''){
  const n=document.createElement(tag);if(text!=='')n.textContent=text;if(cls)n.className=cls;return n;
}
function node(tag,cls,...kids){const v=el(tag,'',cls);v.append(...kids);return v;}
function btn(text,fn,cls='quiet'){const n=el('button',text,cls);n.type='button';n.addEventListener('click',fn);return n;}
function showView(scroll=true){
  const page=['bulk','rules'].includes(location.hash.slice(1))?location.hash.slice(1):'match';
  for(const v of document.querySelectorAll('.view'))v.hidden=v.id!==page;
  for(const a of document.querySelectorAll('nav a'))if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  if(scroll)window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>showView());showView(false);
const focusResult=id=>{const n=$(id);n.focus({preventScroll:true});if(id==='tableBox'||matchMedia('(max-width:800px)').matches)n.scrollIntoView({block:'start'});};
function saveFile(name,text,mime='text/plain'){
  const file=new Blob([text],{type:mime+';charset=utf-8'}),link=el('a');link.href=URL.createObjectURL(file);link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function anchor(key){
  const s=D.sources[key],a=el('a',s.title+' ↗');a.target='_blank';a.rel='noreferrer noopener';a.href=s.url;return a;
}
const chip=r=>el('span',r.display,'state '+E.states[r.state][1]);
function memo(text){
  $('copyText').value=text;$('copyMsg').textContent='';$('note').showModal();$('copyText').select();
}
$('copy').onclick=async()=>{
  const n=$('copyText');try{await navigator.clipboard.writeText(n.value);$('copyMsg').textContent='복사했어요.';}catch{n.focus();n.select();$('copyMsg').textContent='선택한 내용을 직접 복사하세요.';}
};
$('close').onclick=()=>$('note').close();
$('txt').onclick=()=>saveFile('로봇체크-메모.txt',$('copyText').value);
for(const s of E.suggestions)$('models').append(new Option(s,s));
for(const [p,[name]] of Object.entries(D.parts))$('parts').append(new Option(name,p));
for(const [p,name] of Object.entries(E.regions))$('region').append(new Option(name,p));
for(const k of ['UNKNOWN','OEM','THIRD'])$('kind').append(new Option(E.labels[k],k));
const machine=$('machine'),part=$('part'),region=$('region'),kind=$('kind'),title=$('name');
const original=$('result').firstElementChild;
let active=null,clearPurchase=()=>{};
let ownModel=false,ownPart=false,filledDemo=false;
function sourceChanged(e){
  // A sample's KR/OEM choice is not an assertion about the visitor's product.
  if(filledDemo&&(e.target===machine||e.target===part))kind.value='UNKNOWN';
  if(e.target===machine)ownModel=true;
  if(e.target===part)ownPart=true;
  if(ownModel&&ownPart)filledDemo=false;
  invalidate();
}
function readForm(){
  return {model:machine.value,part:part.value,market:region.value,label:kind.value,title:title.value};
}
function setSamsungOffer(enabled){const a=document.getElementById('samsungOfferLink');if(!a)return;if(enabled){a.href=a.dataset.href;a.removeAttribute('tabindex')}else{a.removeAttribute('href');a.tabIndex=-1}a.setAttribute('aria-disabled',enabled?'false':'true');a.style.pointerEvents=enabled?'':'none';a.style.opacity=enabled?'':'.45';}
function invalidate(){
  setSamsungOffer(false);
  clearPurchase();
  if(active){active=null;$('result').replaceChildren(original);$('costbox').hidden=true;$('costbox').open=false;resetOffers();}
  const m=E.identify(machine.value), candidates=E.recommendations(machine.value,region.value),picks=$('picks');
  picks.replaceChildren();
  const guide=DustGuide.link(machine.value), jump=$('modelHint');
  jump.replaceChildren();jump.hidden=!guide;
  if(guide){
    const a=el('a',guide.text+' →');
    a.href=guide.url;jump.append(a);
  }
  $('identify').textContent=!m.r?'본체 밑면 또는 앱에서 모델명 전체를 확인하세요.':m.station?'도크 번호예요. 본체 라벨을 확인하세요.':m.known?m.sm?(Object.hasOwn(D.packages,m.r)?'삼성 · '+D.packages[m.r]+' 패키지':'삼성 · 적용표의 전체 코드'):'샤오미 · '+m.xn:'등록된 전체 모델명과 다릅니다. 접미사도 확인하세요.';
  if(candidates.length){
    picks.append(el('div','관련 품번 · 선택 후 지역과 상품 표기까지 대조하세요.'));
    for(const p of candidates){
      const v=E.assess({model:machine.value,part:p,market:region.value,label:'OEM',title:''});
      const label=p+(v&&v.state==='exact'?' · 적용표 일치':v&&v.state==='line'?' · 제품군 기준, 확인 필요':' · 확인 필요');
      picks.append(btn(label,()=>{part.value=p;sourceChanged({target:part});kind.focus();}));
    }
  }else if(m.r)picks.append(el('span','관련 품번을 찾지 못했어요. 입력한 조합의 근거를 확인해 보세요.'));
}
$('check').addEventListener('input',sourceChanged);
$('check').addEventListener('change',sourceChanged);
$('check').addEventListener('reset',()=>{
  ownModel=ownPart=filledDemo=false;
  clearPurchase();queueMicrotask(invalidate);
});
function inquiry(r){
  return '안녕하세요. '+E.regions[r.market]+' 로봇청소기 '+r.model+'에 사용할 먼지봉투를 찾고 있습니다.\n'+
    '선택한 옵션의 번호가 '+r.part+'인지, 제조사 정품인지 별도 호환품인지 확인 부탁드립니다.\n'+
    '본체 모델 전체와 기본 스테이션 기준으로 장착할 수 있을까요? 고정부 사진과 미개봉 반품 조건도 알려주시면 감사하겠습니다.';
}
function draw(r,example=false){
  setSamsungOffer(!example&&r.part==='VCA-RDB95B'&&r.market==='KR'&&r.label==='OEM'&&r.state==='line');
  clearPurchase();
  if(!active||active.model!==r.model||active.part!==r.part||active.market!==r.market||active.label!==r.label){resetOffers();$('costbox').open=false;}
  active=r;
  const box=node('div','resultCard',node('div','row',chip(r),el('span','근거판 '+D.version,'hint')));
  if(example){
    const back=btn('내 모델 확인하기',()=>{
      if(filledDemo){
        machine.value=part.value=title.value='';kind.value='UNKNOWN';region.value='KR';
        ownModel=ownPart=filledDemo=false;
      }
      invalidate();machine.focus();
    },'secondary');
    box.append(node('div','demoFlag',el('strong','예시 결과 · 내 기기 판정이 아니에요'),back));
  }
  const headlines={exact:'모델과 품번이 일치해요.',line:'제조사 조건에 들어가요.',global:'현지 사양을 한 번 더 확인하세요.',other:'이 조합은 주문을 보류하세요.',wrong:'다른 부품을 고르셨어요.',unknown:'지금은 판단을 보류할게요.',seller:'정품 표만으로는 알 수 없어요.',conflict:'상품 표기를 다시 확인하세요.'};
  const line=(k,v)=>node('div','row',el('span',k),el('b',v));
  const ticket=node('div','ticket',line('본체',r.model),line('부품',r.part),el('div',[E.regions[r.market],E.labels[r.label],r.canonical&&r.canonical!==r.model?r.canonical:''].filter(Boolean).join(' · '),'hint'));
  box.append(el('h2',headlines[r.state]),ticket,el('p',r.why),el('p',r.action,'tip'));
  if(r.refs.length){
    const refs=node('details','evidence',el('summary','대조한 제조사 자료 '+r.refs.length+'건'));
    for(const k of r.refs)refs.append(anchor(k),el('p',D.sources[k].detail));box.append(refs);
  }
  const tools=node('div','actions',btn('확인 메모',()=>memo(E.receipt(r)),'secondary'),btn('판매자 문의문',()=>memo(inquiry(r)),'secondary'));
  const official=DustGuide.official(r);
  if(official){
    const wrap=node('div','jump'), view=el('a',official.text+' ↗');
    view.href=official.url;view.target='_blank';view.rel='noreferrer noopener';
    wrap.append(view);box.append(wrap);
    if(!example){
      const status=el('span','','copyState');status.setAttribute('role','status');
      const copyPart=btn('품번 복사',async()=>{
        if(active!==r)return;
        try{
          await navigator.clipboard.writeText(r.part);
          if(active===r)status.textContent=r.part+' 복사 완료';
        }catch{if(active===r)memo(r.part);}
      },'secondary');
      copyPart.setAttribute('aria-label',r.part+' 품번 복사');
      box.append(node('div','actions',copyPart,status));
    }
    if(!example&&ownModel&&ownPart&&globalThis.DustPurchase){
      const initial=JSON.stringify(readForm());
      clearPurchase=DustPurchase.attach(box,r,()=>active===r&&ownModel&&ownPart&&!filledDemo&&JSON.stringify(readForm())===initial);
    }
  }
  box.append(tools);
  const ready=['exact','line'].includes(r.state);$('costbox').hidden=!ready;
  if(ready){
    $('costnote').textContent=r.part+' · 같은 상품의 옵션만 입력하세요. '+(r.state==='line'?'제품군 기준이므로 구매 전에 본체와 도크를 확인하세요.':'표시 가격을 그대로 넣으세요.');
    box.append(btn('묶음별 총액 비교 ↓',()=>{$('costbox').open=true;$('costbox').scrollIntoView({block:'start'});$('need').focus({preventScroll:true});}));
  }
  $('result').replaceChildren(box);focusResult('result');
  if(example)$('result').scrollIntoView({block:'start'});
}
$('check').onsubmit=e=>{
  e.preventDefault();draw(E.assess(readForm()),filledDemo);
}
$('tryExample').onclick=()=>{
  draw(E.assess({model:'VR30T85513W',part:'DJ67-00878B',market:'KR',label:'OEM',title:''}),true);
};
const demos=[['VR90F01AAG98C','VCA-RDB95B'],['X10+','B101CN-CHD'],['VR30T85513W','VCA-ADB95B']];
for(const n of document.querySelectorAll('[data-demo]'))n.onclick=()=>{
  ownModel=ownPart=false;filledDemo=true;
  [machine.value,part.value]=demos[Number(n.dataset.demo)];region.value='KR';kind.value='OEM';title.value='';invalidate();$('check').requestSubmit();
};
const offers=$('offers');
function relabel(){
  $('plan').replaceChildren();$('more').disabled=offers.children.length>=5;
  [...offers.children].forEach((r,i)=>{
    const key='ABCDE'[i];r.firstChild.textContent=key;r.lastChild.disabled=offers.children.length<=1;r.lastChild.setAttribute('aria-label',key+' 옵션 삭제');
    [...r.querySelectorAll('input')].forEach((n,j)=>n.setAttribute('aria-label',key+' '+['묶음 매수','팩 가격','배송비','무료배송 기준 금액','최대 구매 팩 수'][j]));
  });
}
function addOffer(arr=['','',0,'','']){
  arr=[arr[0]??'',arr[1]??'',arr[2]??0,arr[3]??'',arr[4]??''];
  const wrap=node('div','offer',el('b',''));
  arr.forEach((v,i)=>{
    const n=el('input');n.type='number';n.inputMode='numeric';n.required=i<3;n.min=i>=2?0:1;if(i>=3)n.placeholder='선택';n.max=i===0?100:i===4?1000:10000000;n.value=v;wrap.append(n);
  });
  wrap.append(btn('×',()=>{wrap.remove();relabel();},'remove'));offers.append(wrap);relabel();
}
function resetOffers(){
  $('need').value=8;offers.replaceChildren();addOffer();addOffer();
}
$('more').onclick=()=>addOffer();
$('mock').onclick=()=>{$('need').value=8;offers.replaceChildren();addOffer([3,5900,0]);addOffer([5,9400,1000]);addOffer([10,17600,0]);$('shop').requestSubmit();};
$('shop').oninput=()=>$('plan').replaceChildren();
const won=n=>n.toLocaleString('ko-KR')+'원';
$('shop').onsubmit=e=>{
  e.preventDefault();if(!active||$('costbox').hidden)return;
  const need=Number($('need').value);
  const items=[...offers.children].map(r=>{const v=[...r.querySelectorAll('input')];return {size:Number(v[0].value),price:Number(v[1].value),fee:Number(v[2].value),freeAt:v[3].value===''?null:Number(v[3].value),maxPacks:v[4].value===''?null:Number(v[4].value)};});
  let plan;try{plan=E.plan(need,items);}catch(err){$('plan').replaceChildren(el('div',err.message));return;}if(!plan){$('plan').replaceChildren(el('div','최대 구매 수량으로는 필요량을 채울 수 없어요.'));return;}
  const singleCost=o=>{const cap=o.maxPacks==null?Infinity:o.maxPacks;const ns=new Set();const base=Math.ceil(need/o.size);if(base<=cap)ns.add(base);if(o.freeAt>0&&Math.ceil(o.freeAt/o.price)<=cap)ns.add(Math.ceil(o.freeAt/o.price));return ns.size?Math.min(...[...ns].map(n=>{const sub=o.price*n;return sub+(o.freeAt!=null&&sub>=o.freeAt?0:o.fee);})):Infinity;};
  const minSingle=Math.min(...items.map(singleCost));
  const lines=plan.picks.map((n,i)=>n?'ABCDE'[i]+' '+items[i].size+'매 × '+n+'팩':'').filter(Boolean).join(' + ');
  const pricing='총 '+plan.count+'매 · 여분 '+(plan.count-need)+'매 · 장당 약 '+won(Math.round(plan.cost/plan.count));
  const info=plan.cost===minSingle?'한 옵션만으로도 최저 결제액을 맞출 수 있어요.':'가장 저렴한 단일 옵션보다 '+won(minSingle-plan.cost)+' 저렴해요.';
  const details=items.map((o,i)=>{const n=plan.picks[i],sub=o.price*n,ship=n?(o.freeAt!=null&&sub>=o.freeAt?0:o.fee):o.fee;return 'ABCDE'[i]+' '+o.size+'매 '+won(o.price)+' + 배송비 '+won(ship)+(o.freeAt!=null?' (무료배송 기준 '+won(o.freeAt)+')':'')+(o.maxPacks!=null?' (최대 '+o.maxPacks+'팩)':'');}).join('\n');
  $('plan').replaceChildren(el('div',won(plan.cost),'money'),el('b',lines),el('div',pricing),el('div',info),
    btn('구매 메모',()=>memo([E.receipt(active),'','직접 입력한 가격 기준 · 필요 '+need+'매',details,lines+' = '+won(plan.cost),pricing,'옵션별 배송비 1회, 결제 전 옵션·쿠폰 확인'].join('\n'))));
};
resetOffers();
let records=[],filter='all',page=1,loadId=0;
function dirty(){records=[];$('tableBox').hidden=true;$('error').textContent='';loadId++;}
$('paste').oninput=dirty;
$('remove').onclick=()=>{dirty();$('paste').value='';$('file').value='';};
$('template').onclick=()=>saveFile('로봇체크-양식.csv',C.sample,'text/csv');
$('save').onclick=()=>saveFile('로봇체크-'+D.version+'.csv',C.exportRows(records),'text/csv');
$('fromFile').onclick=()=>{$('file').value='';$('file').click();};
$('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;dirty();$('paste').value='';const token=loadId;
  try{
    if(f.size>3000000)throw Error('파일은 3MB 이하여야 합니다.');
    const str=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());if(token!==loadId)return;
    $('paste').value=str;evaluate();
  }catch(e){if(token===loadId)$('error').textContent=e instanceof TypeError?'UTF-8 CSV로 다시 저장해 주세요.':e.message;}
};
function evaluate(){
  dirty();try{
    records=C.parse($('paste').value);filter='all';page=1;$('tableBox').hidden=false;paintTable();focusResult('tableBox');
  }catch(e){$('error').textContent=e.message;}
}
$('sample').onclick=()=>{$('paste').value=C.sample;evaluate();};
$('run').onclick=evaluate;
function paintTable(){
  const tests={all:()=>true,exact:r=>r.state==='exact',line:r=>r.state==='line',warn:r=>E.states[r.state][1]==='warn',bad:r=>E.states[r.state][1]==='bad',changed:r=>!['처음 검사','동일'].includes(r.delta)};
  $('total').textContent='총 '+records.length+'건 검사';$('filters').replaceChildren();
  const names={all:'전체',exact:'적용표',line:'제품군',warn:'보류',bad:'주의',changed:'변경'};
  for(const [k,test]of Object.entries(tests)){
    const count=records.filter(test).length;
    const n=btn(names[k]+' '+count,()=>{filter=k;page=1;paintTable();},filter===k?'active':'secondary');n.disabled=!count;n.setAttribute('aria-pressed',String(filter===k));$('filters').append(n);
  }
  const filtered=records.filter(tests[filter]),pages=Math.ceil(filtered.length/15);$('rows').replaceChildren();
  filtered.slice((page-1)*15,page*15).forEach(r=>{
    const meta=node('div','',el('h3',r.model),el('div',r.part),el('div',E.regions[r.market]+' · '+E.labels[r.label],'hint'));
    const status=node('div','',chip(r),el('p',r.why));if(r.title)status.append(el('div',r.title,'hint'));
    if(r.delta!=='처음 검사')status.append(el('div',r.delta,'hint'));
    $('rows').append(node('div','record',el('span',r.seq,'hint'),meta,status,btn('근거 메모',()=>memo(E.receipt(r)))));
  });
  const nav=d=>{page+=d;paintTable();focusResult('tableBox');};
  const prev=btn('← 이전',()=>nav(-1)),next=btn('다음 →',()=>nav(1));
  prev.disabled=page===1;next.disabled=page===pages;$('pager').replaceChildren(prev,el('span',page+' / '+pages,'hint'),next);$('pager').hidden=pages<=1;
}
for(const [k,s]of Object.entries(D.sources))$('sources').append(node('div','source',anchor(k),el('span',s.scope,'hint'),el('p',s.detail)));
$('stamp').textContent=D.version+' · '+Object.keys(D.sources).length+'개 문서에 근거한 고정 자료입니다. 실시간 제품 목록이 아닙니다.';
$('data').onclick=()=>saveFile('로봇체크-근거-'+D.version+'.json',JSON.stringify(D,null,2),'application/json');
for(const [k,xs] of [['삼성 서비스 · DJ67-00878A',D.a],['삼성 서비스 · DJ67-00878B',D.b],['삼성 패키지 · 제품군 비교',Object.keys(D.packages)],['샤오미 · 국내 기기와 본체 코드',D.xmodels.map(([n,c])=>n+(c?' ('+c+')':''))],['샤오미 · 글로벌 FAQ 36번의 추가 모델',D.globalList],['기준 봉투 품번',E.main]]){
  $('catalog').append(el('h3',k),el('p',xs.join(' · ')));
}
const seed=DustGuide.seed(location.search,'single');
if(seed){
 machine.value=seed.model;region.value=seed.region;part.value='';kind.value='UNKNOWN';title.value='';invalidate();
}
const sample=seed?null:new URLSearchParams(location.search).get('case');
if(sample==='steam'||sample==='xiaomi')document.querySelector('[data-demo="'+(sample==='steam'?0:1)+'"]').click();
})();
