// Quantities are whole grams. Yield is represented in tenths of a percentage point.
export const sample=()=>({
  batches:4, risk:2, aim:'orders',
  lots:[
    {name:'브라질',green:4500,keep:500,ready:120,readyKeep:0,load:1800,yield:84},
    {name:'콜롬비아',green:3900,keep:300,ready:150,readyKeep:0,load:1550,yield:84.5},
    {name:'에티오피아',green:2300,keep:300,ready:100,readyKeep:0,load:1300,yield:86}
  ],
  orders:[
    {name:'매장 A · 하우스',grams:2000,margin:100000,lock:true,ratios:[70,30,0]},
    {name:'매장 B · 클래식',grams:1400,margin:100000,lock:false,ratios:[50,50,0]},
    {name:'온라인 · 봄',grams:900,margin:100000,lock:false,ratios:[0,40,60]},
    {name:'사무실 · 에티오피아',grams:1200,margin:100000,lock:false,ratios:[0,0,100]},
    {name:'정기 · 브라질',grams:1700,margin:100000,lock:false,ratios:[100,0,0]}
  ]
})
function must(ok,msg){if(!ok)throw new Error(msg)}
function numeric(v,key,lo=0,hi=1000000,dec=false){
  const s=typeof v==='string'||typeof v==='number'?String(v).trim():''
  must((dec?/^\d+(?:\.\d)?$/:/^\d+$/).test(s)&&+s>=lo&&+s<=hi,
    key+'은(는) '+lo+'~'+hi+(dec?' 사이 숫자(소수 한 자리까지)':' 사이 정수')+'로 입력해 주세요.')
  return +s
}
function namer(){
  const seen=new Set()
  return(name,k)=>{
    must(typeof name==='string'&&name.trim()&&name.trim().length<=28&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(name),k+' 이름을 1~28자로 적어 주세요.')
    const clean=name.replace(/\p{Cf}/gu,'').trim().normalize('NFC')
    must(clean,k+' 이름이 보이지 않아요. 다시 적어 주세요.')
    must(!seen.has(clean),k+' 이름이 겹쳐요. 서로 다른 이름을 써 주세요.')
    seen.add(clean);return clean
  }
}
export function validate(d){
  must(d&&['orders','grams','margin'].includes(d.aim),'목표를 선택해 주세요.')
  const batches=numeric(d.batches,'남은 배치',0,200)
  const risk=numeric(d.risk,'수율 하락',0,15,true)
  must(Array.isArray(d.lots)&&d.lots.length>0&&d.lots.length<=6,'원두는 1~6종이어야 해요.')
  must(Array.isArray(d.orders)&&d.orders.length>0&&d.orders.length<=16,'주문은 1~16건이어야 해요.')
  const lotName=namer(), orderName=namer()
  const lots=d.lots.map((l,i)=>{
    const tag='원두 '+(i+1)
    must(l&&typeof l==='object',tag+' 형식을 확인해 주세요.')
    const name=lotName(l.name,tag)
    const green=numeric(l.green,name+' 생두'),keep=numeric(l.keep,name+' 보호량')
    must(keep<=green,name+' 보호량이 현재 생두보다 많아요.')
    const load=numeric(l.load,name+' 투입량',10,200000),ready=numeric(l.ready,name+' 볶은 재고'),readyKeep=numeric(l.readyKeep??0,name+' 볶은 재고 보호량')
    must(readyKeep<=ready,name+' 볶은 재고 보호량이 총 볶은 재고보다 많아요.')
    const y=numeric(l.yield,name+' 수율',25,100,true)
    const minutes=l.minutes===''||l.minutes==null?null:numeric(l.minutes,name+' 배치당 시간',1,1440)
    return {name,green,keep,ready,readyKeep,load,yield:y,minutes}
  })
  const orders=d.orders.map((o,i)=>{
    const tag='주문 '+(i+1)
    must(o&&typeof o.lock==='boolean'&&Array.isArray(o.ratios)&&o.ratios.length===lots.length,tag+' 배합 열 또는 필수 표시를 확인해 주세요.')
    const name=orderName(o.name,tag),grams=numeric(o.grams,name+' 납품량',1,1000000)
    const ratios=o.ratios.map((v,k)=>numeric(v,name+' / '+lots[k].name+' 배합률',0,100))
    const sum=ratios.reduce((a,b)=>a+b,0)
    must(sum===100,name+' 배합 합계가 '+sum+'%예요. 100%로 맞춰 주세요.')
    const shares=split(grams,ratios)
    must(ratios.every((v,k)=>!v||shares[k]),name+'에서 1g 미만 배합이 0g이 돼요. 계량 단위를 확인해 주세요.')
    const margin=o.margin===''||o.margin==null?(d.aim==='margin'?(()=>{throw new Error(name+' 공헌이익을 입력해 주세요. 공헌이익 우선에서는 빈칸을 0원으로 보지 않아요.')})():null):(/^-?\d+$/.test(String(o.margin).trim())&&Math.abs(+o.margin)<=100000000?+o.margin:(()=>{throw new Error(name+' 공헌이익은 -100000000~100000000 사이 정수로 입력해 주세요.')})())
    return {name,grams,margin,lock:o.lock,ratios}
  })
  const workMinutes=d.workMinutes===''||d.workMinutes==null?null:numeric(d.workMinutes,'남은 작업시간',0,10080)
  if(workMinutes!=null)lots.forEach(l=>must(l.minutes!=null,l.name+' 배치당 시간을 입력해 주세요.'))
  return {batches,risk,aim:d.aim,workMinutes,lots,orders}
}
export function split(grams,ratios){
  const out=ratios.map(v=>Math.floor(grams*v/100))
  const left=grams-out.reduce((a,b)=>a+b)
  const rank=ratios.map((v,i)=>[i,(grams*v)%100]).sort((a,b)=>b[1]-a[1]||a[0]-b[0])
  for(let i=0;i<left;i++)out[rank[i][0]]++
  return out
}
export const has=(mask,i)=>!!(mask&(1<<i))
function carryFree(l,n,per,need){return l.ready-l.readyKeep+n*per-need}
function solve(d,drop){
  const {batches,lots,orders,aim,workMinutes}=d
  const y=lots.map(l=>Math.floor(l.load*(Math.round(10*l.yield)-Math.round(10*drop))/1000))
  const max=lots.map((l,i)=>l.ready-l.readyKeep+Math.floor((l.green-l.keep)/l.load)*y[i])
  const mix=orders.map(o=>split(o.grams,o.ratios))
  const required=orders.reduce((mask,o,i)=>o.lock?mask|(1<<i):mask,0)
  const allMask=(1<<orders.length)-1
  function ledger(mask){
    let count=0,grams=0,runs=0,extra=0,gap=0,margin=0,minutes=0,minutesKnown=true
    const rows=lots.map((l,i)=>{
      const need=mix.reduce((n,a,j)=>n+(has(mask,j)?a[i]:0),0)
      const free=l.ready-l.readyKeep,rest=Math.max(0,need-free),n=Math.ceil(rest/y[i]),use=n*l.load
      const shortage=Math.max(0,use+l.keep-l.green)
      gap+=shortage;runs+=n;extra+=n*y[i]-rest;if(n>0&&l.minutes==null)minutesKnown=false;minutes+=n*(l.minutes||0)
      return {need,per:y[i],n,use,shortage,made:n*y[i],existing:Math.min(free,need),carry:l.ready+n*y[i]-need,readyKeep:l.readyKeep,free:carryFree(l,n,y[i],need),fresh:n*y[i]-rest}
    })
    orders.forEach((o,j)=>{if(has(mask,j)){count++;grams+=o.grams;margin+=o.margin??0}})
    return {mask,count,grams,margin,runs,extra,gap,rows,minutes,minutesKnown,over:Math.max(0,runs-batches),overTime:workMinutes==null?0:Math.max(0,minutes-workMinutes),ok:runs<=batches&&!gap&&(workMinutes==null||minutes<=workMinutes)}
  }
  // Equal business scores prefer the earliest row at the first differing bit.
  function better(a,b){
    if(!b)return true
    const q=aim==='orders'?a.count-b.count||a.grams-b.grams:aim==='margin'?(a.margin-b.margin||a.count-b.count||a.grams-b.grams):a.grams-b.grams||a.count-b.count
    const by=q||b.runs-a.runs||b.extra-a.extra
    if(by)return by>0
    const diff=a.mask^b.mask
    return !!(a.mask&diff&-diff)
  }
  const mustPlan=ledger(required),all=ledger(allMask),musts=orders.map(()=>null)
  let rec=null,feasible=0,checked=0
  const need=lots.map(()=>0)
  // Every feasible subset is visited once; prune only monotone failures.
  function visit(i,mask,count,grams,margin=0){
    if(i===orders.length){
      checked++
      let runs=0,extra=0,minutes=0
      for(let k=0;k<lots.length;k++){
        const rest=Math.max(0,need[k]-(lots[k].ready-lots[k].readyKeep)),n=Math.ceil(rest/y[k])
        runs+=n;minutes+=n*(lots[k].minutes||0)
        if(runs>batches||(workMinutes!=null&&minutes>workMinutes))return
        extra+=n*y[k]-rest
      }
      const cand={mask,count,grams,margin,runs,extra}
      feasible++
      if(better(cand,rec))rec=cand
      for(let k=0;k<orders.length;k++)if(has(mask,k)&&better(cand,musts[k]))musts[k]=cand
      return
    }
    const o=orders[i]
    if(!o.lock)visit(i+1,mask,count,grams,margin)
    let ok=true
    for(let k=0;k<need.length;k++){need[k]+=mix[i][k];if(need[k]>max[k])ok=false}
    if(ok)visit(i+1,mask|(1<<i),count+1,grams+o.grams,margin+(o.margin??0))
    for(let k=0;k<need.length;k++)need[k]-=mix[i][k]
  }
  if(mustPlan.ok)visit(0,0,0,0)
  const best=rec?ledger(rec.mask):null
  const choices=orders.map((o,i)=>{
    const force=musts[i]?ledger(musts[i].mask):null
    const append=ledger((best?.mask??required)|(1<<i))
    return {force,append,min:ledger(required|(1<<i))}
  })
  return {best,choices,mustPlan,all,drop,feasible,checked,mix}
}
export function plan(raw){
  const data=validate(raw)
  const base=solve(data,0),stress=data.risk?solve(data,data.risk):base
  const atRisk=base.best?.mask
  const held=atRisk===undefined?null:solve({...data,orders:data.orders.map((o,i)=>({...o,lock:has(atRisk,i)}))},data.risk).mustPlan
  return {data,base,stress,held}
}
export function csv(report,mode){
  const r=report[mode],p=r.best,d=report.data
  must(!!p,'필수 주문이 불가능해 작업표를 만들지 않았어요.')
  const rows=[['로스트리저브','계획 수율 하락(%p)',r.drop,'납품량(g)',p.grams,'예상 공헌이익 합계(원)',p.margin,'사용 배치',p.runs,'남은 배치',d.batches-p.runs,'사용 시간(분)',p.minutesKnown===false?'미확인':p.minutes,'남은 작업시간(분)',d.workMinutes==null?'미사용':d.workMinutes-p.minutes,'시간 초과(분)',d.workMinutes==null?'미사용':p.overTime],
  ['원두','필요(g)','볶은 재고 사용(g)','배치 수','투입(g/회)','예상 산출(g/회)','총 생두(g)','잔여 생두(보호분 포함 g)','잔여 원두(g)','보호 볶은 재고(g)','자유 잔여(g)'],
  ...d.lots.map((l,i)=>{const x=p.rows[i];return[l.name,x.need,x.existing,x.n,l.load,x.per,x.use,l.green-x.use,x.carry,x.readyKeep,x.free]}),
  [],['출고 상태','주문','필수','요청(g)','예상 공헌이익(원)',...d.lots.map(l=>l.name+'(g)')],
  ...d.orders.map((o,i)=>[has(p.mask,i)?'배정':'보류',o.name,o.lock?'예':'',o.grams,o.margin??'미입력',...r.mix[i].map(x=>has(p.mask,i)?x:0)])]
  return '\ufeff'+rows.map(row=>row.map(v=>typeof v==='number'?v:'"'+(/^[\s\u200b]*[=@+\-＝＠＋－]/u.test(v)?"'":"")+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
