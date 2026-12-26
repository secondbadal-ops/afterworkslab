import {parse,solve} from './engine.mjs';
export const names=Object.freeze({A:'A 단독',B:'B 단독',AB:'A+B 분할'});
export const model='parcel-fork-approval-v1';
export const segments=['물량·규격·구성','계약 조건·전월 실적','배정 방식'];
const assert=(v,msg)=>{if(!v)throw Error(msg);};
const keys=['basis','tax','start','end','min','prev','cap','fixed','switch','jeju','island','back','rates'];
const own=(id)=>typeof id==='string'&&Object.hasOwn(names,id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=n=>n.toLocaleString('ko-KR')+'원';
const signed=n=>n===null?'—':(n>0?'+':n<0?'−':'')+label(Math.abs(n));
const allowed=(mode,data)=>own(mode)&&(mode!=='AB'||data.split);
const project=d=>{
 assert(d&&Array.isArray(d.cards)&&d.cards.length===2,'계약 A·B가 담긴 기준안이 필요해요.');
 return {loads:d.loads,checked:d.checked,split:d.split,cards:d.cards.map(c=>Object.fromEntries(keys.map(k=>[k,c?.[k]])))};
};
function validate(obj){
 assert(obj?.format===model&&typeof obj.example==='boolean'&&own(obj.mode),'운임분기표에서 저장한 결재 기준안 JSON이 아니에요.');
 const raw=project(obj.d),data=parse(raw);
 assert(allowed(obj.mode,data),'분할을 허용하지 않은 자료의 분할안은 기준으로 쓸 수 없어요.');
 const plan=solve(data,obj.mode);
 assert(plan.cost!==null,'기준안에도 모든 물량을 보낼 수 있어야 해요.');
 return {raw,data,plan,example:obj.example};
}
export function saveAnchor(raw,mode,example){
 const d=project(raw);
 const out={format:model,example,mode,d};validate(out);
 return JSON.stringify(out,null,2)+'\n';
}
export function restoreAnchor(txt){
 assert(typeof txt==='string'&&txt.length<=1050000,'결재 기준안 JSON은 105만 자까지 지원해요.');
 let obj;try{obj=JSON.parse(txt.replace(/^\uFEFF/,''))}catch{throw Error('결재 기준안의 전체 JSON을 붙여넣어 주세요.');}
 return validate(obj);
}
export function measure(anchor,raw,mode,example){
 assert(typeof example==='boolean'&&example===anchor.example,'가상 예시와 실제 입력은 서로 비교할 수 없어요.');
 const newRaw=project(raw),now=parse(newRaw);
 assert(allowed(mode,now),'현재 입력에서 허용한 배정안을 골라 주세요.');
 const base=anchor.data,from=anchor.plan,after=solve(now,mode);
 assert(after.cost!==null,'현재 선택한 안으로 모든 물량을 보낼 수 없어요.');
 const tax=base.cards[0].tax;
 assert(tax===now.cards[0].tax,'부가세 포함·별도 기준이 달라 총액을 비교할 수 없어요.');
 assert(base.months.length===now.months.length&&base.months.every((p,k)=>p.month===now.months[k].month),'기준안과 변경안의 모든 대상 월이 같아야 비교할 수 있어요.');
 // Always recompute in the same original plan family, not a static unit rate.
 const originalMode=from.mode;
 const beforeRates=solve(parse({...anchor.raw,loads:newRaw.loads}),originalMode);
 const beforeRoute=allowed(originalMode,now)?solve(now,originalMode):null;
 const feasible=beforeRates.cost!==null&&beforeRoute?.cost!=null;
 const blocks=[];
 if(beforeRates.cost===null)blocks.push('새 물량을 이전 계약과 선택 방식으로 전부 보낼 수 없어요.');
 if(beforeRoute===null)blocks.push('현재 조건에서는 이전의 분할 방식을 허용하지 않아요.');
 else if(beforeRoute.cost===null)blocks.push('새 계약 조건에서 이전 선택 방식으로 전부 보낼 수 없어요.');
 const rows=now.months.map((month,i)=>{
   const mc=step=>step?step.cost+(step.switchCost??0):null;const v=[mc(from.path[i]),mc(beforeRates.path?.[i]),mc(beforeRoute?.path?.[i]),mc(after.path[i])];
   return {month:month.month,before:v[0],after:v[3],change:v[3]-v[0],effects:feasible?[v[1]-v[0],v[2]-v[1],v[3]-v[2]]:null};
 });
 const amounts=[from.cost,beforeRates.cost,beforeRoute?.cost??null,after.cost];
 const effects=feasible?amounts.slice(1).map((v,i)=>v-amounts[i]):null;
 assert(rows.reduce((n,r)=>n+r.change,0)===after.cost-from.cost,'월별 차이와 기간 차이가 맞지 않아요.');
 if(effects)assert(effects.reduce((n,v)=>n+v,0)===after.cost-from.cost&&effects.every((k,i)=>k===rows.reduce((n,r)=>n+r.effects[i],0)),'차이 분해와 합계가 맞지 않아요.');
 return {example,tax,beforeMode:originalMode,afterMode:mode,before:from.cost,after:after.cost,change:after.cost-from.cost,effects,blocks,rows};
}
export const flowNote='동일 기간에 물량·규격·지역·회수 구성 → 계약 조건 및 시작 전월 실적 → 선택한 배정 방식 순서로 바꾸어 매번 다시 최적화했습니다. 바꾸는 순서에 따라 단계별 차이는 달라질 수 있습니다.';
export const scopeNote='입력한 두 계약 범위의 모의 계산이며 실제 청구서가 아닙니다. 고정비·지역·회수 요율은 입력값을 사용하며 세금 변환, 월중 만료, 전환비, 집하 일정은 반영하지 않습니다.';
export function view(x){
 const each=v=>v.map(n=>'<td>'+signed(n)+'</td>').join('');
 const periods=x.rows.map(r=>'<tr><th scope="row">'+esc(r.month)+'</th><td>'+label(r.before)+'</td><td>'+label(r.after)+'</td><td>'+signed(r.change)+'</td>'+each(r.effects??[null,null,null])+'</tr>').join('');
 const side=x.effects?'<dl class="effects">'+segments.map((s,i)=>'<div><dt>'+s+'</dt><dd>'+signed(x.effects[i])+'</dd></div>').join('')+'</dl>':'<div class="key"><b>원인 분해 보류</b><ul>'+x.blocks.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul><p>두 안의 총액 차이만 표시합니다. 분해 값이나 절감 원인을 추정하지 않습니다.</p></div>';
 return '<p class="eyebrow">'+(x.example?'가상 예시 · 결재 금지':'사용자 입력 · 모의 비교')+' · 부가세 '+esc(x.tax)+'</p><h3>총액 변화 '+signed(x.change)+'</h3><p>기준 '+esc(names[x.beforeMode])+' '+label(x.before)+' → 변경 '+esc(names[x.afterMode])+' '+label(x.after)+'</p>'+side+
 '<div class="scroll" role="region" aria-label="월별 결재 비교표" tabindex="0"><table><thead><tr>'+['월','기준안','변경안','차이',...segments].map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+periods+'</tbody></table></div>'+
 '<p>'+flowNote+'</p><p>'+scopeNote+'</p>';
}
export function brief(x){
 // Scriptless portable print output. No spreadsheet formulas, identity, quotes or contractual inputs.
 const body=view(x);
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>운임분기표 · 택배비 결재 요약</title><style>body{margin:0;background:#fff;color:#173740;font:16px/1.6 system-ui,sans-serif;word-break:keep-all}main{max-width:900px;margin:auto;padding:25px}h1{font-size:1.65rem}h3{font-size:1.3rem}p{color:#2d4852}.eyebrow{font-weight:bold}.effects{display:flex;flex-wrap:wrap;gap:14px}.effects div{background:#eaf3ee;border:1px solid #95b7ae;padding:8px;border-radius:6px}.effects dd{font-size:1.06rem;font-weight:bold;margin:0}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap}th,td{padding:7px;border-bottom:1px solid #bed0ca;text-align:right}th:first-child{text-align:left}.key{background:#fff5de;padding:10px}@media print{@page{size:A4 landscape;margin:11mm}.scroll{overflow:visible}tr{break-inside:avoid}main{padding:0}}@media(max-width:420px){main{padding:14px}}</style></head><body><main><h1>택배 계약 변경 · 내부 결재 요약</h1>'+body+'<p>공유 범위를 확인하세요. 단가표·묶음명·물량·배송지·송장·계약 원문은 싣지 않았지만 내부 월별 합계가 포함돼요. 시스템 승인이나 전자서명은 아닙니다.</p></main></body></html>';
}

