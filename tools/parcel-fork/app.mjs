import {parse,compare,scenario,exportLines,exportSummary,HEADER} from './engine.mjs';
import {demo,blank} from './sample.mjs';
import {saveAnchor,restoreAnchor,measure,brief,view} from './approval.mjs';
const $=s=>document.querySelector(s);
const money=n=>n.toLocaleString('ko-KR')+'원',num=n=>n.toLocaleString('ko-KR');
const names={A:'A 단독',B:'B 단독',AB:'A+B 분할'}, modes=x=>x.ties.map(k=>names[k]).join(' · ');
const cFields=['basis','tax','start','end','min','prev','cap','fixed','switch','jeju','island','back','rates'];
const card=(tag)=>{
  const input=(id,label,values)=>'<label>'+label+(values?'<select id="'+tag+id+'">'+values.map(x=>'<option value="'+x+'">'+(x||'선택')+'</option>').join('')+'</select>':'<input type="text" id="'+tag+id+'" '+(['start','end'].includes(id)?'placeholder="YYYY-MM" maxlength="7"':'inputmode="numeric" maxlength="9"')+'>')+'</label>';
  return '<section class="card '+tag.toLowerCase()+'" aria-label="계약 '+tag+'"><h3>계약 '+tag+'</h3><div class="pair">'+input('basis','실적 기준',['전월','당월'])+input('tax','부가세',['','포함','별도'])+input('start','시작월')+input('end','종료월')+input('min','문턱 (발송 건)')+input('prev','시작 전월 발송 건')+input('cap','월 최대 발송 건 (선택)')+input('fixed','월 고정비 (원)')+input('switch','일회성 전환비 (원, 해지·이전)')+input('back','회수 가산 / 건')+input('jeju','제주 가산 / 건')+input('island','도서 가산 / 건')+'</div><label>최대cm, 최대kg, 기본원, 충족원<textarea id="'+tag+'rates" rows="5" wrap="off" spellcheck="false"></textarea></label><div class="hint">작은 규격부터 한 줄씩 · 예: 80,2,2600,2300</div></section>'
};
$('#cards').innerHTML=card('A')+card('B');
let raw,data,out,selected,example=true,training=true,approval=null,approvalRef=null;
function formData(){
  return {loads:$('#loads').value,checked:$('#checked').checked,split:$('#split').checked,cards:['A','B'].map(t=>Object.fromEntries(cFields.map(k=>[k,$('#'+t+k).value])))}
}
function fill(d){
  $('#loads').value=d.loads;$('#checked').checked=d.checked;$('#split').checked=d.split;
  d.cards.forEach((c,i)=>cFields.forEach(k=>$('#'+'AB'[i]+k).value=c[k]??''));
  $('#err').textContent='';$('#jsonerr').textContent='';$('#json').value='';$('#replay').open=false
}
function pending(){raw=data=out=selected=null;invalidateApproval();$('#result').innerHTML='<h2>입력 후 다시 계산하세요.</h2><p>잘못된 조건으로 내보내지 않도록 이전 결과를 비웠어요. 계산은 지금 브라우저 안에서만 실행됩니다.</p>';$('#err').textContent=''}
function generate(focus){
  try{
    raw=formData();data=parse(raw);out=compare(data);selected=out.best;$('#err').textContent='';render();
    if(focus)$('#report').focus()
  }catch(e){pending();$('#err').textContent=e.message;if(focus)$('#err').scrollIntoView({block:'center'})}
}
function table(labels,rows){
  return '<div class="scroll" tabindex="0" role="region" aria-label="'+labels[0]+' 상세표"><table><thead><tr>'+labels.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function render(){
  invalidateApproval();
  const badge='<div class="eyebrow"><i></i>'+(example?'가상 예시':'입력 조건')+' · '+data.months.length+'개월 · 부가세 '+data.cards[0].tax+'</div>';
  const fails=out.options.filter(o=>o.cost===null).map(o=>'<p class="error">'+names[o.mode]+' 제외: '+o.reason+'</p>').join('');
  if(!selected){
    $('#result').innerHTML=badge+'<h2>전체 물량을 보낼 수 있는 안이 없어요.</h2>'+fails+'<p>초과 규격·고정 지정을 확인하세요. 배정할 수 없는 건을 0원 처리하지 않습니다.</p>';return
  }
  const totals=out.options.map(o=>'<button data-mode="'+o.mode+'" '+(o.cost===null?'disabled':'')+' aria-pressed="'+(o===selected)+'">'+names[o.mode]+'<b>'+(o.cost===null?'배정 불가':money(o.cost))+'</b></button>').join('');
  const top='<strong class="metric" id="net">'+money(out.best.cost)+'</strong><b>입력 범위의 최저 총액 · '+modes(out)+'</b><p>비교할 안을 눌러 아래 배정표와 내보내기 대상을 바꾸세요.</p><a class="approval-jump" href="#approval">결재 기준안과 변경 비교 ↓</a><div class="modes">'+totals+'</div>';
  const dual=out.options.find(o=>o.mode==='AB'),single=out.options.filter(o=>o.mode!=='AB'&&o.cost!==null).sort((x,y)=>x.cost-y.cost)[0];
  let explanation='분할 허용을 선택하지 않아 단독 계약 두 개만 비교했어요.';
  if(dual&&dual.cost!==null){
    const delta=out.short.cost-dual.cost;
    const diff=dual.path.findIndex((step,k)=>step.side[0].out!==out.short.path[k].side[0].out);
    explanation=single?'분할 유지비까지 포함하면 '+(dual.cost===single.cost?'가장 싼 단독안과 총액이 같아요.':'가장 싼 단독안보다 '+money(Math.abs(single.cost-dual.cost))+(dual.cost<single.cost?' 적어요.':' 더 들어요.')):'한 곳만으로는 전체 물량을 보낼 수 없어요.';
    explanation+='<br>두 계약 유지 시 그달만 보고 배정한 총액은 '+money(out.short.cost)+'. 전체 기간을 함께 계산하면 '+(delta?money(delta)+' 적어요.':'차이가 없어요.');
    if(diff>=0){const a=dual.path[diff],b=out.short.path[diff];explanation+='<br>'+a.month+'의 A 발송: 그달 기준 '+num(b.side[0].out)+'건 → 전체 기준 '+num(a.side[0].out)+'건.'}
  } else if(dual)explanation='두 계약을 함께 써도 처리 불가능한 조건이 있어요.';
  const look=dual?.cost!=null?'<details><summary>분할 시 그달만 본 배정과 비교</summary>'+table(['월','그달 기준 A건','기간 기준 A건','그달 기준 비용','기간 기준 비용','차이(기간−그달)'],dual.path.map((step,k)=>{const g=out.short.path[k];return [step.month,g.side[0].out,step.side[0].out,money(g.cost),money(step.cost),money(step.cost-g.cost)]}))+'<p>두 안 모두 A·B의 월 고정비를 전부 더해요. A건은 회수를 제외한 발송 건수예요. 그달 최저가가 여럿이면 A 미충족·B 미충족, A만 충족, B만 충족, 동시 충족 순서로 비교해 먼저 나온 안을 써요.</p></details>':'';
  const scale=Math.max(...selected.path.map(p=>p.cost),1);
  let fees=0,volume=0,regional=0,returns=0;const detail=[],units=[];
  const chart=selected.path.map((p,k)=>{
    const [a,b]=p.side;
    const text=p.side.map((s,i)=>{
      if(!s.enabled)return '';
      const c=data.cards[i],qual=c.basis==='당월'?s.out:k?selected.path[k-1].side[i].out:c.prev;
      fees+=s.fixed;volume+=s.base;regional+=s.zone;returns+=s.back;
      detail.push([p.month,c.tag,c.basis+' '+qual+' / '+c.min,s.qualified?'충족':'기본',s.out,s.returns,num(s.base),num(s.zone),num(s.back),num(s.fixed),num(s.cost)]);
      return '<span class="barname '+c.tag.toLowerCase()+'">'+c.tag+'</span>'+s.out+'발송 · '+s.returns+'회수 · '+(s.qualified?'충족':'기본')
    }).filter(Boolean).join('　');
    for(const l of p.lines)units.push([p.month,l.row.id,l.row.kind,l.row.qty,l.x,l.row.qty-l.x,l.a?num(l.a.unit):'—',l.b?num(l.b.unit):'—']);
    return '<div><div class="row"><b>'+p.month+'</b><b>'+money(p.cost)+'</b></div><div aria-hidden="true" class="bar"><i style="width:'+a.cost*100/scale+'%"></i><i style="width:'+b.cost*100/scale+'%"></i></div><span>'+text+'</span></div>'
  }).join('');
  const stress=[['low','물량 −20%'],['high','물량 +20%'],['cm','세변합 +1cm'],['weight','무게 +100g']].map(([id,label])=>{
    const s=scenario(data,id);
    if(!s.months.some(m=>m.rows.length))return [label,'물량 없음','—','—'];
    const r=compare(s);if(!r.best)return [label,'배정 불가','—','—'];
    const diff=r.best.cost-out.best.cost;
    return [label,modes(r),money(r.best.cost),(diff>0?'+':'')+money(diff)]
  });
  $('#result').innerHTML=badge+top+fails+'<div class="key" id="explain">'+explanation+'</div><h3 id="plan">'+names[selected.mode]+' 배정표 · '+money(selected.cost)+'</h3><div class="chart">'+chart+'</div><p>규격 '+money(volume)+' + 지역 '+money(regional)+' + 회수 가산 '+money(returns)+' + 고정 '+money(fees)+'</p>'+
  '<details><summary>실적 기준과 월별 내역</summary>'+table(['월','계약','기준 발송 / 문턱','단가','발송','회수','규격','지역','회수 가산','고정','계'],detail)+'</details>'+
  '<details><summary>묶음별 A·B 배정과 건당 운임</summary>'+table(['월','묶음','유형','합계','A건','B건','A원','B원'],units)+'<p>— 는 미사용 계약, 규격 초과 또는 지정 제한이에요. 건당 운임에는 월 고정비를 넣지 않았어요.</p></details>'+
  look+'<h3>월별 청구서 대사</h3><p>선택한 배정안의 월별 예상액과 실제 A·B 청구액을 비교합니다. 빈칸은 미입력, 0은 실제 0원으로 구분합니다. 일회성 전환비는 운임 청구 비교에서 제외합니다.</p>'+selected.path.map((p,k)=>'<div class="row"><b>'+p.month+'</b>'+['A','B'].map((tag,i)=>p.side[i].enabled?'<label>'+tag+' 실제 청구액 <input type="number" min="0" step="1" id="inv'+tag+k+'" placeholder="미입력"></label><span id="invR'+tag+k+'">'+tag+' 미입력</span>':'<span>'+tag+' 미사용</span>').join('')+'</div>').join('')+'<div class="buttons dl"><button id="invoice">청구서 대사 CSV</button></div>'+'<div class="buttons dl"><button id="totals">월별 비용 CSV</button><button id="units">묶음 배정 CSV</button><button id="save">조건 JSON</button></div><p>이 안의 CSV와 재입력용 JSON은 내 기기에 저장돼요. 계약 단가가 담기니 공유 시 주의하세요.</p>'+
  '<h3>물량과 포장이 달라지면?</h3>'+table(['가정','다시 찾은 최저안','기간 총액','원래 최저 대비'],stress)+'<p>각 조건을 따로 바꿔 모든 안을 다시 계산해요. 수량은 발송·회수 행마다 반올림하며 시작 전월은 그대로예요.</p>'+
  '<p>최저는 입력한 비용과 기간에 한정돼요. 계약 권유나 확정 운임이 아니에요. 미입력 비용·계약 만료·세금·집하 제한·기간 밖 실적 가치는 따로 확인하세요. 동률은 단독 A, B, 분할 순으로 먼저 보여줘요.</p>';
}
function download(filename,body,mime='text/csv'){
  const url=URL.createObjectURL(new Blob([body],{type:mime+';charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='parcel-fork-'+filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
function invalidateApproval(){
  approval=approvalRef=null;
  $('#approval-export').hidden=true;
  $('#approval-results').replaceChildren();
  $('#approval-error').textContent='';
  $('#approval-save').disabled=$('#approval-calc').disabled=!selected;
}
function matchesResult(){
  if(!selected)return false;
  if(JSON.stringify(formData())===JSON.stringify(raw))return true;
  pending();$('#approval-error').textContent='입력 조건이 바뀌었어요. 다시 계산한 뒤 결재안을 비교하세요.';return false;
}
function approvalRun(){
  invalidateApproval();
  if(!matchesResult())return;
  try{
    const txt=$('#approval-text').value;
    approval=measure(restoreAnchor(txt),raw,selected.mode,training);
    approvalRef=txt;
    $('#approval-results').innerHTML=view(approval);
    $('#approval-export').hidden=false;
    $('#approval-results').focus();
  }catch(e){$('#approval-error').textContent=e.message;}
}
$('#approval-text').addEventListener('input',invalidateApproval);
$('#approval-calc').onclick=approvalRun;
$('#approval-save').onclick=()=>{
  if(!matchesResult())return;
  const title=training?'sample-approval-reference.json':'approval-reference.json';
  download(title,saveAnchor(raw,selected.mode,training),'application/json');
};
$('#approval-export').onclick=()=>{
  if(!approval||!matchesResult())return;
  if(approvalRef!==$('#approval-text').value){invalidateApproval();$('#approval-error').textContent='기준안이 바뀌었어요. 변경안을 다시 비교하세요.';return;}
  if(approval)download((approval.example?'sample-':'')+'approval-brief.html',brief(approval),'text/html');
};
$('#approval-demo').onclick=()=>{
  if(!acceptReset())return;
  const base=demo(),chosen=compare(parse(base)).best.mode;
  const v=JSON.parse(JSON.stringify(base));
  const rows=v.loads.split('\n');
  const i=rows.findIndex(x=>x.startsWith('2027-02,'));
  if(i>=0){const cols=rows[i].split(',');cols[2]=String(+cols[2]+50);rows[i]=cols.join(',');}
  v.loads=rows.join('\n');v.cards[1].fixed=String(+v.cards[1].fixed+15000);
  example=training=true;fill(v);generate(false);
  $('#approval-input').open=true;
  $('#approval-text').value=saveAnchor(base,chosen,true);
  approvalRun();
};
$('#form').addEventListener('input',e=>{
  if(e.target.id==='json')return;
  example=false;if(e.target.id!=='checked')$('#checked').checked=false;pending()
});
$('#form').addEventListener('submit',e=>{e.preventDefault();generate(true)});
$('#result').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!selected)return;
  if(b.dataset.mode){selected=out.options.find(o=>o.mode===b.dataset.mode&&o.cost!==null);render();$('#result [data-mode="'+selected.mode+'"]').focus();return}
  if(b.id==='units')download(selected.mode+'-allocation.csv',exportLines(data,selected));
  if(b.id==='totals')download(selected.mode+'-monthly.csv',exportSummary(data,selected));
  if(b.id==='invoice'){
    const rows=[['month','contract','expected','actual','difference','status']];let invalid=false;
    const reconcile=(month,tag,expected,raw)=>{
      if(raw==='')return{row:[month,tag,expected,'','','unentered'],text:tag+' 미입력'};
      if(!/^\d+$/.test(raw))return{error:true,text:tag+' 오류: 0 이상의 정수만 입력하세요'};
      const actual=Number(raw),diff=actual-expected;
      return{row:[month,tag,expected,actual,diff,diff===0?'match':'difference'],text:tag+' '+(diff>0?'+':'')+diff.toLocaleString()+'원 차이'};
    };
    selected.path.forEach((p,k)=>{['A','B'].forEach((tag,i)=>{
      if(!p.side[i].enabled)return;
      const el=document.querySelector('#inv'+tag+k),raw=el?el.value.trim():'';
      const out=reconcile(p.month,tag,p.side[i].cost,raw);
      const r=document.querySelector('#invR'+tag+k);if(r)r.textContent=out.text;
      if(out.error)invalid=true;else rows.push(out.row);
    })});
    if(invalid){$('#err').textContent='청구서 대사 입력 오류: 실제 청구액은 빈칸 또는 0 이상의 정수여야 합니다. CSV를 만들지 않았습니다.';return}
    $('#err').textContent='';
    download(selected.mode+'-invoice-review.csv','\uFEFF'+rows.map(r=>r.join(',')).join('\r\n'));
  }
  if(b.id==='save')download('conditions.json',JSON.stringify({format:'parcel-fork-v1',example,d:raw},null,2),'application/json')
});
$('#copyhead').onclick=()=>download('template.csv','\uFEFF'+HEADER+'\r\n');
function acceptReset(){return example||confirm('입력 중인 내용과 결과를 교체할까요?')}
$('#mine').onclick=()=>{if(!acceptReset())return;example=training=false;fill(blank());pending();$('#loads').focus()};
$('#reset').onclick=()=>{if(!acceptReset())return;example=training=true;fill(demo());generate(true)};
$('#load').onclick=()=>{
  try{
    if($('#json').value.length>300000)throw Error('파일이 너무 커요.');
    const s=JSON.parse($('#json').value);
    if(s?.format!=='parcel-fork-v1'||typeof s.example!=='boolean')throw Error('형식이 달라요.');
    parse(s.d);if(!acceptReset())return;fill(s.d);example=training=s.example;$('#checked').checked=false;pending();$('#checked').focus()
  }catch(e){$('#jsonerr').textContent='조건을 불러오지 못했어요. 원래 JSON 파일과 항목을 확인하세요.'}
};
fill(demo());generate(false);

