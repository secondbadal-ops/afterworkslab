// Pure ledger logic. One shop, KST scheduled day, signed whole KRW. B−A and C−B are separate controls.
export const labels=['일별 합계','혜택 상세','내부 전표'];
export const columns=['정산예정일','금액','주문번호','혜택구분'];
export const samples=[
'정산예정일,혜택정산금액\n2027-12-14,-4200\n2027-12-15,-800\n2027-12-16,0\n2027-12-17,-1200',
'정산예정일,혜택구분,주문번호,금액\n2027-12-14,쿠폰,2027010100000002,-3000\n2027-12-14,구매적립,2027010100000003,-1200\n2027-12-15,리뷰적립,2027010200000001,-500\n2027-12-15,쿠폰,2027010300000001,-300\n2027-12-16,구매적립,2027010100000004,600\n2027-12-16,쿠폰,2027010400000001,-600\n2027-12-17,쿠폰,2027010500000001,-1000',
'정산예정일,주문번호,혜택구분,금액\n2027-12-14,2027010100000002,쿠폰,-3300\n2027-12-14,2027010100000003,구매적립,-900\n2027-12-15,2027010300000001,쿠폰,-300\n2027-12-16,2027010100000004,구매적립,600\n2027-12-16,2027010400000001,쿠폰,-600\n2027-12-16,2027010200000001,리뷰적립,-500\n2027-12-17,2027010500000001,쿠폰,-1000'
];
export const tag=['일별','상세','전표'];
const MAX=20000;
function fail(msg){throw Error(msg)}
export function s(v){return v===null?'[수식 또는 오류]':String(v?.num??v??'').trim()}
// Valid JSON can still contain repeated names. JSON.parse silently discards
// earlier amounts or page markers. Scan object keys before trusting that copy.
// This scanner runs only after JSON.parse has checked the grammar.
export function uniqueFields(text){
 const stack=[];
 for(const match of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}]/g)){
   const token=match[0];
   if(token==='{'){
     if(stack.length>=128)fail('일별 JSON의 중첩 개수가 너무 많아요.');
     stack.push(new Set());
   }else if(token==='}')stack.pop();
   else{
     let k=match.index+token.length;
     while(k<text.length&&/\s/.test(text[k]))k++;
     if(text[k]!==':')continue;
     const key=JSON.parse(token),keys=stack.at(-1);
     if(keys.has(key))fail('같은 JSON 객체에 중복된 필드가 있어요. 마지막 값만 쓰지 않고 중단했습니다. 원본을 다시 받아 주세요.');
     keys.add(key);
   }
 }
}
function complete(payload,rows){
 if(Array.isArray(payload))return;
 const validCount=(key,n)=>!Object.hasOwn(payload,key)||payload[key]===n||payload[key]===String(n);
 const validFlag=(key,b)=>!Object.hasOwn(payload,key)||payload[key]===b;
 if(!validCount('totalElements',rows.length)||!validCount('totalPages',1)||!validFlag('first',true)||!validFlag('last',true)||!validFlag('hasNext',false))
    fail('페이지 정보가 불완전하거나 서로 달라요. 전체 기간의 elements를 한 배열로 합쳐 주세요.');
}

