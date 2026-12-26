import {readLegacy} from './revision.js';
import {bindRevision} from './revision-app.js';
import {sample,validate,quote,ledger} from './engine.js';
const $=id=>document.getElementById(id);
const fmt=x=>x.toLocaleString('ko-KR'),won=x=>fmt(x)+'원';
const less=d=>d===0?'같은 금액':(d<0?'A홀':'B홀')+'이 '+won(Math.abs(d))+' 저렴';
const fields=[
  ['fixed','고정비 합계','대관료·필수 연출 등'],['min','대인 보증인원','두 집 합산'],['adult','대인 식대','1명당'],
  ['extraAdult','보증 초과 대인 식대','비우면 대인 식대와 같음'],['child','소인 식대','1명당'],['low','소인 시작 나이','이 나이부터'],['high','소인 끝 나이','이 나이까지'],
  ['deposit','계약금','총액에 포함된 선납'],['mid','중도금','총액에 포함된 선납']
];
const numeric=(label,attr,placeholder='')=>'<input type="text" inputmode="numeric" maxlength="16" autocomplete="off" aria-label="'+label+'" '+attr+' placeholder="'+placeholder+'">';
$('price').innerHTML='<div class="price head"><span>원 · 명 · 세</span><strong>A홀</strong><strong>B홀</strong></div>'+
  fields.map(([k,label,desc])=>'<div class="price"><span>'+label+'<small>'+desc+'</small></span>'+
  [0,1].map(i=>numeric('AB'[i]+'홀 '+label,'id="q'+i+k+'"')).join('')+'</div>').join('')+
  '<div class="price"><span>유료 소인 보증 포함<small>체크하면 소인도 보증인원에 포함</small></span>'+[0,1].map(i=>'<label><input type="checkbox" id="q'+i+'countChild"> 포함</label>').join('')+'</div>';
