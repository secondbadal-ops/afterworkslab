import {bindClose} from './close-app.js';
import {samples,labels,tag,columns,mask,decode,audit,money,advice,nextStep} from './audit.js';
import {importText,project,validateMapping} from './import.js';
import {openBook,fixture,workbook,report} from './sheet.js';
const $=id=>document.getElementById(id), t=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const letter='ABC', notes=['혜택정산 합계 · 하루 한 줄','쿠폰과 적립 등 전체 내역','선택 · 주문별 전표까지 비교'];
const state=[{},{},{}];
const output=$('output'),notice=$('notice'),err=$('error');
const closeReset=bindClose({byId:$,create:tag=>document.createElement(tag),save});
let out,inputs,focusDate,page=0,gPage=0,choice='',example=false,version=0;
const fmt=n=>n==null?'—':(n>0?'+':'')+money(n);
const go=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'start'})};
function clearResult(){
  version++;out=null;inputs=null;example=false;output.hidden=true;closeReset();
  for(const id of ['days','detail','stats','scope','exportMsg','pager','notice','error'])$(id).replaceChildren();
  err.hidden=true;$('agree').checked=false;
}
function error(msg){err.innerText=msg;err.hidden=false;go(err)}
function start(j){
 const parent=document.createElement('div');parent.className='source';parent.id='panel'+j;
 parent.innerHTML='<div class="sourceTop"><div class="letter">'+letter[j]+'</div><div><h3>'+labels[j]+'</h3><small>'+notes[j]+'</small></div><div class="actions"><button id="pick'+j+'">파일 선택</button><button id="paste'+j+'">붙여넣기</button><button id="undo'+j+'" hidden>비우기</button></div></div>'+
 '<input id="file'+j+'" type="file" aria-label="'+labels[j]+' 파일" hidden accept=".csv,.tsv,.txt,.xlsx'+(j?'':',.json')+'"><div id="text'+j+'" hidden><textarea id="val'+j+'" autocomplete="off" spellcheck="false" aria-label="'+labels[j]+' 붙여넣기" placeholder="'+(j?'정산예정일,주문번호,혜택구분,금액':'정산예정일,혜택정산금액')+'"></textarea><button id="apply'+j+'">붙여넣은 내용 적용</button></div>'+
 '<details id="advanced'+j+'"><summary>제목 행 직접 지정 (필요할 때만)</summary><label>원본 제목 행 번호 <input id="head'+j+'" type="number" min="1" max="1048576" placeholder="자동" autocomplete="off"></label><p class="micro">비우면 앞 20행에서 찾습니다. 변경하면 같은 파일을 다시 열거나 다시 붙여넣으세요.</p></details><p role="status" id="status'+j+'" hidden></p><div id="sheet'+j+'"></div><div id="map'+j+'"></div>';
 $('panels').append(parent);
 const input=$('file'+j),val=$('val'+j),text=$('text'+j);
 $('pick'+j).onclick=()=>input.click();
 $('undo'+j).onclick=()=>wipe(j);
 $('head'+j).oninput=()=>{resetSlot(j);$('undo'+j).hidden=false;status(j,'제목 행 번호를 바꿨어요. 같은 파일을 다시 열거나 다시 붙여넣으세요.')};
 $('paste'+j).onclick=()=>{text.hidden=!text.hidden;if(!text.hidden)val.focus()};
 val.oninput=()=>{if(!state[j].editing){resetSlot(j);state[j].editing=true;$('undo'+j).hidden=false;status(j,'수정 중 · 내용을 적용해 주세요.')}};
 $('apply'+j).onclick=()=>{
   resetSlot(j);$('undo'+j).hidden=false;
   try{fill(j,importText(val.value,j,$('head'+j).value));text.hidden=true}catch(e){sourceError(j,e)}
   finally{val.value=''}
 };
 input.onchange=async()=>{
   const f=input.files[0];if(!f)return;
   input.value='';resetSlot(j);val.value='';text.hidden=true;
   const st=state[j],manual=$('head'+j).value;
   $('undo'+j).hidden=false;status(j,'읽는 중…');st.busy=true;
   try{
     if(f.size>6291456)throw Error('파일당 6MB 이내로 나눠 주세요.');
     if(/\.xlsx$/i.test(f.name)){
       // Never retain the parsed workbook or raw bytes in application state.
       // The local File handle permits rereading another selected sheet by ordinal.
       const read=(async()=>openBook(new Uint8Array(await f.arrayBuffer())));
       let count=(await read()).length;if(st!==state[j])return;
       const el=$('sheet'+j);
       el.innerHTML='<label>시트 선택 <select aria-label="'+labels[j]+' 시트">'+Array.from({length:count},(_,i)=>'<option value="'+i+'">'+(i+1)+'번째 시트</option>').join('')+'</select></label>';
       const sel=el.querySelector('select');
       sel.onchange=async()=>{
          const k=Number(sel.value),nonce=Symbol();st.nonce=nonce;
          clearResult();st.data=null;st.busy=true;$('map'+j).replaceChildren();status(j,'시트 읽는 중…');
          try{
            const book=await read(), safe=project(await book[k].read(),j,manual);
            if(st===state[j]&&nonce===st.nonce)fill(j,safe)
          }catch(e){if(st===state[j]&&nonce===st.nonce)sourceError(j,e)}
       };await sel.onchange();
     }else {
       if(!/\.(csv|txt|tsv|json)$/i.test(f.name))throw Error('XLSX, CSV, TSV 또는 일별 JSON만 지원해요.');
       const bytes=new Uint8Array(await f.arrayBuffer());if(st!==state[j])return;
       fill(j,importText(decode(bytes),j,manual));
     }
   }catch(e){if(st===state[j])sourceError(j,e)}
 };
}
function resetSlot(j){clearResult();state[j]={};for(const k of ['map','sheet','status'])$(k+j).replaceChildren();$('status'+j).hidden=true}
function wipe(j){resetSlot(j);$('undo'+j).hidden=true;$('text'+j).hidden=true;$('val'+j).value='';$('file'+j).value='';$('head'+j).value='';$('advanced'+j).open=false}
function status(j,message,bad=false){const el=$('status'+j);el.hidden=false;el.textContent=message;el.className=bad?'bad':'ok'}
function sourceError(j,e){state[j].busy=false;state[j].invalid=true;state[j].data=null;status(j,e.message,true)}
function fill(j,projected){
 clearResult();const st=state[j];Object.assign(st,projected);st.editing=st.busy=st.invalid=false;mapView(j);
}
function mapView(j){
 const {data,map,header,fields,options,ignored}=state[j],el=$('map'+j);
 const ambiguous=options.some((list,i)=>list.length>1&&map.cols[i]<0);
 status(j,(data.rows.length-1).toLocaleString('ko-KR')+'행 · 제목 '+(data.json?'일별 JSON':header+'행')+' · 비교 외 '+ignored+'열 제외'+(ambiguous?' · 같은 역할의 후보가 여러 개예요. 직접 지정하세요.':''),ambiguous);
 el.innerHTML='<div class="selectors">'+
 map.cols.map((c,i)=>'<label>'+(i===1&&!j?'혜택정산금액':columns[i])+'<select class="col" aria-label="'+tag[j]+' '+columns[i]+'"><option value="-1">'+(options[i].length>1?'직접 지정':i>1?'선택 안 함':'열 선택')+'</option>'+
 options[i].map(k=>'<option value="'+k+'" '+(k===c?'selected':'')+'>'+ (fields[k].col+1)+'열 · '+fields[k].label+'</option>').join('')+
 '</select></label>').join('')+'<label class="flip"><input type="checkbox" '+(map.invert?'checked':'')+'> 부호 반전</label></div><p class="micro preview"></p>';
 const preview=()=>{
   const first=data.rows[1];el.querySelector('.preview').textContent='첫 행 · '+map.cols.map((c,i)=>{
      if(c<0)return '—';const v=first.cells[c];if(v===null)return '형식 확인';if(i===2)return mask(v);return v||'빈칸';
   }).join(' / ')+(map.invert?' (실행 시 부호 반전)':'');
 };
 el.querySelectorAll('.col').forEach((sel,i)=>sel.onchange=()=>{clearResult();map.cols[i]=+sel.value;mapView(j);el.querySelectorAll('.col')[i].focus()});
 el.querySelector('.flip input').onchange=e=>{clearResult();map.invert=e.target.checked;preview()};
 preview();
}
for(let j=0;j<3;j++)start(j);
function template(){return workbook(samples.map(fixture))}
function save(blob,name){
 const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('template').onclick=()=>save(template(),'benefit-sample.xlsx');
$('reset').onclick=()=>{for(let j=0;j<3;j++)wipe(j);notice.textContent='브라우저의 작업을 비웠어요.'};
$('edit').onclick=()=>go($('input'));
$('save').onclick=()=>{
 if(!out)return;
 try{save(report(out,inputs),(example?'sample-':'')+'benefit-review.xlsx');$('exportMsg').textContent='전체 결과를 엑셀로 만들었어요. 주문번호와 항목명은 코드로 바꾸지만 금액·날짜·행 번호는 남아 있어요.'}
 catch{$('exportMsg').textContent='엑셀 생성에 실패했어요. 기간을 나눠 다시 시도해 주세요.'}
};
$('run').onclick=()=>{
 if(state.some(a=>a.editing||a.invalid||a.busy))return error('수정 중이거나 읽지 못한 자료가 있어요. 적용하거나 비워 주세요.');
 if(!state[0].data||!state[1].data)return error('일별 합계와 혜택 상세를 모두 불러와 주세요.');
 if(!$('agree').checked)return error('점포와 기간, 혜택 범위, 부호를 맞춘 뒤 확인란에 표시하세요.');
 try{const ready=state.filter(a=>a.data);ready.forEach((p,j)=>validateMapping(p,j,ready.length===3));run(ready,false)}catch(e){error(e.message)}
};
$('agree').onchange=()=>{if(!$('agree').checked&&!example)clearResult()};
$('demo').onclick=async()=>{
 const v=++version;$('demo').disabled=true;
 try{
   let sheets;
   if(typeof DecompressionStream!=='undefined'){
      const book=await openBook(new Uint8Array(await template().arrayBuffer()));
      sheets=await Promise.all(book.map(async(w,j)=>project(await w.read(),j)));
   }else sheets=samples.map((v,j)=>importText(v,j));
   if(v===version)run(sheets,true);
 }catch(e){if(v===version)error('예시를 읽지 못했어요. '+e.message)}
 finally{$('demo').disabled=false}
};
function run(sources,sample){
 version++;output.hidden=true;out=null;inputs=null;closeReset();err.hidden=true;$('exportMsg').textContent='';notice.textContent='';
 try{
    const result=audit(sources);
    if(result.count)return error('계산 보류 · '+result.count+'행을 확인해 주세요. 일부 행만 빼고 계산하지 않습니다.'+(result.count>30?' (첫 30건)':'')+'\n'+result.problems.join('\n'));
    inputs=sources;out=result;example=sample;page=gPage=0;choice='';$('flag').checked=false;
    focusDate=(out.days.find(d=>d.flag)||out.days[0]).d;
    $('mode').textContent=(sample?'가상 예시 · 입력한 파일은 사용하지 않음':'내 자료')+' / '+(out.erp?'일별 · 상세 · 전표':'일별 · 상세');
    $('scope').textContent=out.days[0].d+' ~ '+out.days.at(-1).d+' · '+out.lengths.map((n,i)=>tag[i]+' '+n.toLocaleString()+'행'+(sources[i].map.invert?' (부호 반전)':'')).join(' / ');
    const cards=[['확인할 날짜',out.controls+' / '+out.days.length+'일'],['상세와 일별 차이',out.abDays+'일'],[out.erp?'상세와 전표 차이':'상세 합계',out.erp?out.bcDays+'일':money(out.totals[1])],[out.erp?'구성 간 상쇄':'일별 합계',out.erp?out.offsets+'일':money(out.totals[0])]];
    $('stats').innerHTML=cards.map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join('');
    draw();closeReset(result,sources,sample);output.hidden=false;go(output);
 }catch(e){error(e.message)}
}
$('flag').onchange=()=>{page=gPage=0;choice='';focusDate=null;draw()};
function pagination(el,total,at,limit,fn){
 el.replaceChildren();if(total<=limit)return;
 const max=Math.ceil(total/limit);
 el.innerHTML='<button '+(at===0?'disabled':'')+'>이전</button><span>'+(at+1)+' / '+max+'</span><button '+(at>=max-1?'disabled':'')+'>다음</button>';
 el.firstElementChild.onclick=()=>fn(at-1);el.lastElementChild.onclick=()=>fn(at+1);
}
function draw(){
 const dates=out.days.filter(x=>!$('flag').checked||x.flag);
 if(!dates.length){$('days').textContent='확인이 필요한 날짜가 없어요.';$('detail').replaceChildren();$('pager').replaceChildren();return}
 const row=dates.findIndex(d=>d.d===focusDate);
 if(row>=0)page=Math.floor(row/8);
 const items=dates.slice(8*page,8*page+8);
 if(row<0)focusDate=items[0].d;
 $('days').innerHTML=items.map(d=>'<button class="day" aria-pressed="'+(d.d===focusDate)+'"><b>'+d.d+'</b><span class="'+(d.warn?'bad':d.flag?'caution':'ok')+'">'+(d.notes.join(' · ')||'차이 없음')+'</span></button>').join('');
 $('days').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{focusDate=items[i].d;gPage=0;choice='';draw();if(window.innerWidth<800)go($('detail'))});
 pagination($('pager'),dates.length,page,8,k=>{page=k;gPage=0;choice='';focusDate=null;draw()});
 const d=items.find(x=>x.d===focusDate);const el=$('detail');el.tabIndex=-1;
 el.innerHTML='<h3>'+d.d+' <small>· 정산예정일</small></h3><div class="amounts">'+[d.a,d.b,d.c].slice(0,out.erp?3:2).map((v,i)=>'<div>'+letter[i]+' '+tag[i]+'<b>'+money(v)+'</b></div>').join('')+'</div>'+
 '<p class="calc">상세 − 일별 <b>'+fmt(d.ab)+'</b>'+(out.erp?'　 전표 − 상세 <b>'+fmt(d.bc)+'</b>':'')+'</p>'+
 '<p class="advice">'+advice(d)+'</p>'+
 (d.groups.some(g=>g.orderCode)?'<p class="micro">주문 끝자리가 같아도 O1·O2 코드가 다르면 다른 주문입니다. 이번 엑셀의 주문 코드와 같습니다.</p>':'')+
 '<div class="line"><b>'+(out.erp?'주문별 구성':'상세 구성')+'</b><input id="filter" type="search" aria-label="주문 끝자리 또는 항목 검색" placeholder="끝자리 또는 항목" maxlength="40" autocomplete="off"></div><div id="groups"></div><div class="pager" id="groupsPager"></div>';
 const search=$('filter');search.value=choice;search.oninput=()=>{choice=search.value;gPage=0;groupView(d)};groupView(d);
}
function groupView(d){
 const q=choice.trim();const gs=d.groups.filter(g=>g.id.endsWith(q)||g.t.includes(q)).sort((a,b)=>Number(!!b.notes.length)-Number(!!a.notes.length)||Math.abs(b.delta)-Math.abs(a.delta));
 const chunk=gs.slice(5*gPage,5*gPage+5);
 $('groups').innerHTML=chunk.map((g,j)=>'<details class="group"><summary><span><b>'+t(g.t||'혜택')+' '+t(mask(g.id))+(g.orderCode?' · '+t(g.orderCode):'')+'</b><small>'+t(g.notes.join(' · ')||(out.erp?'금액 구성 일치':'상세 집계'))+'</small></span><b class="'+(g.delta?'bad':'')+'">'+(out.erp?'차이 '+fmt(g.delta):money(g.b))+'</b></summary><div class="inspect"><p>'+nextStep(g)+'</p><div id="lines'+j+'"></div></div></details>').join('')||'<p class="micro">해당하는 상세 항목이 없어요.</p>';
 $('groups').querySelectorAll('details').forEach((e,j)=>e.ontoggle=()=>{
    if(!e.open)return;const g=chunk[j],box=$('lines'+j);box.replaceChildren();
    g.rows.slice(0,out.erp?2:1).forEach((xs,i)=>{
       const a=document.createElement('p');a.textContent=tag[i+1]+' '+money(i?g.c:g.b)+' · '+(xs.length?xs.slice(0,20).map(r=>r.n+'행 '+fmt(r.a)).join(', '):'행 없음')+(xs.length>20?' … 전체는 엑셀에서 확인':'');box.append(a);
    });
    if(g.shift){const a=document.createElement('p');a.textContent='날짜 불일치 후보 '+g.shift.id+' · '+(g.shift.multi?'복수 후보 — 확정하지 않음':'1:1 후보 — 자동 상계 아님')+' · 상대 '+g.shift.peers.slice(0,20).map(p=>p.side+' '+p.d+' · '+p.rows.map(r=>r.n+'행 '+fmt(r.a)).join(', ')).join(' / ')+(g.shift.peers.length>20?' … 전체는 엑셀에서 확인':'');box.append(a)}
 });
 pagination($('groupsPager'),gs.length,gPage,5,k=>{gPage=k;groupView(d)});
}
window.addEventListener('pagehide',()=>{for(let j=0;j<3;j++)wipe(j)});

