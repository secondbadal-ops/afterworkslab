import {uniqueFields,when} from './audit.js';
const SCHEMA='benefit-check/month-review@1';
const MAX=8_000_000_000_000_000;
const MAXFILE=65536;
const CUK=['일별 없음','상세 없음','합계 차이','전표 없음','전표 차이','상쇄 발견','구성 확인'];
const CUG=['상세만','전표만','금액 차이','분개 구성 차이','같은 금액 반복','다른 날 후보','끝자리 차이 후보'];
export const outcomes=Object.freeze({
 check:'미확인', mapping:'원본·부호 확인', timing:'예정일 차이 확인', posting:'전표 수정 확인', explained:'범위 차이 확인', open:'미해결'
});
export const statusNames=Object.freeze({
 first:'첫 점검', new:'날짜 새로 포함', removed:'날짜 빠짐 · 범위 확인', missing:'공통 누락일 · 미확인', same:'날짜 집계 동일', changed:'날짜 집계 변경', clearing:'표시가 사라짐 · 재확인'
});
function require(ok,msg){if(!ok)throw Error(msg)}
const digits=(n,l,h)=>Number.isSafeInteger(n)&&n>=l&&n<=h;
const set=(s,k)=>s.reduce((acc,x,i)=>acc|(k.includes(x)?1<<i:0),0);
const date=(d,m)=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&d.startsWith(m+'-')&&when(d)===d;
const monthOk=m=>typeof m==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(m);
const scopeOk=s=>typeof s==='string'&&/^[A-Z][A-Z0-9-]{1,11}$/.test(s)&&!/(?:\d-*){5}/.test(s);
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function signature(day){
 const counts=CUG.map(()=>0);
 let plus=0,minus=0;
 for(const g of day.groups){
  if(g.delta>0)plus+=g.delta;else if(g.delta<0)minus-=g.delta;
  for(const note of g.notes){const i=CUG.indexOf(note);require(i>=0,'지원하지 않는 대사 표시입니다.');counts[i]++;}
 }
 return [day.d,day.a,day.b,day.c,...day.rows.map(r=>r.length),day.groups.length,plus,minus,set(CUK,day.notes),...counts];
}
function validate(obj){
 require(keys(obj,['schema','scope','month','demo','signs','days'])&&obj.schema===SCHEMA,'이 도구의 월마감 기준 JSON만 열 수 있어요.');
 require(scopeOk(obj.scope)&&monthOk(obj.month)&&typeof obj.demo==='boolean','점포 코드와 월 표기를 확인해 주세요.');
 require(Array.isArray(obj.signs)&&obj.signs.length===3&&obj.signs.every(s=>typeof s==='boolean'),'세 자료의 부호 확인값이 필요합니다.');
 require(Array.isArray(obj.days)&&obj.days.length>=1&&obj.days.length<=31,'선택한 한 달의 날짜만 저장할 수 있어요.');
 let prev='';
 for(const d of obj.days){
   require(Array.isArray(d)&&d.length===18&&date(d[0],obj.month)&&d[0]>prev,'날짜가 올바르지 않거나 중복됩니다.');
   prev=d[0];
   for(let i=1;i<=3;i++)require(digits(d[i+3],0,20000)&&(d[i+3]===0?d[i]===null:digits(d[i],-2e15,2e15)),'금액과 원본 행 수가 맞지 않아요.');
   require(d[4]+d[5]+d[6]>0&&d[4]<=1&&digits(d[7],0,d[5]+d[6])&&!(d[7]===0&&(d[5]+d[6]>0))&&digits(d[8],0,MAX)&&digits(d[9],0,MAX)&&digits(d[10],0,127)&&d.slice(11).every(n=>digits(n,0,d[7])),'날짜 검토 지표의 형식이 맞지 않아요.');
   require(d[8]-d[9]===(d[3]??0)-(d[2]??0),'전표 차이와 양·음 차이의 합이 맞지 않아요.');
   const flags=d[10], missing=(d[1]===null?1:0)|(d[2]===null?2:0)|(d[3]===null&&d[2]!==null?8:0);
   require((flags&11)===missing&&Boolean(flags&4)===(d[1]!==null&&d[2]!==null&&d[1]!==d[2])&&Boolean(flags&16)===(d[3]!==null&&(d[3]??0)!==(d[2]??0))&&Boolean(flags&32)===((d[3]??0)===(d[2]??0)&&d[8]>0&&d[9]>0)&&Boolean(flags&64)===(Boolean(d.slice(11).some(Boolean))&&!(flags&63)),'확인 표시와 날짜 집계가 맞지 않아요.');
 }
 return obj;
}
export function parseBaseline(text){
 require(typeof text==='string'&&text.length<=MAXFILE,'기준 JSON은 64KB 이하여야 해요.');
 let obj;
 try{obj=JSON.parse(text.replace(/^\uFEFF/,''));uniqueFields(text)}
 catch{throw Error('월마감 기준 JSON의 문법 또는 중복 필드를 확인하세요.');}
 return validate(obj);
}
export function snapshot(out,sources,scope,month,demo=false){
 require(scopeOk(scope),'점포 코드는 영문 대문자로 시작하는 2~12자 약칭만 사용하세요. 이름·연락처·실제 점포 ID를 넣지 마세요.');
 require(monthOk(month),'대상 월을 YYYY-MM로 선택하세요.');
 require(out?.count===0&&out.erp&&sources.length===3,'일별 합계·혜택 상세·내부 전표로 기본 대사를 완료하세요.');
 const days=out.days.filter(x=>x.d.startsWith(month+'-')).map(signature);
 require(days.length>0,'이 월의 자료가 없어요. 실습 예시의 월은 2027-12입니다.');
 require(days.length===out.days.length,'다른 달의 자료가 섞여 있어요. 이 달의 동일 범위로 세 자료를 다시 준비하세요.');
 return validate({schema:SCHEMA,scope,month,demo,signs:sources.map(x=>Boolean(x.map.invert)),days});
}
export function compare(current,baseline=null){
 validate(current);
 if(baseline){
   validate(baseline);
   require(current.scope===baseline.scope&&current.month===baseline.month&&current.demo===baseline.demo&&String(current.signs)===String(baseline.signs),'점포 코드, 월, 예시 여부 또는 부호 기준이 달라요. 다른 범위를 비교하지 않습니다.');
 }
 const c=new Map(current.days.map(d=>[d[0],d])), b=new Map((baseline?.days??[]).map(d=>[d[0],d]));
 const [y,m]=current.month.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate();
 const all=Array.from({length:last},(_,i)=>current.month+'-'+String(i+1).padStart(2,'0'));
 return [...new Set([...all,...b.keys()])].sort().map(date=>{
   const now=c.get(date),previous=b.get(date);
   const flag=Boolean(now?.[10]);
   const state=!now&&!previous?'missing':!baseline?'first':!previous?'new':!now?'removed':JSON.stringify(now)===JSON.stringify(previous)?'same':previous[10]&&!flag?'clearing':'changed';
   return {date,state,previous,now,needs:state==='missing'||flag||!['first','same'].includes(state)};
 });
}
export function formatFlags(mask){
 return CUK.filter((_,i)=>mask&(1<<i)).join(' · ');
}
const values=d=>d?[...d.slice(1,4).map(v=>v??'자료 없음'),d[8],d[9]]:['—','—','—','—','—'];
export function reviewSheets(cur,baseline,decisions){
 const dates=compare(cur,baseline);
 const pending=dates.filter(x=>x.needs&&['check','open'].includes(decisions.get(x.date)??'check')).length;
 const summary=[['구분','내용'],['점포 코드',cur.scope],['월',cur.month],['종류',cur.demo?'합성 예시':'선택한 사내 자료'],['비교','같은 월의 날짜별 집계 신호만 비교 · 다른 주문이 같은 합으로 대체되면 알 수 없음'],['범위 확인','선택 월 전체 날짜와 세 자료 날짜 합집합을 비교. 공통 누락일은 거래 없음으로 확정하지 않으며 실제 정산 입금은 판정하지 않음'],['검토 기록','사람이 선택한 이유의 기록이며 승인·결재·정산 확정은 아님'],['남은 건 (미확인·미해결)',pending],['주의','금액·날짜는 남습니다. 외부 공유하지 마세요.']];
 const rows=[['예정일','변화 유형','현재 표시','검토 기록','이전 일별','이전 상세','이전 전표','이전 양차이 합','이전 음차이 크기 합','이번 일별','이번 상세','이번 전표','이번 양차이 합','이번 음차이 크기 합','이전 행 수 A/B/C','이번 행 수 A/B/C']];
 for(const x of dates){
   const v=decisions.get(x.date)??'check';
   require(Object.hasOwn(outcomes,v),'지원하지 않는 검토 결과입니다.');
   rows.push([x.date,statusNames[x.state],x.now?formatFlags(x.now[10])||'표시 없음':'이번 날짜 없음',x.needs?outcomes[v]:'선택 대상 아님',...values(x.previous),...values(x.now),x.previous?.slice(4,7).join('/')||'—',x.now?.slice(4,7).join('/')||'—']);
 }
 return {summary,rows,pending};
}