const parse=s=>{
  const t=s.trim();
  return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(t)?Number(t.replaceAll(',','')):NaN;
};
const number=id=>parse($(id).value);
let generated=null;
let form,res,count=[],timer,job,previous=null,isDemo=true,exampleOrigin=true,dirty=false;
const rev=bindRevision({byId:$,getCurrent:()=>res?{form,count,example:exampleOrigin}:null,save:saveProposal});
function read(){
  return validate({
    base:number('base'),budget:$('budget').value.trim()?number('budget'):0,
    venues:[0,1].map(i=>({...Object.fromEntries(fields.map(([k])=>[k,k==='extraAdult'&&!$('q'+i+k).value.trim()?'':number('q'+i+k)])),countChild:$('q'+i+'countChild').checked})),
    groups:[...$('groups').children].map((_,i)=>({
      n:number('g'+i+'n'),adults:number('g'+i+'adults'),ages:$('g'+i+'ages').value,p:number('g'+i+'p')
    }))
  });
}
function add(row) {
  const unit=document.createElement('div');
  unit.className='party';
  unit.innerHTML='<div class="label"><b></b><button type="button">삭제</button></div>'+
    ['묶음 수','대인 / 묶음','아이 나이 / 묶음','참석률 %'].map((s,i)=>
      '<label>'+s+(i===2?'<input type="text" maxlength="110" autocomplete="off" placeholder="없으면 빈칸">':numeric(s,''))+'</label>').join('');
  [...unit.querySelectorAll('input')].forEach((inp,k)=>inp.value=row[['n','adults','ages','p'][k]]);
  unit.querySelector('button').onclick=()=>{snapshot();unit.remove();labelRows();change()};
  $('groups').append(unit);labelRows();
}
function labelRows(){
  [...$('groups').children].forEach((row,i)=>{
    row.querySelector('b').textContent=(i+1)+'행';
    row.querySelector('button').setAttribute('aria-label',(i+1)+'행 삭제');
    [...row.querySelectorAll('input')].forEach((el,j)=>{
      el.id='g'+i+['n','adults','ages','p'][j];
      el.setAttribute('aria-label',(i+1)+'행 '+el.parentElement.firstChild.textContent);
    });
  });
  $('more').disabled=$('groups').children.length>=12;
}
function snapshot(){
  previous=[...document.querySelectorAll('#price input,#base,#budget,#groups input')].map(el=>el.type==='checkbox'?el.checked:el.value);
  previous.demo=isDemo;previous.exampleOrigin=exampleOrigin;$('back').hidden=false;
}
function fill(d,demo,fresh=false){
  isDemo=demo;exampleOrigin=demo;rev.invalidate(true);
  $('groups').replaceChildren();
  $('base').value=fresh?'':d.base;$('budget').value=!fresh&&d.budget?fmt(d.budget):'';
  d.venues.forEach((q,i)=>{fields.forEach(([k])=>$('q'+i+k).value=fresh?'':fmt(q[k]??q.adult));$('q'+i+'countChild').checked=!fresh&&q.countChild===true});
  if(!fresh)d.groups.forEach(add);
  labelRows();
  generated=null;$('backup').value='';$('saved').textContent='';
  if(fresh){invalidate();$('splash').textContent='견적서의 빈칸과 확정 대인 수를 채우면 비교해요.'}
  else calculate();
}
$('back').onclick=()=>{
  if(!previous)return;
  const saved=previous;previous=null;$('back').hidden=true;
  fill(sample,false,true);
  for(let i=fields.length*2+4;i<saved.length;i+=4)add({n:1,adults:1,ages:'',p:100});
  [...document.querySelectorAll('#price input,#base,#budget,#groups input')].forEach((e,i)=>{if(e.type==='checkbox')e.checked=saved[i]===true;else e.value=saved[i]});
  isDemo=saved.demo;exampleOrigin=saved.exampleOrigin;calculate();
};
$('demo').onclick=()=>{snapshot();fill(sample,true)};
$('fresh').onclick=()=>{snapshot();fill(sample,false,true);$('q0fixed').focus()};
$('more').onclick=()=>{
  add({n:1,adults:1,ages:'',p:100});$('groups').lastElementChild.querySelector('input').focus();change();
};
$('backup').oninput=()=>{generated=null;$('saved').textContent=''};
$('save').onclick=()=>{
  try{
    generated=JSON.stringify({v:1,data:read()});$('backup').value=generated;$('backup').select();
    $('saved').textContent='선택된 코드를 복사해 보관하세요. 직접 고른 참석 수는 포함되지 않아요.';
  }catch(e){$('saved').textContent=e.message}
};
$('restore').onclick=()=>{
  let data;
  try{data=readLegacy($('backup').value);
  }catch(e){$('saved').textContent=e.message;return}
  snapshot();dirty=true;fill(data,false);$('saved').textContent='입력값을 복원했어요.';
};
function invalidate(){
  rev.invalidate();
  clearTimeout(timer);job?.terminate();job=null;res=null;form=null;
  for(const id of ['rule','total','results','sliders','bill','presets','questions'])$(id).replaceChildren();
  $('ticket').hidden=true;$('report').hidden=true;
  $('export').disabled=true;
  $('jump').textContent='두 홀 비교 결과 보기 ↓';$('splash').textContent='계산 중…';
}
function error(msg){
  invalidate();$('splash').textContent=msg;
  $('jump').textContent='입력 확인하기 ↑';
}
function change(){
  dirty=true;isDemo=false;
  if(generated!==null && $('backup').value===generated){
    $('backup').value='';generated=null;
    $('saved').textContent='견적이 바뀌었어요. 최신 입력 코드를 다시 만들어 주세요.';
  }
  invalidate();timer=setTimeout(calculate,260);
}
for(const id of ['price','groups','base','budget'])$(id).addEventListener('input',change);
document.addEventListener('focusout',e=>{
  if(e.target.matches('#budget,#price input')&&Number.isSafeInteger(parse(e.target.value)))e.target.value=fmt(parse(e.target.value));
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
$('jump').onclick=()=>{let el=$(res?'report':'splash');el.scrollIntoView({block:'start'});if(res)el.focus({preventScroll:true})};
function calculate(){
  invalidate();
  try{
    form=read();
    $('rule').textContent=form.venues.map((q,i)=>'AB'[i]+'홀 소인 '+q.low+'~'+q.high+'세').join('  /  ')+' · 시작 미만 무료, 끝 초과 대인';
    const heads=form.groups.reduce((s,g)=>s+g.n*(g.adults+(g.ages?g.ages.split(',').length:0)),form.base);
    $('total').textContent='모두 오면 '+fmt(heads)+'명 · 나이 0~19세, 최대 12행·600명';
    const own=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});job=own;
    own.onmessage=e=>{
      if(own!==job)return;
      own.terminate();job=null;
      if(e.data.error)return error(e.data.error);
      res=e.data.output;showSummary();
    };
    own.onerror=()=>{if(job===own)error('계산을 시작하지 못했어요. 최신 브라우저에서 이 페이지를 다시 열어 주세요.')};
    own.postMessage(form);
  }catch(e){error(e.message)}
}
function table(rows){
  return '<table><thead><tr><th>항목</th><th scope="col">A홀</th><th scope="col">B홀</th></tr></thead><tbody>'+
    rows.map(([key,...v])=>'<tr><th scope="row">'+key+'</th>'+v.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function showSummary(){
  $('report').hidden=$('ticket').hidden=$('export').disabled=false;
  $('revDemo').hidden=!exampleOrigin;
  const [a,b]=res.halls;
  const tag=isDemo?'가상 예시':'입력 가정';
  $('splash').innerHTML='<div><small>'+tag+' · 평균 총액 기준</small><strong>'+less(a.mean-b.mean)+'</strong></div>'+
    '<div><small>전원 대인 가정과 비교해</small><strong>'+res.reverse+'<span>에서 더 싼 홀이 바뀌어요</span></strong></div>';
  $('results').innerHTML='<p class="eyebrow">'+tag+' · 식대와 고정비 합계 (원)</p>'+
    table([['평균 총액',fmt(a.mean),fmt(b.mean)],['낮은 쪽 P10',fmt(a.p10),fmt(b.p10)],['높은 쪽 P90',fmt(a.p90),fmt(b.p90)],
      ['평균 미달 비용',fmt(a.idle),fmt(b.idle)],['더 낼 위험',fmt(a.excess),fmt(b.excess)],
      ...(form.budget?[['예산 초과',a.over,b.over]]:[])])+
    '<div class="bar" aria-hidden="true">'+res.winBar.map(w=>'<i style="width:'+w+'%"></i>').join('')+'</div>'+
    '<div class="legend"><b>A 저렴 '+res.win[0]+'</b><span>동일 '+res.win[1]+'</span><b>B 저렴 '+res.win[2]+'</b></div>'+
    '<p>대인으로만 셀 때와 비교하면 <b>'+res.changed+'</b>에서 동점 여부나 순서가 달라져요. 동점을 빼고 저렴한 홀이 뒤바뀌는 경우는 <b>'+res.reverse+'</b>예요.</p>'+
    '<details><summary>이 숫자는 무슨 뜻인가요?</summary><p>'+fmt(res.states)+'가지 인원 조합을 계산했어요. P90은 비용이 그 이하일 확률이 90% 이상인 첫 금액이에요. 상한은 아니에요. 미달 비용은 총액에 이미 들어 있어요.</p><p>더 낼 위험은 이 홀이 비싼 경우의 차액만 전체에 걸쳐 평균낸 금액이에요. 예산과 같은 금액은 초과가 아니며, 평균은 원 단위로 반올림해요. 비율의 합은 반올림으로 100%와 다를 수 있어요.</p></details>';
  const options={mode:'대표 조합',reverse:'순서 역전',a:'A 저렴',b:'B 저렴',tie:'동일 금액'};
  for(const [key,s] of Object.entries(options))if(res.examples[key]){
    const e=document.createElement('button');e.textContent=s;e.dataset.key=key;
    e.onclick=()=>select(key);$('presets').append(e);
  }
  $('sliders').innerHTML=form.groups.map((g,i)=>'<label class="slide">'+(i+1)+'행 · 대인 '+g.adults+(g.ages?' / 아이 '+g.ages+'세':'')+
    '<input type="range" aria-label="'+(i+1)+'행 참석 묶음" min="0" max="'+g.n+'" step="1"><output></output></label>').join('');
  [...$('sliders').querySelectorAll('input')].forEach((el,i)=>el.oninput=()=>{
    count[i]=+el.value;paint(null)
  });
  select('mode');
}
function select(k){count=res.examples[k].count.slice();paint(k)}
function paint(k){
  rev.invalidate(false,false);
  for(const e of $('presets').children)e.setAttribute('aria-pressed',String(k===e.dataset.key));
  [...$('sliders').children].forEach((el,i)=>{
    el.querySelector('input').value=count[i];
    el.querySelector('output').textContent=count[i]+' / '+form.groups[i].n+'묶음';
  });
  const c=quote(form,count), [a,b]=c.totals;
  $('bill').innerHTML='<p class="hint">'+(k?'해당 조건에서 확률이 가장 큰 인원 조합 중 한 사례예요.':'직접 조정한 상황이에요. 확정·불참 가정도 바꿔 볼 수 있어요.')+' 위 평균은 바뀌지 않아요.</p>'+
    '<div class="stamp"><strong>'+fmt(c.head)+'명 · '+less(c.delta)+'</strong><div>전원 대인이라면 '+less(c.naive)+'</div></div>'+
    table([['실제 대인',a.a,b.a],['소인',a.c,b.c],['무료',a.free,b.free],['미달 대인',a.empty,b.empty],
      ['식대 (원)',fmt(a.meal),fmt(b.meal)],['고정비 (원)',...form.venues.map(q=>fmt(q.fixed))],['합계 (원)',fmt(a.cost),fmt(b.cost)],['선납 합계 (원)',...form.venues.map(q=>fmt((q.deposit||0)+(q.mid||0)))],['예상 잔금 (원)',...[a,b].map((x,i)=>{const pre=(form.venues[i].deposit||0)+(form.venues[i].mid||0);return x.cost>=pre?fmt(x.cost-pre):'선납이 총액 초과 — 계약 조건 재확인'})]]);
  $('questions').innerHTML=form.venues.map((q,i)=>{
    const x=c.totals[i];
    return '<p><b>'+('AB'[i])+'홀</b> · '+q.low+'~'+q.high+'세를 소인으로, 그 미만은 무료로 보면 될까요? 대인 '+x.a+'명, 소인 '+x.c+'명, 무료 '+x.free+'명일 때 양가 합산 대인 보증 '+q.min+'명에 소인은 별도인가요? 필수 비용과 세금·봉사료 포함 '+won(x.cost)+'이 맞나요? 보증 초과 대인 식대와 좌석 수도 확인 부탁드립니다.</p>'
  }).join('');
}
$('export').onclick=()=>{
  if(!res)return;
  saveProposal(new Blob([ledger(form,res,count,isDemo)],{type:'text/csv;charset=utf-8;'}),'GuestClause-'+(isDemo?'example':'comparison')+'.csv');
};
function saveProposal(blob,name){
  const u=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=u;a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);
}
$('print').onclick=()=>{if(res)window.print()};
fill(sample,true);
