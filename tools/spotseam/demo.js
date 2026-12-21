import {encode} from './wav.js'
// Original tones, no third-party recordings. The second break is in a quieter section.
export function example(){
  const r=48000
  function make(seconds,volume,frequency,name){
    const x=new Float32Array(seconds*r)
    for(let i=0;i<x.length;i++){
      const t=i/r,p=t*2*Math.PI
      const gate=.62-.3*Math.cos(p*2)
      x[i]=volume(t)*gate*(.78*Math.sin(p*frequency)+.18*Math.sin(p*(frequency*2+1)))
    }
    return new File([encode([x],r)],name,{type:'audio/wav'})
  }
  return [make(32,t=>t<6?.24:t<11?.25:t<21?.088:t<26?.28:.24,245,'demo-show.wav'),make(8,()=>.49,397,'demo-read.wav')]
}
