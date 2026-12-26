// GuestClause. No floating point arithmetic for money, weights or comparisons.
export const sample = {
  base:147, budget:17200000,
  venues:[
    {fixed:3880000, min:180, adult:70000, child:35000, low:6, high:13, deposit:1000000, mid:2000000},
    {fixed:4600000, min:185, adult:65000, child:25000, low:5, high:10, deposit:1000000, mid:2000000}
  ],
  groups:[
    {n:30, adults:1, ages:'', p:65},
    {n:6, adults:2, ages:'5, 12', p:70},
    {n:4, adults:2, ages:'7', p:80}
  ]
};
export const LIMITS={guests:600,groups:12, states:45000, work:550000};
function need(ok,msg){if(!ok)throw new Error(msg)}
function natural(x,min,max,label){
  need(Number.isSafeInteger(x)&&x>=min&&x<=max,label+'은(는) '+min+'~'+max+' 정수로 적어 주세요.');
  return x;
}
function agesOf(s,i){
  need(typeof s==='string'&&s.length<=110,i+' 아이 나이를 다시 확인해 주세요.');
  if(!s.trim())return [];
  let a=s.split(/[,，]/).map(r=>r.trim());
  need(a.length<=15&&a.every(r=>/^[0-9]{1,2}$/.test(r)&&Number(r)<=19),
    i+' 아이 나이는 0~19세, 최대 15명을 쉼표로 구분해 적어 주세요. 예: 5, 12');
  return a.map(Number);
}
export function validate(raw) {
  need(raw&&Array.isArray(raw.venues)&&raw.venues.length===2&&Array.isArray(raw.groups),'입력 형식이 맞지 않아요.');
  const base=natural(raw.base,0,600,'확정 대인'), budget=natural(raw.budget,0,1000000000,'예산');
  let people=base;
  const venues=raw.venues.map((q,i)=>{
    const h='AB'[i]+'홀 ';
    need(q&&typeof q==='object',h+'견적을 확인해 주세요.');
    const fixed=natural(q.fixed,0,500000000,h+'고정비'),min=natural(q.min,0,600,h+'보증인원'),
      adult=natural(q.adult,1,1000000,h+'대인 단가'),child=natural(q.child,0,1000000,h+'소인 단가'),
      low=natural(q.low,0,19,h+'소인 시작'), high=natural(q.high,0,19,h+'소인 끝'),
      deposit=natural(q.deposit??0,0,500000000,h+'계약금'),mid=natural(q.mid??0,0,500000000,h+'중도금'),
      extraAdult=(q.extraAdult==null||q.extraAdult==='')?adult:natural(q.extraAdult,0,1000000,h+'보증 초과 대인 단가'),countChild=q.countChild===true;
    need(high>=low,h+'소인 끝 나이가 시작 나이보다 작아요.');
    return {fixed,min,adult,extraAdult,child,low,high,deposit,mid,countChild};
  });
  need(raw.groups.length<=LIMITS.groups,'행은 12개까지만 추가할 수 있어요.');
  const groups=raw.groups.map((g,i)=>{
    const k=(i+1)+'행';
    need(g&&typeof g==='object',k+' 입력이 없어요.');
    const n=natural(g.n,1,600,k+' 묶음 수'), adults=natural(g.adults,0,600,k+' 묶음당 대인'),
      p=natural(g.p,0,100,k+' 참석률'),ages=agesOf(g.ages,k);
    need(adults+ages.length>0,k+'에 인원을 적어 주세요.');
    people+=n*(adults+ages.length);
    return {n,adults,ages:ages.join(', '),p};
  });
  need(people>=1&&people<=LIMITS.guests,'전체 초대 식사 인원은 1~600명으로 맞춰 주세요.');
  return {base,budget,venues,groups};
}
function vector(v,g) {
  const ages=agesOf(g.ages,'');
  return [g.adults+ages.length,...v.flatMap(q=>[
    g.adults+ages.filter(t=>t>q.high).length, ages.filter(t=>q.low<=t&&t<=q.high).length
  ])];
}
function invoice(v,a,c,head) {
  const counted=v.countChild?a+c:a, empty=Math.max(0,v.min-counted), extra=v.extraAdult??v.adult;
  const meal=v.countChild?Math.min(a,v.min)*v.adult+Math.max(0,a-v.min)*extra+c*v.child+empty*v.adult:v.min*v.adult+Math.max(0,a-v.min)*extra+c*v.child;
  return {a,c,free:head-a-c,empty,meal,cost:v.fixed+meal,idle:empty*v.adult,
    allAdult:v.fixed+v.min*v.adult+Math.max(0,head-v.min)*extra};
}
function scene(d,v,count) {
  const totals=d.venues.map((q,i)=>invoice(q,v[2*i+1],v[2*i+2],v[0]));
  const [x,y]=totals;
  return {head:v[0],totals,count,delta:x.cost-y.cost,naive:x.allAdult-y.allAdult};
}
export function quote(input,count) {
  const d=validate(input);
  need(Array.isArray(count)&&count.length===d.groups.length,'시나리오 행 수가 달라요.');
  const v=[d.base,d.base,0,d.base,0];
  d.groups.forEach((g,i)=>{
    const n=natural(count[i],0,g.n,(i+1)+'행 참석 묶음');
    vector(d.venues,g).forEach((a,k)=>v[k]+=n*a);
  });
  return scene(d,v,count);
}
function binomial(n,p) {
  if(!p)return [[0,1n]];
  if(p===100)return [[n,1n]];
  const q=BigInt(100-p);
  let weight=q**BigInt(n),r=[];
  for(let i=0;i<=n;i++){
    r.push([i,weight]);
    if(i<n)weight=weight*BigInt(n-i)*BigInt(p)/(BigInt(i+1)*q);
  }
  return r;
}
function round(x,y){return Number((x+y/2n)/y)}
export function analyze(input) {
  const d=validate(input);
  // Sorted by support size so a large cohort is not duplicated by small fixed groups.
  const rows=d.groups.map((g,i)=>({i,vec:vector(d.venues,g),ways:binomial(g.n,g.p)}))
    .sort((x,y)=>x.ways.length-y.ways.length);
  const b=d.base;
  let map=new Map([['',{v:[b,b,0,b,0],w:1n,cnt:d.groups.map(()=>0)}]]);
  let work=0,denom=1n;
  for(const r of rows) {
    work+=map.size*r.ways.length;
    const msg='참석 조합이 너무 많아요. 회신이 끝난 행의 참석률을 0%나 100%로 바꾸거나, 같은 구성의 행을 합쳐 주세요. 임의 추정은 하지 않았어요.';
    need(work<=LIMITS.work,msg);
    const next=new Map();
    for(const state of map.values())for(const [n,k] of r.ways){
      const v=r.vec.map((v,j)=>state.v[j]+n*v),key=v.join('/');
      const existing=next.get(key);
      if(existing) existing.w+=state.w*k;
      else {
        const cnt=state.cnt.slice();cnt[r.i]=n;
        next.set(key,{v,w:state.w*k,cnt});
        need(next.size<=LIMITS.states,msg);
      }
    }
    map=next;
    denom*=r.ways.reduce((s,p)=>s+p[1],0n);
  }
  const stats=d.venues.map(()=>({total:0n,idle:0n,excess:0n,over:0n,prices:new Map()}));
  const win=[0n,0n,0n],examples={};
  let changed=0n,reverse=0n,sum=0n;
  const keep=(key,c,w)=>{if(!examples[key]||w>examples[key].mass) examples[key]={...c,mass:w}};
  for(const {v,w,cnt} of map.values()) {
    const c=scene(d,v,cnt),ix=Math.sign(c.delta)+1;
    sum+=w;win[ix]+=w; keep(['a','tie','b'][ix],c,w);keep('mode',c,w);
    if(Math.sign(c.naive)!==Math.sign(c.delta))changed+=w;
    if(Math.sign(c.naive)*Math.sign(c.delta)<0){reverse+=w;keep('reverse',c,w)}
    c.totals.forEach((z,i)=>{
      const s=stats[i];
      s.total+=BigInt(z.cost)*w;
      s.idle+=BigInt(z.idle)*w;
      if(z.cost>d.budget)s.over+=w;
      s.excess+=BigInt(Math.max(0,z.cost-c.totals[1-i].cost))*w;
      s.prices.set(z.cost,(s.prices.get(z.cost)||0n)+w);
    });
  }
  need(sum===denom,'전체 확률이 100%가 아닙니다. 결과를 표시하지 않아요.');
  // Tenths of a percent, retaining sub-0.05% tails in presentation.
  const pct=x=>!x?'0%':x===denom?'100%':round(1000n*x,denom)===0?'<0.1%':
    round(1000n*x,denom)===1000?'>99.9%':(round(1000n*x,denom)/10)+'%';
  const halls=stats.map(s=>{
    const sorted=[...s.prices].sort((x,y)=>x[0]-y[0]);
    const quantile=k=>{let acc=0n;for(const [price,w] of sorted){acc+=w;if(acc*100n>=denom*BigInt(k))return price;}};
    return {mean:round(s.total,denom),idle:round(s.idle,denom),excess:round(s.excess,denom),
      over:d.budget?pct(s.over):null,p10:quantile(10),p90:quantile(90)};
  });
  for(const ex of Object.values(examples)){ex.share=pct(ex.mass);delete ex.mass}
  return {halls,win:win.map(pct),winBar:win.map(x=>round(10000n*x,denom)/100),
    changed:pct(changed),reverse:pct(reverse),examples,states:map.size,work};
}
export function ledger(input,res,count,demo=false) {
  const d=validate(input),c=quote(d,count);
  const lines=[
    ['두 홀 견적실',demo?'가상 예시':'입력 가정에 따른 비교','계약 금액 아님'],
    ['확정 대인',d.base,'예산(0=미사용)',d.budget],
    ['행','묶음 수','묶음당 대인','아이 나이','참석률(%)','선택한 참석 묶음'],
    ...d.groups.map((g,i)=>[i+1,g.n,g.adults,g.ages?'나이 '+g.ages:'없음',g.p,count[i]]),
    ['홀','고정비','보증','대인 단가','보증 초과 대인 단가','소인 단가','소인 시작','소인 끝','기대 총액','P10','P90','예산 초과','보증 미달 기대 비용','상대보다 비싼 부분의 기댓값'],
    ...d.venues.map((q,i)=>['AB'[i],q.fixed,q.min,q.adult,q.extraAdult,q.child,q.low,q.high,
      ...['mean','p10','p90','over','idle','excess'].map(t=>res.halls[i][t]??'미사용')]),
    ['A 저렴','동일','B 저렴','전원 대인 대비 순위 변동','반대 홀 우위'],
    [...res.win,res.changed,res.reverse],
    ['선택한 상황','실제 대인','소인','무료','미달 대인','총액','전원 대인 가정'],
    ...c.totals.map((x,i)=>['AB'[i],x.a,x.c,x.free,x.empty,x.cost,x.allAdult]),
    ['적용 범위','대인 보증·보증 초과 대인 별도 단가(미입력 시 대인 단가)·소인 별도·양가 합산·세금과 봉사료 포함 입력','실제 계약 확인 필요']
  ];
  return '\uFEFF'+lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}

