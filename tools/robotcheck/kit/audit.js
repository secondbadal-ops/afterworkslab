(() => {
'use strict';
const $=id=>document.getElementById(id), K=KitAudit;
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
const add=(select,val,text)=>select.add(new Option(text,val));
let stage='before', out=null, sample=false;
const fields={};
function hide(){
 out=null;$('request').value='';$('copied').textContent='';$('decisions').replaceChildren();$('output').hidden=true;
 $('error').textContent='';$('sample').textContent=sample?'예시 값 포함 · 내 자료는 처음부터 버튼으로 시작':'';
}
function peer(){
 const previous=$('other').value;
 $('other').replaceChildren();add($('other'),'','비교 안 함');
 for(const m of K.models)if(m!==$('model').value)add($('other'),m,m);
 if(previous!==$('model').value)$('other').value=previous;
}
function sync(){
 $('kitHint').hidden=![$('model').value,$('other').value].includes('X20 Pro');
 const after=stage==='after';
 $('before').setAttribute('aria-pressed',String(!after));$('after').setAttribute('aria-pressed',String(after));
 $('choices').classList.toggle('delivered',after);
 $('how').textContent='같은 종류가 여러 개면 같은 품번인지 확인한 뒤 한 번만 선택하세요. 번호가 목록에 없으면 ‘표 밖의 번호’로 두세요.'+(after?' 받은 것이 없으면 ‘미동봉’을 고르세요.':'');
 for(const f of Object.values(fields)){
   f.ordered.disabled=!f.active.checked;f.received.disabled=!f.active.checked||!after;
   f.ordered.parentElement.hidden=f.ordered.disabled;f.received.parentElement.hidden=f.received.disabled;f.ordered.lastElementChild.disabled=!after;f.ordered.lastElementChild.hidden=!after;
   if(!after&&f.ordered.value==='none')f.ordered.value='';
 }
 hide();
}
function box(kind,which,title,container){
 const wrap=el('div'), label=el('label',title), input=el('select');
 input.id=kind+'-'+which;label.htmlFor=input.id;input.setAttribute('aria-label',K.kinds[kind]+' '+title);
 add(input,'','번호 미표기');
 for(const a of K.items(kind))add(input,a.code,a.code);
 add(input,'unknown','표 밖의 번호');
 if(which==='ordered')add(input,'none','주문 안 함');else add(input,'missing','미동봉');
 wrap.append(label,input);container.append(wrap);return input;
}
for(const [key,list] of [['market',K.markets],['brand',K.labels]])for(const [id,name] of Object.entries(list))add($(key),id,name);
add($('model'),'','기종 선택');for(const m of K.models)add($('model'),m,m);
for(const [kind,name] of Object.entries(K.kinds)){
 const line=el('div','','opt'), active=el('input');active.type='checkbox';active.id='add-'+kind;
 const label=el('label');label.htmlFor=active.id;label.append(active,el('span',name));line.append(label);
 const ordered=box(kind,'ordered','선택 옵션',line),received=box(kind,'received','받은 포장',line);
 fields[kind]={active,ordered,received};$('choices').append(line);
}
function reset(){
 stage='before';sample=false;
 $('model').value='';$('other').value='';$('market').value='mix';$('brand').value='unclear';
 for(const [k,f] of Object.entries(fields)){f.active.checked=['bag','filter','pad'].includes(k);f.ordered.value=f.received.value='';}
 peer();sync();
}
function current(){
 return {stage,model:$('model').value,other:$('other').value,market:$('market').value,brand:$('brand').value,
 rows:Object.entries(fields).filter(([,f])=>f.active.checked).map(([kind,f])=>({kind,ordered:f.ordered.value,received:stage==='after'?f.received.value:''}))};
}
function paint(r,input){
 const card=el('div','','card'), line=el('div','','row');
 const className=r.differences.length?'bad':r.issues.length?'warn':'good';
 line.append(el('h3',K.kinds[r.kind]),el('span',K.marks[r.badge],'state pill '+className));card.append(line);
 card.append(el('div','옵션 '+K.label(r.ordered)+(input.stage==='after'?' → 포장 '+K.label(r.received):''),'resultText'));
 if(r.issues.length)card.append(el('div','확인할 내용: '+r.requests.join(' · '),'reason'));
 const desc=el('div','','verdict');
 if(input.other){
   const overlap=r.ref.filter(a=>a.both.length);
   desc.textContent=overlap.length?'두 기종을 함께 명시한 정품 번호: '+overlap.map(a=>a.code+' ('+a.both.map(m=>K.regions[m]).join('·')+')').join(', ')+'.':'한국·영국 표에서 두 기종을 함께 명시한 품번을 찾지 못했어요.';
 }else desc.textContent='제조사 사양에 기종과 품번이 함께 적힌 지역이에요.';
 card.append(desc);
 const table=el('div','','breakdown');
 for(const a of r.ref){
   const tr=el('div','','refline'+(a.code===r.highlight?' chosen':''));
   tr.append(el('b',a.code));
   for(const d of a.detail)tr.append(el('span',d.name+' : '+(d.regions.map(v=>K.regions[v]).join('·')||'미기재')));
   table.append(tr);
 }
 card.append(table);
 if(r.kind==='cut')card.append(el('div','X20 Max용 헤어컷 브러시는 지역별 번호가 달라요. 두 번호를 같은 부품으로 바꾸어 읽지 않아요.','hint'));
 const refs=el('div','','inlineRef');
 for(const id of new Set(r.ref.flatMap(a=>a.refs))){const s=K.sources[id],link=el('a',s.name+' ↗');link.href=s.url;link.target='_blank';link.rel='noopener noreferrer';refs.append(link);}
 card.append(refs);$('decisions').append(card);
}
function go(){
 hide();
 const input=current();
 try{out=K.assess(input);}catch(e){$('error').textContent=e.message;return;}
 $('caption').textContent=(sample?'가상 예시 · ':'')+out.header;
 $('summary').textContent=out.follow?'판매자에게 '+out.follow+'종을 확인하세요':'선택한 '+out.matched+'종의 표기가 일치해요';
 $('totals').textContent='전체 '+out.result.length+'종 · 표기 일치 '+out.matched+'종 · 확인 필요 '+out.follow+'종'+(stage==='after'?' (주문과 차이 '+out.diff+'종 포함)':'');
 $('request').value=(sample&&out.request?'[가상 예시]\n':'')+out.request;
 $('followup').hidden=!out.follow;
 for(const r of out.result)paint(r,input);
 $('output').hidden=false;
 $('summary').focus({preventScroll:true});$('output').scrollIntoView({block:'start'});
}
function demo(after){
 reset();sample=true;stage=after?'after':'before';$('model').value='X20 Pro';peer();
 if(!after)$('other').value='X20+';
 $('brand').value=after?'oem':'third';$('market').value='kr';
 for(const [k,v] of Object.entries(after?{bag:['B101CN-CHD','B101CN-CHD'],filter:['D109GL-GLW','STLW01ZHM'],pad:['B105GL-TB','B105GL-TB']}:{bag:['B101CN-CHD'],filter:['STLW01ZHM'],pad:['B101CN-TB'],main:['B101CN-ZS'],side:['B101CN-BS']})){
   const f=fields[k];f.active.checked=true;f.ordered.value=v[0];f.received.value=v[1]||'';
 }
 sync();go();
}
$('demo1').onclick=()=>demo(false);$('demo2').onclick=()=>demo(true);
$('inspect').oninput=hide;
$('inspect').onchange=e=>{if(e.target===$('model'))peer();sync();};
$('inspect').onsubmit=e=>{e.preventDefault();go();};
$('reset').onclick=()=>{reset();$('model').focus();};
$('clear').onclick=()=>{for(const f of Object.values(fields)){f.active.checked=false;f.ordered.value=f.received.value='';}sync();};
for(const s of ['before','after'])$(s).onclick=()=>{if(stage!==s)for(const f of Object.values(fields))f.received.value='';stage=s;sync();};
$('copy').onclick=async()=>{
 if(!out?.request)return;const saved=out;
 try{await navigator.clipboard.writeText($('request').value);if(saved===out)$('copied').textContent='복사했어요. 직접 확인한 뒤 보내세요.';}
 catch{if(saved===out){$('request').select();$('copied').textContent='선택된 문장을 길게 누르거나 Ctrl/Cmd+C로 복사하세요.';}}
};
$('download').onclick=()=>{
 if(!out)return;
 const blob=new Blob(['\uFEFF',sample?'[가상 예시]\n':'',out.report],{type:'text/plain;charset=utf-8'});
 const link=el('a');link.download='robotcheck-kit.txt';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
reset();$('tool').hidden=false;
const seed=DustGuide.seed(location.search,'kit');
if(seed){
 $('model').value=seed.model;peer();$('other').value=seed.other;
 if(seed.cover)fields.cover.active.checked=true;
 sync();
}
})();
