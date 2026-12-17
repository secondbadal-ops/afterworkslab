// Privacy boundary: only fixed labels and typed values leave this function.
// Unknown columns aren't guessed by content and cannot be selected manually.
import {s,when,won,parseText,labels} from './audit.js';
const names=['정산예정일','금액','주문번호','혜택구분'];
const keys=(items)=>new Set(items.map(key));
function key(v){return s(v).normalize('NFKC').toLowerCase().replace(/[\s_()·]/g,'')}
const date=keys(['정산예정일','settleExpectDate','예정일']);
const daily=keys(['혜택정산금액','혜택정산','benefitSettleAmount','혜택정산금액(원)']);
const amount=keys(['금액','혜택금액','전표금액','금액(원)','혜택금액(원)','전표금액(원)','혜택정산금액','혜택정산금액(원)','benefitSettleAmount']);
const order=keys(['주문번호','orderId','주문No']);
const kind=keys(['혜택구분','혜택유형','benefitType','항목','구분']);
const categories=['쿠폰','스토어할인','구매적립','리뷰적립','포인트','적립','리뷰','쿠폰취소','구매적립회수','리뷰적립회수'];
const category=new Map(categories.map(v=>[key(v),v]));
const LIMIT=20000;
function classify(row,slot){
 const aliases=slot?[date,amount,order,kind]:[date,daily];
 const candidates=aliases.map(()=>[]);
 row.cells.forEach((v,col)=>{
   if(typeof v!=='string'||v.length>64)return;
   const k=key(v);
   aliases.forEach((values,i)=>{if(values.has(k))candidates[i].push(col)});
 });
 return candidates;
}
function clean(cell,role,epoch){
 if(cell===null)return null;
 try{
   if(role===0)return when(cell,epoch);
   if(role===1)return String(won(cell));
   if(role===2)return typeof cell==='string'&&/^\d{16}$/.test(cell.trim())?cell.trim():null;
   return category.get(key(cell))??null;
 }catch{return null}
}
function reject(message){throw new Error(message)}
export function project(raw,slot,manual=''){
 const {rows,strict,epoch,json}=raw,namesHere=slot?names:[names[0],'혜택정산금액'];
 if(!rows?.length||!Array.isArray(rows))reject('제목 행과 데이터가 필요해요.');
 // A header candidate must name both required business fields. Optional matches
 // never outrank a required match; equal matches cannot silently select a row.
 const candidates=[];
 for(let i=0;i<Math.min(20,rows.length-1);i++){
   const n=rows[i].n,roles=classify(rows[i],slot);
   if(roles[0].length&&roles[1].length)candidates.push({i,n,roles});
 }
 let header;
 if(manual!==''){
   const n=Number(manual),index=rows.findIndex(x=>x.n===n);
   if(!Number.isInteger(n)||n<1||index<0||index>=rows.length-1||json)reject('제목 행 번호를 확인하세요. 일별 JSON은 직접 지정하지 않아요.');
   header={i:index,n,roles:classify(rows[index],slot)};
 }else{
   if(candidates.length>1)reject('제목으로 볼 수 있는 행이 여러 개예요 ('+candidates.map(r=>r.n).join('·')+'행). ‘제목 행 번호’에 원본 줄 번호를 적고 다시 불러오세요.');
   header=candidates[0];
 }
 if(!header||!header.roles[0].length||!header.roles[1].length)reject('정산예정일과 '+namesHere[1]+' 제목을 찾지 못했어요. 파일 안내의 허용 제목으로 바꾸거나 제목 행 번호를 지정한 뒤 다시 불러오세요.');
 const original=rows[header.i],nrows=rows.slice(header.i+1);
 if(nrows.length<1||nrows.length>LIMIT)reject('자료별 1~20,000행이 필요해요.');
 const fields=[];
 for(const [role,columns] of header.roles.entries()){
   for(const col of columns)fields.push({role,col,label:namesHere[role]});
 }
 const options=header.roles.map((_,i)=>fields.flatMap((f,k)=>f.role===i?[k]:[]));
 const headerCells=fields.map(f=>key(original.cells[f.col]));
 const projected=[{n:header.n,cells:headerCells}];
 for(const row of nrows){
   if(strict&&row.cells.length!==original.cells.length)reject(row.n+'행의 열 수가 제목과 달라요. 쉼표가 들어간 금액, 중간·합계 행을 확인하세요.');
   projected.push({n:row.n,cells:fields.map(f=>clean(row.cells[f.col],f.role,epoch))});
 }
 const cols=options.map(list=>list.length===1?list[0]:-1);
 const ignored=Math.max(0,original.cells.length-fields.length);
 return {data:{json:!!json,rows:projected},map:{head:0,cols,invert:false},header:header.n,fields,options,ignored};
}
export function importText(t,j,manual=''){return project(parseText(t,j),j,manual)}
export function validateMapping(projection,j,withLedger){
 const {data,map,fields,options}=projection;
 for(const [i,c] of map.cols.entries()){
   if(c<0){
     if(i<2||withLedger&&j||options[i].length>1)reject(labels[j]+': 열 선택에서 '+(j?names[i]:i===0?names[0]:'혜택정산금액')+' 열을 지정하세요.');
     continue;
   }
   if(fields[c]?.role!==i)reject(labels[j]+': 허용된 열에서만 선택하세요.');
 }
 let count=0;const messages=[];
 for(const row of data.rows.slice(1)){
   for(const c of map.cols)if(c>=0&&row.cells[c]===null){
     count++;
     if(messages.length<15)messages.push(row.n+'행 · '+fields[c].label+
       (fields[c].role===2?' (16자리 텍스트)':fields[c].role===3?' (허용 항목명으로 통일)':' (형식·수식 확인)'));
   }
 }
 if(count)reject(labels[j]+': '+count+'개 선택 셀을 확인하세요. 원본 값은 표시하지 않습니다.'+(count>15?' (첫 15건)':'')+'\n'+messages.join('\n'));
}