export function parseText(t,slot=0) {
  t=t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  if(t.length>6*1024*1024)fail('텍스트는 6MB 이내로 나눠 주세요.');
  if(!t.trim())fail('자료에 값이 없어요.');
  if(/^[\s]*[\[{]/.test(t)){
    if(slot!==0)fail('JSON은 일별 합계에만 사용할 수 있어요.');
    let x;
    const outsideStrings=t.replace(/"(?:[^"\\]|\\.)*"/g,'""');
    if(/-?\d+(?:\.\d+)?[eE][+-]?\d+|\d+\.\d*[1-9]/.test(outsideStrings))fail('일별 JSON은 지수 표기와 원 미만 소수 없는 금액을 사용하세요.');
    try{x=JSON.parse(t)}catch{fail('일별 JSON 문법을 확인해 주세요.')}
    uniqueFields(t);
    const a=Array.isArray(x)?x:x?.elements;
    if(!Array.isArray(a)||!a.length||a.length>MAX)fail('일별 elements 배열 1~20,000개가 필요해요.');
    complete(x,a);
    return {json:true,rows:[{n:0,cells:['settleExpectDate','benefitSettleAmount']},...a.map((o,i)=>({n:i+1,cells:[typeof o?.settleExpectDate==='string'?o.settleExpectDate:'', ['number','string'].includes(typeof o?.benefitSettleAmount)?o.benefitSettleAmount:'']}))]};
  }
  if(t.includes('\x00'))fail('구분 텍스트에 NUL 제어 문자가 있어요. 원본에서 정상적으로 다시 내보내 주세요.');
  let sep=',',quoted=false;
  for(let i=0;i<t.length;i++){
    if(t[i]==='"'){if(quoted&&t[i+1]==='"')i++;else quoted=!quoted}
    else if(t[i]==='\t'&&!quoted){sep='\t';break}
  }
  const rows=[]; let cells=[],v='',ln=1,n=1,q=0;
  function cell(){if(cells.length>=120||v.length>5000)fail(n+'행의 열 수 또는 셀 길이가 너무 커요.');cells.push(v);v='';q=0}
  function row(){cell();if(cells.some(x=>x.trim().length))rows.push({n,cells});if(rows.length>MAX+22)fail('자료는 20,000행 이하로 나눠 주세요.');cells=[];n=++ln}
  for(let i=0;i<t.length;i++){
    const ch=t[i];
    if(q===1){
      if(ch==='"'){if(t[i+1]==='"'){v+='"';i++}else q=2}
      else{if(ch==='\n')ln++;v+=ch}
    }else if(ch===sep)cell();
    else if(ch==='\n')row();
    else if(ch==='"'&&!v&&q===0)q=1;
    else if(ch==='"'||q===2||ch==='\x00')fail(n+'행의 따옴표나 구분자가 올바르지 않아요.');
    else v+=ch;
  }
  if(q===1)fail(n+'행의 따옴표가 닫히지 않았어요.');
  row(); if(rows.length<2)fail('제목 행과 데이터가 각각 한 줄 이상 필요해요.');
  return {rows,strict:true};
}
export function decode(buf){
  if(buf.length>6291456)fail('파일당 6MB까지 지원해요.');
  if(buf[0]===255&&buf[1]===254)return new TextDecoder('utf-16le',{fatal:true}).decode(buf);
  for(const enc of ['utf-8','euc-kr'])try{return new TextDecoder(enc,{fatal:true}).decode(buf)}catch{}
  fail('UTF-8 또는 CP949 CSV 파일을 사용하세요.');
}
const key=v=>s(v).toLowerCase().replace(/[\s_()·]/g,'');
export function guess(data,j,start){
  const alias=[['정산예정일','settleexpectdate','예정일'],j?['금액','혜택금액','전표금액','금액원','혜택금액원','전표금액원']:['혜택정산금액','혜택정산','benefitsettleamount','혜택정산금액원'],['주문번호','orderid','주문no'],['혜택구분','혜택유형','항목','구분']];
  let best={score:-1};
  for(let i=start??0;i<Math.min(start==null?20:start+1,data.rows.length-1);i++){
    const row=data.rows[i].cells,cols=alias.slice(0,j?4:2).map(list=>{const r=row.map((v,k)=>list.includes(key(v))?k:-1).filter(k=>k>=0);return r.length===1?r[0]:-1});
    const score=cols.reduce((a,c,k)=>a+(c>=0?(k<2?5:1):0),0);
    if(score>best.score)best={score,head:i,cols,invert:false};
  }
  return best;
}
export function when(v,epoch=false){
  let t=s(v);
  if(v?.num!==undefined&&/^\d{4,5}(?:\.0+)?$/.test(t)){
    const a=new Date((+t-(epoch?24107:25569))*86400000);t=a.toISOString().slice(0,10);
  }
  const m=/^((?:19|20)\d{2})([./-]?)(\d{1,2})\2(\d{1,2})(?:[ T]00:00(?::00)?)?$/.exec(t);
  if(!m||(!m[2]&&t.split(/[ T]/)[0].length!==8))fail('정산예정일을 YYYY-MM-DD로 확인');
  const d=m[1]+'-'+m[3].padStart(2,'0')+'-'+m[4].padStart(2,'0');
  if(!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)fail('존재하지 않는 날짜');
  return d;
}
export function won(v){
  let t=s(v).replace(/^₩\s*/,'').replace(/\s*원$/,'').replace('−','-');
  if(/^\([\d,]+\)$/.test(t))t='-'+t.slice(1,-1);
  if(!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.0+)?$/.test(t))fail('금액은 빈칸 없이 부호 있는 원 단위 정수로 입력');
  const n=Number(t.replaceAll(',',''));
  if(!Number.isSafeInteger(n)||Math.abs(n)>99999999999)fail('행별 금액은 11자리 이내');
  return n===0?0:n;
}
function id(v){
  if(v?.num!==undefined||typeof v==='number')fail('숫자형 주문번호: 원본에서 텍스트로 재출력');
  const t=s(v);
  if(!/^\d{16}$/.test(t))fail('주문번호는 16자리 텍스트만 허용 (지수·손상 확인)');
  return t;
}
function kind(v){
  const t=s(v);
  if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 /()+_.·-]{0,39}$/.test(t))fail('혜택구분은 짧은 항목명으로 통일');
  return t;
}
export const money=n=>n==null?'—':n.toLocaleString('ko-KR')+'원';
export const mask=t=>t?'…'+t.slice(-6):'—';
export function extract(sources){
 const problems=[];let count=0;
 function bad(j,n,msg){count++;if(problems.length<30)problems.push(tag[j]+' '+n+'행 · '+msg)}
 const ledgers=sources.map(({data,map},j)=>{
    const {cols,head,invert}=map;
    if(!data?.rows[head]||cols.length!==(j?4:2)||!Number.isInteger(head)||head<0)fail('제목 행을 확인하세요.');
    const chosen=cols.filter(k=>k>=0);
    if(cols.slice(0,(!j||sources.length===2)?2:4).some(k=>k<0)||chosen.some(k=>!Number.isInteger(k)||k>=data.rows[head].cells.length)||new Set(chosen).size!==chosen.length)fail(labels[j]+': 필수 열을 각각 다르게 지정하세요.');
    const nrows=data.rows.slice(head+1);
    if(!nrows.length||nrows.length>MAX)fail('자료별 1~20,000행이 필요해요.');
    const out=[],seen=new Set();
    for(const {n,cells} of nrows){
      try{
        if(data.strict&&data.rows[head].cells.length!==cells.length)fail('제목 행과 열 수가 달라요. 금액 쉼표·합계 행 확인');
        const vs=cols.map(k=>cells[k]);
        if(vs.includes(null))fail('수식·오류 셀이 있어요. 검증 후 값만 복사');
        const d=when(vs[0],data.epoch),a=won(vs[1])*(invert?-1:1);
        if(!j&&seen.has(d))fail(d+' 일별 합계 중복. 한 점포·하루 한 행만 사용');
        seen.add(d);
        out.push({d,a:a||0,id:j&&cols[2]>=0?id(vs[2]):'',t:j&&cols[3]>=0?kind(vs[3]):'',n});
      }catch(e){bad(j,n,e.message)}
    }
    return out;
 });
 return {ledgers,problems,count};
}
const sum=rows=>rows.reduce((a,x)=>a+x.a,0);
const bag=rows=>rows.map(r=>r.a).sort((a,b)=>a-b);
const repeated=arr=>new Set(arr).size<arr.length;
function index(m,k,init){
  if(!m.has(k))m.set(k,init());
  return m.get(k);
}
export function audit(sources){
 if(sources.length<2||sources.length>3)fail('일별 합계와 혜택 상세가 필요해요.');
 const Adata=sources[0].data,Bdata=sources[1].data;
 if(Adata.rows.length===Bdata.rows.length&&Adata.rows.every((row,i)=>row.cells.length===Bdata.rows[i].cells.length&&Array.from(row.cells).every((v,k)=>s(v)===s(Bdata.rows[i].cells[k]))))fail('일별과 상세 자료가 완전히 같아요. 세부 혜택 파일을 확인하세요.');
 const {ledgers,problems,count}=extract(sources);
 if(count)return {problems,count};
 if(ledgers.length===3){const key=r=>[r.d,r.id,r.t,r.a].join('|');const sig=rows=>rows.map(key).sort().join('\n');if(ledgers[1].length&&sig(ledgers[1])===sig(ledgers[2]))fail('상세와 전표 자료가 동일해요. 서로 다른 원본인지 확인하세요.');}
 const [A,B,C]=ledgers,days=new Map(),groups=new Map(),ids=new Map(),shifts=new Map();
 const gkey=r=>[r.d,r.id,r.t].join('|');
 ledgers.forEach((xs,i)=>{for(const r of xs){
    const day=index(days,r.d,()=>({d:r.d,rows:[[],[],[]],groups:[]}));
    day.rows[i].push(r);
    if(i===0)continue;
    const g=index(groups,gkey(r),()=>{const group={d:r.d,id:r.id,t:r.t,rows:[[],[]],notes:[]};day.groups.push(group);return group});
    g.rows[i-1].push(r);
    if(r.id)index(ids,r.id.slice(0,-1),()=>[new Set(),new Set()])[i-1].add(r.id);
 }});
 for(const g of groups.values()){
   const [bs,cs]=g.rows;g.b=bs.length?sum(bs):null;g.c=cs.length?sum(cs):null;
   g.delta=C?(g.c??0)-(g.b??0):null;
   const [ba,ca]=[bag(bs),bag(cs)];
   if(C&&(!bs.length||!cs.length)){
     g.notes.push(bs.length?'상세만':'전표만');
     if(g.id&&g.t)index(shifts,[g.id,g.t,ba.length?ba:ca].join('|'),()=>[[],[]])[bs.length?0:1].push(g);
     const other=ids.get(g.id.slice(0,-1))[bs.length?1:0];
     if([...other].some(s=>s!==g.id&&(s.endsWith('0')||g.id.endsWith('0'))))g.notes.push('끝자리 차이 후보');
   }else if(C&&g.delta)g.notes.push('금액 차이');
   else if(C&&ba.join(',')!==ca.join(','))g.notes.push('분개 구성 차이');
   if(g.id&&g.t&&(repeated(ba)||repeated(ca)))g.notes.push('같은 금액 반복');
 }
 let shiftNo=0;
 for(const [bs,cs] of shifts.values())if(bs.length&&cs.length){
   const id='S'+(++shiftNo),multi=bs.length>1||cs.length>1;
   const peer=(g,side)=>({side,d:g.d,total:side==='상세'?g.b:g.c,rows:g.rows[side==='상세'?0:1].map(r=>({n:r.n,a:r.a}))});
   for(const g of bs){g.notes.push('다른 날 후보');g.shift={id,multi,peers:cs.map(p=>peer(p,'전표'))}}
   for(const g of cs){g.notes.push('다른 날 후보');g.shift={id,multi,peers:bs.map(p=>peer(p,'상세'))}}
 }
 const timeline=[...days.values()].sort((x,y)=>x.d.localeCompare(y.d));
 // Follow report order before any screen sort/filter: equal masked suffixes
 // are not equal orders. Never assign codes by amount, suffix or current page.
 const orders=new Map();
 for(const i of timeline){
   for(const g of i.groups){
     if(g.id&&!orders.has(g.id))orders.set(g.id,'O'+(orders.size+1));
     g.orderCode=orders.get(g.id)||'';
     for(const list of g.rows)for(const row of list)row.orderCode=g.orderCode;
   }
   const [a,b,c]=i.rows;
   i.a=a.length?sum(a):null;i.b=b.length?sum(b):null;i.c=c.length?sum(c):null;
   i.ab=(i.b??0)-(i.a??0);i.bc=C?(i.c??0)-(i.b??0):null;
   i.notes=[];
   if(!a.length)i.notes.push('일별 없음');
   if(!b.length)i.notes.push('상세 없음');
   if(i.ab&&a.length&&b.length)i.notes.push('합계 차이');
   if(C&&!c.length&&b.length)i.notes.push('전표 없음');
   if(C&&i.bc&&c.length)i.notes.push('전표 차이');
   i.offset=C&&i.bc===0&&i.groups.some(g=>g.delta!==0);
   if(i.offset)i.notes.push('상쇄 발견');
   if(i.groups.some(g=>g.notes.length)&&!i.notes.length)i.notes.push('구성 확인');
   i.flag=i.notes.length>0;
   i.warn=i.ab!==0||!!i.bc||!!i.offset;
 }
 return {count:0,days:timeline,totals:ledgers.map(sum),lengths:ledgers.map(a=>a.length),erp:!!C,controls:timeline.filter(i=>i.flag).length,offsets:timeline.filter(i=>i.offset).length,abDays:timeline.filter(i=>i.ab).length,bcDays:timeline.filter(i=>i.bc).length};
}
export function nextStep(g){
 if(g.notes.includes('끝자리 차이 후보'))return '원본의 16자 텍스트 ID를 대조하세요. 자동 복원하지 마세요.';
 if(g.notes.includes('다른 날 후보'))return '다른 날에 같은 번호·항목·금액 구성이 있어요. 전표 날짜 기준을 확인하세요.';
 if(g.notes.includes('분개 구성 차이'))return '합계는 같아요. 순액 한 줄 처리 또는 지급과 회수의 누락을 확인하세요.';
 if(g.notes.includes('상세만')||g.notes.includes('전표만'))return '조회 기간과 항목명, 동일 주문번호 사용 여부를 확인하세요.';
 if(g.notes.includes('금액 차이'))return '할인 취소·적립 회수까지 부호와 금액을 원본에서 확인하세요.';
 if(g.notes.length)return '정상 반복인지 중복 전표인지 원본 행 번호로 비교하세요.';
 return '선택한 열 기준입니다. 입금·세무 검증을 대신하지 않아요.';
}
export function advice(day){
 if(day.a===null||day.b===null)return '자료가 없는 쪽의 기간과 조회 범위를 확인하세요. 0원으로 마감하지 마세요.';
 if(day.ab)return '먼저 일별과 상세의 혜택 범위, 취소·회수 부호, 정산예정일을 확인하세요.';
 if(day.offset)return '전표 합계만 보면 사라지는 차이가 있어요. 아래에서 주문별 부호를 비교하세요.';
 if(day.flag)return '아래에서 주문별 전표 날짜, 반복 입력과 분개 구성을 확인하세요.';
 return '선택한 범위에서 차이를 발견하지 못했어요. 원본 범위가 정확한지 별도로 확인하세요.';
}

