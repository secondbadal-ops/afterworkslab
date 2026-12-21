import {timeOf,read,indexWav,encode} from './wav.js'
// ITU-R BS.1770-5, Annex 1 tables 1/2 at 48 kHz; pole-matched forms at 44.1 kHz.
// Return b0, b1, b2, a1, a2 for each stage.
export function coefs(r){
  if(r===48000)return [[1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,0.73248077421585],[1,-2,1,-1.99004745483398,0.99007225036621]]
  if(r!==44100)throw Error('Unsupported rate.')
  const k=Math.tan(Math.PI*1681.974450955533/r), v=10**(3.999843853973347/20), b=v**0.4996667741545416, x=k/0.7071752369554196, d=1+x+k*k
  const t=Math.tan(Math.PI*38.13547087602444/r), y=t/0.5003270373238773, a=1+y+t*t
  return [[(v+b*x+k*k)/d,2*(k*k-v)/d,(v-b*x+k*k)/d,2*(k*k-1)/d,(1-x+k*k)/d],[1,-2,1,2*(t*t-1)/a,(1-y+t*t)/a]]
}
export function energy(data,rate){
  const [[b,c,d,e,f],[g,h,j,k,l]]=coefs(rate)
  const hop=rate/10,len=data[0].length
  const bins=new Float64Array(Math.floor(len/hop))
  let peak=0
  for(const xs of data){
    let q1=0,q2=0,s1=0,s2=0, en=0, next=hop,index=0
    for(let i=0;i<len;i++){
      const x=xs[i],z=b*x+q1; q1=c*x-e*z+q2;q2=d*x-f*z
      const a=g*z+s1;s1=h*z-k*a+s2;s2=j*z-l*a
      en+=a*a;peak=Math.max(peak,Math.abs(x))
      if(i+1===next){bins[index++]+=en/hop;next+=hop;en=0}
    }
  }
  const blocks=new Float64Array(Math.max(0,bins.length-3))
  for(let i=0;i<blocks.length;i++)blocks[i]=(bins[i]+bins[i+1]+bins[i+2]+bins[i+3])/4
  return {blocks,peak:peak>0?20*Math.log10(peak):null}
}
// Recompute the absolute gate at every gain; LUFS is not globally affine near the noise floor.
export function lufs(blocks,db=0){
  const cutoff=10**((-70+.691-db)/10)
  let n=0,sum=0
  for(let i=0;i<blocks.length;i++)if(blocks[i]>cutoff){sum+=blocks[i];n++}
  if(!n)return null
  const gate=Math.max(cutoff,sum/n/10)
  n=0;sum=0
  for(let i=0;i<blocks.length;i++)if(blocks[i]>gate){sum+=blocks[i];n++}
  return n?-.691+10*Math.log10(sum/n)+db:null
}
export function describe(pcm,r){
  const {blocks,peak}=energy(pcm,r)
  return {blocks,peak,head:energy(pcm.map(t=>t.subarray(0,3*r)),r).blocks,tail:energy(pcm.map(t=>t.subarray(-3*r)),r).blocks}
}
export function levels(spot,gain){
  return {head:lufs(spot.head,gain),tail:lufs(spot.tail,gain),whole:lufs(spot.blocks,gain),peak:spot.peak===null?null:spot.peak+gain}
}
const delta=(x,y)=>x===null || y===null?null:x-y
export function compare(cues,ad,options){
  const rows=cues.map(({ms,before,after})=>{
    const into=delta(ad.head,before),out=delta(after,ad.tail)
    const worst=into===null||out===null?null:Math.max(Math.abs(into),Math.abs(out))
    return {ms,before,after,into,out,worst,fits:worst!==null&&worst<=options.limit+1e-10}
  })
  return {rows,fit:rows.filter(v=>v.fits).length,worst:Math.max(0,...rows.map(v=>v.worst||0)),ad}
}
function valid(ad,{ceiling,target}){
  return ad.head!==null&&ad.tail!==null&&ad.whole!==null&&ad.peak!==null&&ad.peak<=ceiling+1e-10&&(target===null || Math.abs(ad.whole-target)<=1+1e-10)
}
// Minimum number of trims covering all individually feasible cues on this exact grid.
// The lookup sets one uncovered bit at a time; at most 2^12 states.
export function split(groups,cues){
  const cover=Array.from(new Set(groups.filter(Boolean))).sort((a,b)=>bits(b)-bits(a)||a-b)
  const needed=cover.reduce((a,b)=>a|b,0)
  const memo=new Map([[0,[]]])
  function solve(rest){
    if(memo.has(rest))return memo.get(rest)
    let best
    const first=rest&-rest
    for(const mask of cover){
      if(!(mask&first))continue
      const pick=mask&rest, tail=solve(rest&~mask)
      if(!best||tail.length+1<best.length)best=[pick,...tail]
      if(best.length===1)break
    }
    memo.set(rest,best)
    return best
  }
  const list=mask=>cues.filter((_,i)=>mask&(1<<i)).map(c=>c.ms)
  return {groups:solve(needed).map(list),manual:list(~needed)}
}
function bits(n){let s=0;while(n){s++;n&=n-1}return s}
export function plan(cues,source,options){
  const {ceiling,target,limit}=options
  if(!cues.length || !(Number.isFinite(ceiling)&&ceiling>=-6&&ceiling<=-1) || !(Number.isFinite(limit)&&limit>=.5&&limit<=6) || !(target===null||Number.isFinite(target)&&target>=-32&&target<=-10))throw Error('Check limits: 0.5–6 LU, −6 to −1 dBFS, target off or −32 to −10 LUFS.')
  const original=compare(cues,levels(source,0),options)
  if([source.peak,original.ad.head,original.ad.tail,original.ad.whole].includes(null))throw Error('The spot or a 3-second edge is below the gate. Check silence or trim it first.')
  let best=null, tried=0; const masks=[]
  for(let n=-180;n<=120;n++){
    const gain=n/10, ad=levels(source,gain)
    if(!valid(ad,options))continue
    const row=compare(cues,ad,options);tried++
    masks.push(row.rows.reduce((a,v,i)=>v.fits?a|(1<<i):a,0))
    if(!best||row.fit>best.fit || row.fit===best.fit&&(row.worst<best.worst-1e-9 || Math.abs(row.worst-best.worst)<=1e-9&&Math.abs(gain)<Math.abs(best.gain)))best={...row,gain}
  }
  if(!best)throw Error('No trim from −18 to +12 dB meets the spot target and sample ceiling. Check the brief or remix the spot.')
  if(best.rows.every(v=>v.worst===null))throw Error('All cues have a silent side. Choose cues with audible context on both sides.')
  return {original,best,tried,splitPlan:split(masks,cues)}
}
export async function analyse(pair,options){
  const {pcm,rate:r}=pair
  const cues=pair.cues.map(c=>({ms:c.ms,before:lufs(energy(c.before,r).blocks),after:lufs(energy(c.after,r).blocks)}))
  const {original,best,tried,splitPlan}=plan(cues,describe(pcm,r),options)
  const wav=encode(pcm,r,best.gain)
  const meta=await indexWav(wav)
  const adjusted=await read(meta,0,meta.frames)
  const actual=compare(cues,levels(describe(adjusted,r),0),options)
  const conforms=valid(actual.ad,options)
  const ready=actual.fit===cues.length&&conforms
  const report={tool:'SpotSeam 1.0',measurement:'3 s isolated windows, gated LUFS estimate, sample peak dBFS only; no true peak or certification.',units:'ms on original episode; signed jumps in LU = next minus previous; trim in dB.',options,rate:r,channels:pcm.length,hostFrames:pair.host.frames,spotFrames:meta.frames,grid:'-18.0 to +12.0 dB by 0.1; most seams within tolerance, then minimum worst measurable jump, then least trim.',validGridPoints:tried,splitPlan,gain:best.gain,original,actual,conforms,ready,review:actual.rows.filter(v=>!v.fits).map(v=>timeOf(v.ms))}
  return {report,adjusted,wav}
}
export function audition(cue,spot,r,side){
  // Three seconds of each side of the selected join. Constant -9 dB monitor pad.
  const clips=spot.map((xs,c)=>{
    const out=new Float32Array(6*r)
    out.set(side==='in'?cue.before[c]:xs.subarray(-3*r))
    out.set(side==='in'?xs.subarray(0,3*r):cue.after[c],3*r)
    return out
  })
  return encode(clips,r,-9)
}

