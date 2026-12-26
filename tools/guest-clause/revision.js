import {validate,quote} from './engine.js';
export const limits=Object.freeze({v1:5000,revision:16384});
const VERSION='guest-clause-revision/1';
function need(ok,msg){if(!ok)throw Error(msg)}
const own=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
export function parseStrict(raw,size){
 need(typeof raw==='string'&&raw.length>0&&raw.length<=size,'코드 또는 파일 길이가 맞지 않아요.');
 const clean=raw.replace(/^\uFEFF/,'');
 let parsed;
 try{parsed=JSON.parse(clean)}catch{throw Error('JSON 전체가 맞는지 확인해 주세요.');}
 const stack=[];
 // Read accepted JSON grammar, then reject last-key-wins within each object.
 for(const match of clean.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}\[\]]/g)){
   const m=match[0];
   if(m==='{'||m==='['){need(stack.length<15,'JSON 중첩이 너무 깊어요.');stack.push(new Set());}
   else if(m==='}'||m===']')stack.pop();
   else if(m.endsWith(':')){
     const key=JSON.parse(m.slice(0,-1)), scope=stack.at(-1);
     need(!scope.has(key),'같은 견적 항목이 두 번 있어요. 마지막 값만 쓰지 않습니다.');
     scope.add(key);
   }
 }
 return parsed;
}
export function readLegacy(raw){
 const p=parseStrict(raw,limits.v1);
 need(p?.v===1,'지원하지 않는 코드예요.');
 return validate(p.data);
}
const same=Object.is;
function freeze(o){
 if(o&&typeof o==='object')for(const v of Object.values(o))freeze(v);
 return o&&typeof o==='object'?Object.freeze(o):o;
}
export function capture(data,count,sample,priceConfirmed){
 need(typeof sample==='boolean'&&priceConfirmed===true,'두 홀의 고정비·식대가 부가세·봉사료 포함이고 계산에 맞는 조건인지 확인하세요.');
 const valid=validate(data);
 quote(valid,count);
 return freeze({format:VERSION,example:sample,price:'input-gross',data:valid,count:[...count]});
}
function normalized(x){
 need(own(x,['format','example','price','data','count'])&&x.format===VERSION&&x.price==='input-gross','이 도구에서 저장한 수정 기준 JSON만 열 수 있어요.');
 const {data}=x;
 need(own(data,['base','budget','venues','groups'])&&Array.isArray(data.venues)&&data.venues.every(q=>q&&typeof q==='object'&&!Array.isArray(q)&&['fixed','min','adult','child','low','high'].every(k=>Object.hasOwn(q,k))&&Object.keys(q).every(k=>['fixed','min','adult','extraAdult','child','low','high','deposit','mid','countChild'].includes(k)))&&Array.isArray(data.groups)&&data.groups.every(g=>own(g,['n','adults','ages','p'])),'기준에 필요한 숫자·나이 가정 이외 항목은 넣을 수 없어요.');
 need(data.venues.every(q=>!Object.hasOwn(q,'countChild')||typeof q.countChild==='boolean'),'소인 보증 포함 여부는 참 또는 거짓만 넣을 수 있어요.');
 return capture(data,x.count,x.example,true);
}
export const readRevision=raw=>normalized(parseStrict(raw,limits.revision));
export const fields=Object.freeze([
 ['fixed','세금·봉사료 포함 고정비','원'],['min','양가 합산 대인 보증','명'],['adult','세금·봉사료 포함 대인 식대','원'],['extraAdult','보증 초과 대인 식대','원'],
 ['child','세금·봉사료 포함 소인 식대','원'],['countChild','유료 소인 보증 포함',''],['low','소인 시작 (포함)','세'],['high','소인 끝 (포함)','세']
].map(Object.freeze));
export function bridge(before,after,aligned){
 const old=normalized(before),next=normalized(after);
 need(aligned===true,'같은 상담 건이며 이전과 이번 A·B홀이 각각 같은 곳인지 확인하세요.');
 need(old.example===next.example,'가상 예시와 입력한 견적을 비교할 수 없어요.');
 const report=(venue,groups,count)=>quote({...groups,venues:venue},count);
 const a=report(old.data.venues,old.data,old.count);
 // Holding attendance fixed first is explicit; there can be nonlinear interactions.
 const b=report(next.data.venues,old.data,old.count);
 const c=report(next.data.venues,next.data,next.count);
 const vendors=Array.from({length:2},(_,i)=>{
   const prev=a.totals[i], held=b.totals[i], curr=c.totals[i];
   const change=curr.cost-prev.cost,terms=held.cost-prev.cost,att=curr.cost-held.cost;
   const policy=fields.map(([id,label,unit])=>({id,label,unit,prev:old.data.venues[i][id],next:next.data.venues[i][id]}));
   return {prev,held,curr,terms,att,change,policy,policyEdits:policy.filter(p=>!same(p.prev,p.next)).length};
 });
 return freeze({vendors,oldHead:a.head,newHead:c.head,oldGap:a.delta,newGap:c.delta,example:next.example});
}
const fmt=n=>n.toLocaleString('ko-KR');
const number=(n,unit='원')=>fmt(n)+unit;
const diff=n=>(n>0?'+':n<0?'−':'')+number(Math.abs(n));
const win=d=>d===0?'두 홀 동일':(d<0?'A홀':'B홀')+' '+number(Math.abs(d))+' 낮음';
const SCOPE='양가 합산 대인 보증 · 소인 별도 · 소인 시작 미만 무료 · 상한 초과 대인 · 보증 초과 대인은 별도 단가(미입력 시 대인 단가) · 부가세·봉사료 포함 입력값';
function row(values){
 return '<tr><th scope="row">'+values[0]+'</th>'+values.slice(1).map(s=>'<td>'+s+'</td>').join('')+'</tr>';
}
export function proposalBody(old,next,aligned){
 const d=bridge(old,next,aligned);
 const rows=[
  ['이전 선택 상황 · '+number(d.oldHead,'명'),...d.vendors.map(v=>number(v.prev.cost))],
  ['이전 참석 가정에 이번 견적 조건 적용',...d.vendors.map(v=>number(v.held.cost))],
  ['이번 선택 상황 · '+number(d.newHead,'명'),...d.vendors.map(v=>number(v.curr.cost))],
  ['① 견적 조건 변화',...d.vendors.map(v=>diff(v.terms))],
  ['② 참석 가정 변화 (이번 단가·조건 적용)',...d.vendors.map(v=>diff(v.att))],
  ['합계 변화 (①+②)',...d.vendors.map(v=>diff(v.change))]
 ];
 const policy=fields.map(([id,label,unit],j)=>[label,...d.vendors.flatMap(v=>[id==='countChild'?(v.policy[j].prev?'포함':'제외'):number(v.policy[j].prev,unit),id==='countChild'?(v.policy[j].next?'포함':'제외'):number(v.policy[j].next,unit)])]);
 const guest=[
 ['대인',...d.vendors.flatMap(v=>[v.prev.a,v.curr.a].map(x=>number(x,'명')))],
 ['소인',...d.vendors.flatMap(v=>[v.prev.c,v.curr.c].map(x=>number(x,'명')))],
 ['무료',...d.vendors.flatMap(v=>[v.prev.free,v.curr.free].map(x=>number(x,'명')))],
 ['미달 대인 (총액에 포함)',...d.vendors.flatMap(v=>[v.prev.empty,v.curr.empty].map(x=>number(x,'명')))]
 ];
 const bothHead='<thead><tr><th>항목</th><th scope="col">A 이전</th><th scope="col">A 이번</th><th scope="col">B 이전</th><th scope="col">B 이번</th></tr></thead>';
 return '<p><strong>'+(d.example?'가상 예시 전용':'상담 참고용 · 계약서 아님')+'</strong></p>'+
 '<p><b>이전:</b> '+win(d.oldGap)+' · <b>이번:</b> '+win(d.newGap)+'</p>'+
 '<table><caption>선택 시나리오에서 총액이 바뀐 이유</caption><thead><tr><th>항목</th><th scope="col">A홀</th><th scope="col">B홀</th></tr></thead><tbody>'+rows.map(row).join('')+'</tbody></table>'+
 '<p>이전 참석 구성에 이번 견적 조건을 먼저 적용하고, 다음으로 참석 가정을 바꿨어요. 두 단계의 합은 총액 변화와 같아요. 조건과 참석이 함께 바뀌면 계산 순서에 따라 각 단계의 금액은 달라질 수 있어요.</p>'+
 '<table><caption>직접 입력한 두 홀의 계산 조건</caption>'+bothHead+'<tbody>'+policy.map(row).join('')+'</tbody></table>'+
 '<table><caption>홀별 연령 재분류와 미달 인원</caption>'+bothHead+'<tbody>'+guest.map(row).join('')+'</tbody></table>'+
 '<p>'+SCOPE+'.</p>'+
 '<p>선택한 참석 상황의 비교이며 예측이나 확정 견적이 아니에요. 납부 예정액·취소 조건·좌석 정원·옵션을 포함하지 않으며 실제 청구액이나 법적 권리를 보장하지 않아요. 원본 견적서와 두 홀의 문서로 확인하세요.</p>';
}
export function proposalHTML(old,next,aligned){
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'; style-src \'unsafe-inline\'"><title>웨딩홀 견적 변경 안내서</title>'+
 '<style>body{font:16px/1.6 system-ui,sans-serif;margin:auto;padding:1.5rem;max-width:65rem;color:#261931}table{width:100%;border-collapse:collapse;margin-block:1rem}td,th{text-align:left;border-bottom:1px solid #aab4c0;padding:.5rem}caption{text-align:left;font-weight:700}th[scope=row]{width:36%}@media(max-width:520px){body{padding:.75rem}td,th{padding:.25rem}table{font-size:.8rem}}@media print {tr{break-inside:avoid}header p{margin:0}}</style>'+
 '</head><body><main><header><h1>웨딩홀 견적 변경 안내서</h1><p>두 홀 견적실 · 익명 고객 전달용</p></header>'+
 proposalBody(old,next,aligned)+'</main></body></html>';
}
