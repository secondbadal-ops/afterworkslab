import {loadPair} from './wav.js'
import {analyse,audition} from './core.js'
let pair,output
self.onmessage=async({data})=>{
  try{
    if(data.job==='mix'){
      pair=await loadPair(...data.files,data.marks)
      output=await analyse(pair,data.policy)
      self.postMessage({job:'ready',report:output.report,wav:output.report.ready?output.wav:null})
    }else if(data.job==='play'&&pair&&output){
      const cue=pair.cues[data.index], spot=data.dry?pair.pcm:output.adjusted,r=pair.rate
      const blob=audition(cue,spot,r,data.side)
      const l=data.side==='in'?cue.before:spot.map(ch=>ch.subarray(-3*r))
      const h=data.side==='in'?spot.map(ch=>ch.subarray(0,3*r)):cue.after
      const peaks=columns(l,r).concat(columns(h,r))
      self.postMessage({job:'audio',blob,peaks,sequence:data.sequence})
    }
  }catch(e){self.postMessage({job:'error',message:e.message||'Unable to read this file.'})}
}
function columns(parts,r){
  const peaks=[]
  for(let i=0;i<100;i++){
    let peak=0
    for(const a of parts)for(let j=i*r*3/100;j<(i+1)*r*3/100;j++)peak=Math.max(peak,Math.abs(a[j]))
    peaks.push(peak)
  }
  return peaks
}
