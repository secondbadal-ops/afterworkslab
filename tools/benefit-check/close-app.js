import {snapshot,parseBaseline,compare,reviewSheets,formatFlags,outcomes,statusNames} from './close.js';
import {audit,parseText,guess,samples,money} from './audit.js';
import {workbook} from './sheet.js';
const sign=n=>n===null?'자료 없음':money(n);
const demoSources=samples.map((x,j)=>{
 const text=j===2?x.replace('-3300','-3000').replace('-900','-1200').replace('-1000','-700'):x;
 const data=parseText(text,j);
 return {data,map:guess(data,j)};
});
export function bindClose({byId,create,save}){
 const $=byId, decisions=new Map();
 let out=null,sources=null,demo=false,baseline=null,current=null,revision=0;
 const message=s=>{$('closeMsg').textContent=s};
 function hide(){
   current=null;decisions.clear();$('closeResults').hidden=true;
   $('closeList').replaceChildren();$('closeStats').textContent='';
 }
 function reset(a=null,s=null,example=false){
   revision++;hide();out=a;sources=s;demo=example;baseline=null;
   $('closeInput').value='';$('closeBaseline').textContent='이전 기준 파일 없음';
   $('closeScope').value=example?'DEMO':'';$('closeMonth').value=demo?'2027-12':a?.days[0]?.d?.slice(0,7)??'';
   $('closeAgree').checked=false;$('closeEnabled').hidden=!a?.erp;$('closeDemo').hidden=!demo;
   message(a?.erp?'':'전표를 포함해 기본 대사를 완료하면 월마감 검토를 시작할 수 있어요.');
 }
 function add(parent,tag,s){
   const el=create(tag);el.textContent=s;parent.append(el);return el;
 }
 function asof(d){return d?[d[1],d[2],d[3]].map(sign).join(' / '):'이 날짜 없음'}
 function ready(){
   if(!out||!sources||!$('closeAgree').checked)throw Error('세 자료의 점포·월·혜택 범위가 같은지 먼저 확인해 주세요.');
   const s=snapshot(out,sources,$('closeScope').value.trim().toUpperCase(),$('closeMonth').value,demo);
   compare(s,baseline);
   return s;
 }
 function render(){
   const next=ready(),same=current&&JSON.stringify(next)===JSON.stringify(current);
   if(!same)decisions.clear();
   current=next;const rows=compare(current,baseline);
   const parent=$('closeList');parent.replaceChildren();
   for(const row of rows){
     const tr=create('tr');parent.append(tr);add(tr,'th',row.date).setAttribute('scope','row');
     const info=add(tr,'td',statusNames[row.state]+(row.now&&formatFlags(row.now[10])?' · '+formatFlags(row.now[10]):''));
     if(baseline)add(info,'small','이전 A/B/C '+asof(row.previous));
     add(info,'small',row.state==='missing'?'세 자료 모두 없음 · 무거래 확인 또는 자료 재수집 필요':'이번 A/B/C '+asof(row.now));
     const state=add(tr,'td','');
     if(row.needs){
       const select=create('select');select.setAttribute('aria-label',row.date+' 검토 결과');
       for(const [v,title] of Object.entries(outcomes))add(select,'option',title).value=v;
       select.value=decisions.get(row.date)??'check';
       select.onchange=()=>{decisions.set(row.date,select.value);count();};
       state.append(select);
     }else state.textContent='선택 대상 아님';
   }
   const count=()=>{
     const n=reviewSheets(current,baseline,decisions).pending;
     $('closeStats').textContent='표시 날짜 '+rows.length+'일 · 남은 확인 '+n+'일 (미확인·미해결)';
   };
   count();$('closeResults').hidden=false;
   message(same?'같은 실행의 검토 기록을 유지했어요.':'날짜별 집계만 비교합니다. 이전 실행의 검토 상태는 가져오지 않았어요.');
 }
 $('closeRun').onclick=()=>{try{render()}catch(e){hide();message(e.message)}};
 for(const id of ['closeMonth','closeScope','closeAgree'])$(id).oninput=()=>{
   revision++;hide();message('기준을 바꿨어요. 다시 비교해 주세요.');
 };
 $('closePick').onclick=()=>$('closeInput').click();
 $('closeInput').onchange=async()=>{
   const file=$('closeInput').files?.[0];$('closeInput').value='';if(!file)return;
   const k=++revision;hide();baseline=null;$('closeBaseline').textContent='이전 기준 파일 없음';
   try{
     if(file.size>65536)throw Error('기준 JSON은 64KB 이하여야 해요.');
     const b=parseBaseline(await file.text());
     if(k!==revision)return;
     compare(ready(),b);baseline=b;
     $('closeBaseline').textContent='이전 기준: '+b.month+' · '+b.days.length+'개 날짜';
     message('기준을 불러왔어요. 날짜별 변화를 다시 비교하세요.');
   }catch(e){if(k===revision)message(e.message)}
 };
 $('closeDemo').onclick=()=>{
   revision++;hide();baseline=null;
   try{
     $('closeScope').value='DEMO';$('closeMonth').value='2027-12';$('closeAgree').checked=true;
     baseline=snapshot(audit(demoSources),demoSources,'DEMO','2027-12',true);
     $('closeBaseline').textContent='이전 기준: 가상 2027-12';
     render();
   }catch(e){message(e.message)}
 };
 $('closeDrop').onclick=()=>{revision++;hide();baseline=null;$('closeBaseline').textContent='이전 기준 파일 없음';message('이전 기준을 비웠어요.')};
 $('closeSaveBasis').onclick=()=>{
   if(!current)return;
   save(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}),'benefit-'+current.month+'-basis.json');
   message('다음 번 같은 월을 비교할 기준 파일을 저장했어요. 검토 상태는 포함하지 않습니다.');
 };
 $('closeSaveReview').onclick=()=>{
   if(!current)return;
   try{
     const {summary,rows}=reviewSheets(current,baseline,decisions);
     save(workbook([['검토 요약',summary],['날짜별 검토',rows]]),'benefit-'+current.month+'-review.xlsx');
     message('내부용 검토표를 저장했어요. 결재나 입금 확인을 뜻하지 않습니다.');
   }catch{message('검토표 생성에 실패했어요.')}
 };
 async function digest(obj){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(obj)));return [...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,'0')).join('');}
 $('closeSaveProgress').onclick=async()=>{if(!current)return;const payload={kind:'benefit-review-progress',version:2,scope:current.scope,month:current.month,hash:await digest({current,baseline:baseline??null}),decisions:Object.fromEntries([...decisions].filter(([,v])=>v!=='check'))};save(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),'benefit-'+current.month+'-progress.json');message('검토 진행 파일을 저장했어요. 원본 주문번호와 개인정보는 포함하지 않습니다.');};
 $('closeLoadProgress').onclick=()=>$('closeProgressInput').click();
 $('closeProgressInput').onchange=async()=>{const file=$('closeProgressInput').files?.[0];$('closeProgressInput').value='';if(!file)return;try{if(!current)throw Error('먼저 같은 자료로 비교를 실행해 주세요.');if(file.size>65536)throw Error('진행 JSON은 64KB 이하여야 해요.');const data=JSON.parse(await file.text());if(data.kind!=='benefit-review-progress'||data.version!==2)throw Error('검토 진행 파일이 아니에요.');if(data.scope!==current.scope||data.month!==current.month)throw Error('점포·월이 달라 복원할 수 없어요.');if(data.hash!==await digest({current,baseline:baseline??null}))throw Error('자료가 바뀌어 복원할 수 없어요.');const entries=Object.entries(data.decisions||{});for(const [d,v] of entries){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!(v in outcomes))throw Error('진행 파일 내용이 올바르지 않아요.');}decisions.clear();for(const [d,v] of entries)decisions.set(d,v);render();message('같은 자료의 검토 상태를 복원했어요.');}catch(e){message(e.message)}};
 reset();
 return reset;
}
