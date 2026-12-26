// ParcelFork | Local, deterministic, integer-won comparison of TWO user-supplied tariffs.
// A qualification mask is the only information that can affect a future month.
export const HEADER='월,묶음,수량,세변합cm,무게kg,지역,유형,지정';
export const RATES='최대cm,최대kg,기본원,충족원';
const fail=s=>{throw Error(s)};
const val=(x,n)=>typeof x==='string' ? x.trim() : fail(n+' 입력이 필요해요.');
function numeric(raw,label,lo,hi,places=0){
  const str=val(raw,label), p=str.split('.');
  if(!/^\d{1,9}(?:\.\d+)?$/.test(str)||(p[1]||'').length>places)fail(label+' 숫자를 확인하세요. 쉼표나 단위 없이 '+(places?'소수 '+places+'자리까지':'정수로')+' 입력하세요.');
  const num=Number(p[0]+(p[1]||'').padEnd(places,'0'));
  if(num<lo||num>hi)fail(label+' 허용 범위: '+lo/10**places+' ~ '+hi/10**places);
  return num
}
const pick=(v,list,n)=>list.includes(v)?v:fail(n+': '+list.join(' / ')+' 중 하나를 선택하세요.');
function period(v,n){
  const s=val(v,n);
  if(!/^(?:19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(s))fail(n+'은 2027-01 같은 연-월로 적어주세요.');
  return Number(s.slice(0,4))*12+Number(s.slice(5))-1
}
function lines(raw,header,limit,name,visit){
  if(typeof raw!=='string'||raw.length>160000)fail(name+' 입력을 확인하세요 (16만 자 이하).');
  let count=0,sep;
  raw.replace(/^\uFEFF/,'').split(/\r\n?|\n/).forEach((line,i)=>{
    if(!line.trim())return;
    sep??=line.includes('\t')?'\t':',';
    const c=line.split(sep).map(x=>x.trim());
    if(!count&&c.join(',')===header)return;
    const label=name+' '+(i+1)+'행';
    if(c.length!==header.split(',').length)fail(label+' 열 수가 달라요. '+header+' 순으로 쉼표나 탭 한 방식만 사용하세요.');
    if(++count>limit)fail(name+'은 최대 '+limit+'행이에요.');
    visit(c,label,i+1)
  });
  if(!count)fail(name+' 데이터가 비었어요.')
}
export function parse(d){
  if(!d||!Array.isArray(d.cards)||d.cards.length!==2||typeof d.split!=='boolean') fail('계약 A·B와 분할 조건이 필요해요.');
  const months=new Map(),keys=new Set();
  let sum=0;
  lines(d.loads,HEADER,1000,'물량표',([month,id,count,size,weight,zone,kind,lock],n,line)=>{
    const m=period(month,n+' 월');
    if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 _.-]{0,29}$/.test(id))fail(n+' 묶음명은 한글·영문·숫자로 시작하고 공백 . _ - 만 추가로 허용해요 (30자 이내).');
    const key=month+'|'+id;
    if(keys.has(key))fail(n+' 같은 달 묶음명이 중복돼요: '+id);
    keys.add(key);
    const qty=numeric(count,n+' 수량',0,100000);
    const cm10=numeric(size,n+' 세변합(cm)',1,10000,1);
    const g=numeric(weight,n+' 무게(kg)',1,500000,3);
    pick(zone,['일반','제주','도서'],n+' 지역');pick(kind,['발송','회수'],n+' 유형');pick(lock,['자유','A','B'],n+' 지정');
    if(!months.has(m))months.set(m,{month,rows:[]});
    if(qty)months.get(m).rows.push({month,id,qty,cm10,g,zone,kind,lock,line});
    sum+=qty
  });
  if(sum===0||sum>10000000)fail('전체 물량은 1~1,000만 건이어야 해요.');
  const idx=[...months.keys()].sort((a,b)=>a-b);
  if(idx.length>24||idx.at(-1)-idx[0]+1!==idx.length)fail('최대 24개월을 연속으로 적어주세요. 쉬는 달은 규격을 채우고 수량만 0으로 입력하세요.');
  const cards=d.cards.map((card,i)=>{
    const tag='AB'[i];if(!card)fail('계약 '+tag+'가 없어요.');
    const n=tag+' 계약 ';
    const basis=pick(card.basis,['전월','당월'],n+'기준'),tax=pick(card.tax,['포함','별도'],n+'부가세');
    const start=period(card.start,n+'시작월'),end=period(card.end,n+'종료월');
    if(start>idx[0]||end<idx.at(-1))fail(n+'유효기간에 물량표 전체가 포함되어야 해요. 만료되거나 누락된 달을 확인하세요.');
    const money=(x,name,h=1000000)=>numeric(card[x],n+name,0,h);
    const min=money('min','할인 문턱',10000000),prev=(basis==='당월'||min===0)&&card.prev===''?0:money('prev','직전 월 발송',10000000);
    const cap=card.cap===undefined||card.cap===''?null:money('cap','월 최대 발송',10000000);if(cap===0)fail(n+'월 최대 발송은 0이면 발송 불가예요. 빈칸으로 두세요.');const fixed=money('fixed','월 고정비',100000000),switchFee=card.switch===undefined||card.switch===''?0:money('switch','일회성 전환비',100000000),jeju=money('jeju','제주 가산'),island=money('island','도서 가산'),back=money('back','회수 가산');
    const rates=[];
    lines(card.rates,RATES,15,n+'단가표',([cm,kg,base,discount],label)=>{
      const mm=numeric(cm,label+' 최대cm',1,10000,1),g=numeric(kg,label+' 최대kg',1,500000,3);
      const b=numeric(base,label+' 기본원',1,1000000),q=numeric(discount,label+' 충족원',1,1000000);
      const last=rates.at(-1);
      if(last&&(mm<last.mm||g<last.g||(mm===last.mm&&g===last.g)))fail(label+' 규격 한도는 중복 없이 작은 순서로, 두 기준 모두 이전 값 이상이어야 해요.');
      if(q>b)fail(label+' 충족 운임이 기본 운임보다 높아요. 할증형 계약은 지원하지 않아요.');
      rates.push({mm,g,b,q})
    });
    return {tag,basis,tax,min,prev,cap,fixed,switchFee,switchKnown:card.switch!==undefined&&card.switch!=='',jeju,island,back,rates,start,end}
  });
  if(cards[0].tax!==cards[1].tax)fail('부가세 포함/별도가 달라요. 두 견적의 기준을 통일하세요.');
  if(d.checked!==true)fail('견적 유효기간과 가산·고정비, 적용 방식을 확인해 주세요. 모르는 금액을 0으로 두지 마세요.');
  return {months:idx.map(k=>months.get(k)),cards,split:d.split}
}
function price(row,card,on){
  if(row.lock!=='자유'&&row.lock!==card.tag)return null;
  const k=card.rates.findIndex(r=>row.cm10<=r.mm&&row.g<=r.g);
  if(k<0)return null;
  const rate=card.rates[k],base=on?rate.q:rate.b,zone=row.zone==='제주'?card.jeju:row.zone==='도서'?card.island:0,back=row.kind==='회수'?card.back:0;
  return {unit:base+zone+back,k:k+1,base,zone,back}
}
function stage(month,cards,mode,prev,next){
  const enabled=cards.map(c=>mode.includes(c.tag));
  const qualified=cards.map((c,i)=>enabled[i]&&!!((c.basis==='전월'?prev:next)&(1<<i)));
  const lines=month.rows.map(row=>{
    const [a,b]=cards.map((c,i)=>enabled[i]?price(row,c,qualified[i]):null);
    return {row,a,b,x:b?0:row.qty}
  });
  const flexible=[]; let total=0,forced=0,capacity=0;
  for(const line of lines){
    const {a,b,row}=line;
    if(!a&&!b)return null;
    if(row.kind==='회수'){
      if(a&&b&&a.unit<=b.unit)line.x=row.qty;
      continue
    }
    total+=row.qty;
    forced+=line.x;
    if(a&&b){flexible.push(line);capacity+=row.qty}
  }
  let lo=forced,hi=forced+capacity;
  // x is counted A outbound volume. B uses total-x. Equality qualifies.
  if(cards[0].cap!==null)hi=Math.min(hi,cards[0].cap);if(cards[1].cap!==null)lo=Math.max(lo,total-cards[1].cap);
  if(next&1)lo=Math.max(lo,cards[0].min);else hi=Math.min(hi,cards[0].min-1);
  if(next&2)hi=Math.min(hi,total-cards[1].min);else lo=Math.max(lo,total-cards[1].min+1);
  if(lo>hi)return null;
  flexible.sort((p,q)=>(p.a.unit-p.b.unit)-(q.a.unit-q.b.unit)||p.row.line-q.row.line);
  let x=forced;
  for(const line of flexible){
    line.x=Math.min(line.row.qty,(line.a.unit<=line.b.unit?hi:lo)-x);
    if(line.x<0)line.x=0;
    x+=line.x
  }
  const side=cards.map((c,i)=>({fixed:enabled[i]?c.fixed:0,enabled:enabled[i],qualified:qualified[i],out:i===0?x:total-x,returns:0,base:0,zone:0,back:0}));
  for(const line of lines)for(let i=0;i<2;i++){
    const count=i===0?line.x:line.row.qty-line.x,p=i===0?line.a:line.b;
    if(!count)continue;
    const s=side[i];s.base+=p.base*count;s.zone+=p.zone*count;s.back+=p.back*count;
    if(line.row.kind==='회수')s.returns+=count
  }
  side.forEach(s=>s.cost=s.fixed+s.base+s.zone+s.back);
  return {month:month.month,lines,side,prev,next,cost:side[0].cost+side[1].cost}
}
export function solve(data,mode,greedy=false){
  const {months,cards}=data;
  const seed=Number(cards[0].prev>=cards[0].min)+2*Number(cards[1].prev>=cards[1].min);
  let states=new Map([[seed,{cost:0,path:[]}]]);
  let visited=0;
  let firstMonth=true;
  for(const month of months){
    const result=new Map();
    for(const [from,prior] of states)for(let to=0;to<4;to++){
      const plan=stage(month,cards,mode,from,to);
      if(!plan)continue;
      visited++;
      const switchCost=firstMonth?cards.reduce((t,c)=>t+(mode.includes(c.tag)?c.switchFee:0),0):0;
      if(firstMonth)plan.switchCost=switchCost;
      const cost=prior.cost+plan.cost+switchCost;
      if(!result.has(to)||cost<result.get(to).cost)result.set(to,{cost,path:prior.path.concat(plan)})
    }
    if(!result.size){
      const invalid=month.rows.filter(r=>!cards.some(c=>mode.includes(c.tag)&&price(r,c,false))).map(r=>r.id);
      return {mode,cost:null,reason:month.month+' '+(invalid.length?invalid.slice(0,3).join(', ')+(invalid.length>3?' 외 '+(invalid.length-3)+'건':'')+' · 지정 또는 규격 불가':'월 최대 발송 한도 초과로 전체 배정 불가')}
    }
    states=greedy?new Map([[...result.entries()].sort((a,b)=>a[1].cost-b[1].cost)[0]]):result;
    firstMonth=false
  }
  return {mode,visited,...[...states.values()].sort((a,b)=>a.cost-b.cost)[0]}
}
export function compare(data){
  const options=(data.split?['A','B','AB']:['A','B']).map(m=>solve(data,m));
  const valid=options.filter(o=>o.cost!==null).sort((a,b)=>a.cost-b.cost);
  const short=data.split?solve(data,'AB',true):null;
  return {options,best:valid[0]||null,ties:valid.filter(o=>o.cost===valid[0].cost).map(o=>o.mode),short}
}
export function scenario(data,kind){
  if(!['low','high','cm','weight'].includes(kind))fail('알 수 없는 가정');
  const months=data.months.map(m=>({...m,rows:m.rows.map(r=>({...r,
    qty:kind==='low'?Math.round(r.qty*.8):kind==='high'?Math.round(r.qty*1.2):r.qty,
    cm10:r.cm10+(kind==='cm'?10:0),g:r.g+(kind==='weight'?100:0)
  })).filter(r=>r.qty)}));
  return {...data,months}
}
function csv(rows){
  return '\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n'
}
export function exportLines(data,plan){
  const rows=[['월','비교안','부가세','원본행','묶음','세변합cm','중량kg','유형','지역','지정','계약','단계','충족단가적용','배정건','기본단가','지역가산','회수가산','건당원','소계원(고정비제외)']];
  for(const step of plan.path)for(const l of step.lines)for(let i=0;i<2;i++){
    const r=l.row,n=i?r.qty-l.x:l.x,p=i?l.b:l.a;
    if(n)rows.push([step.month,plan.mode,data.cards[i].tax,r.line,r.id,r.cm10/10,r.g/1000,r.kind,r.zone,r.lock,'AB'[i],p.k,step.side[i].qualified?'예':'아니오',n,p.base,p.zone,p.back,p.unit,n*p.unit])
  }
  return csv(rows)
}
export function exportSummary(data,plan){
  const rows=[['월','비교안','부가세','계약','기준','기준발송건','문턱','충족운임','발송건','회수건','규격운임','지역가산','회수가산','월고정비','일회성전환비','합계원']];
  plan.path.forEach((step,k)=>step.side.forEach((s,i)=>{
    if(!s.enabled)return;const c=data.cards[i];
    const count=c.basis==='당월'?s.out:k?plan.path[k-1].side[i].out:c.prev;
    rows.push([step.month,plan.mode,c.tax,c.tag,c.basis,count,c.min,s.qualified?'예':'아니오',s.out,s.returns,s.base,s.zone,s.back,s.fixed,k===0?(c.switchKnown?c.switchFee:'미포함'):0,s.cost+(k===0&&c.switchKnown?c.switchFee:0)])
  }));return csv(rows)
}

