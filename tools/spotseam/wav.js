// Seek into ordinary RIFF/WAVE without decoding an entire episode.
function check(ok, reason){ if(!ok) throw Error(reason) }
const ascii=(v,pos)=>String.fromCharCode(...new Uint8Array(v.buffer,v.byteOffset+pos,4))
export async function indexWav(file){
  check(file?.size>=44 && file.size<=4294967303,'Use a standard RIFF WAV under 4 GiB.')
  const v=new DataView(await file.slice(0,1048576).arrayBuffer())
  check(ascii(v,0)==='RIFF' && ascii(v,8)==='WAVE','Expected RIFF WAV. Convert compressed audio to PCM WAV first.')
  const end=v.getUint32(4,true)+8
  check(end<=file.size && end>=44,'Truncated WAV. Export the file again.')
  let pos=12,fmt
  while(pos+8<=Math.min(v.byteLength,end)){
    const id=ascii(v,pos), n=v.getUint32(pos+4,true); pos+=8
    check(pos+n<=end,'A WAV chunk extends beyond the declared size.')
    if(id==='fmt '){
      check(!fmt && n>=16 && pos+16<=v.byteLength,'Unexpected WAV format header.')
      const codec=v.getUint16(pos,true), channels=v.getUint16(pos+2,true), rate=v.getUint32(pos+4,true), bytes=v.getUint32(pos+8,true), step=v.getUint16(pos+12,true), bits=v.getUint16(pos+14,true)
      check(channels===1 || channels===2,'Only mono or stereo WAV is supported.')
      check([44100,48000].includes(rate),'Use a 44.1 or 48 kHz WAV.')
      check((codec===1 && [16,24,32].includes(bits)) || (codec===3 && bits===32),'Choose standard PCM 16/24/32 or float32 WAV, not compressed or extensible WAV.')
      check(channels*bits===step*8 && bytes===step*rate,'Inconsistent frame or byte rate.')
      fmt={channels,rate,bits,codec,step}
    }else if(id==='data'){
      check(fmt && n>0 && n%fmt.step===0,'No complete PCM frames or missing format header.')
      return {...fmt,file,offset:pos,frames:n/fmt.step,duration:n/fmt.step/fmt.rate}
    }
    pos+=n+(n&1)
  }
  throw Error('No audio within the first MiB of headers. Export a simple WAV without artwork.')
}
export async function read(m,start,count){
  check(Number.isInteger(start)&&Number.isInteger(count)&&start>=0&&count>0&&start+count<=m.frames&&count<=180*m.rate,'Requested audio outside the available range.')
  let p=m.offset+start*m.step
  const v=new DataView(await m.file.slice(p,p+count*m.step).arrayBuffer())
  check(v.byteLength===count*m.step,'File changed. Reselect the WAV.')
  const out=Array.from({length:m.channels},()=>new Float32Array(count))
  for(let i=0,j=0;i<count;i++)for(const channel of out){
    const x=m.codec===3?v.getFloat32(j,true):m.bits===16?v.getInt16(j,true)/32768:m.bits===24?(v.getInt8(j+2)*65536+v.getUint16(j,true))/8388608:v.getInt32(j,true)/2147483648
    check(Number.isFinite(x)&&Math.abs(x)<=1,'Non-finite or over-range sample. Re-export within full scale.')
    channel[i]=x; j+=m.bits/8
  }
  return out
}
// 24-bit signed PCM without stretching, limiting, or metadata.
export function encode(data,rate,db=0){
  let channels=data.length, frames=data[0].length
  check([1,2].includes(channels)&&data.every(ch=>ch.length===frames)&&frames>0 && [44100,48000].includes(rate),'Invalid PCM buffer.')
  const size=frames*channels*3, bytes=new Uint8Array(44+size+(size&1)), v=new DataView(bytes.buffer)
  const tag=(n,s)=>bytes.set(new TextEncoder().encode(s),n),u16=(n,x)=>v.setUint16(n,x,true),u32=(n,x)=>v.setUint32(n,x,true)
  tag(0,'RIFF');u32(4,bytes.length-8);tag(8,'WAVE');tag(12,'fmt ');u32(16,16);u16(20,1);u16(22,channels)
  u32(24,rate);u32(28,rate*channels*3);u16(32,channels*3);u16(34,24);tag(36,'data');u32(40,size)
  const factor=8388608*10**(db/20)
  for(let i=0,j=44;i<frames;i++)for(let c=0;c<channels;c++){
    const x=Math.round(data[c][i]*factor)
    check(x>=-8388608&&x<8388608,'Output would overload. Lower the ceiling.')
    bytes[j++]=x; bytes[j++]=x>>8; bytes[j++]=x>>16
  }
  return new Blob([bytes],{type:'audio/wav'})
}
export function timeOf(ms){
  const m=Math.floor(ms/60000),s=String(Math.floor(ms/1000)%60).padStart(2,'0'),r=ms%1000
  return String(m).padStart(2,'0')+':'+s+(r?'.'+String(r).padStart(3,'0'):'')
}
export function markers(text){
  const ls=text.trim().split(/[,;\n]/).map(s=>s.trim()).filter(Boolean)
  check(ls.length && ls.length<=12,'Enter 1–12 cue times, separated by commas or line breaks.')
  const marks=ls.map(s=>{
    const m=/^(?:(\d{1,2}):([0-5]\d)|(\d{1,4})):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(s)
    check(m,'Use mm:ss or hh:mm:ss with up to three decimals, e.g. 04:20.300.')
    return ((Number(m[1]||0)*60+Number(m[2]||m[3]))*60+Number(m[4]))*1000+Number((m[5]||'').padEnd(3,'0'))
  })
  check(new Set(marks).size===marks.length,'Duplicate insertion time. Enter each cue once.')
  return marks.sort((a,b)=>a-b)
}
export async function loadPair(hostFile,spotFile,raw){
  const cut=markers(raw)
  const host=await indexWav(hostFile), spot=await indexWav(spotFile)
  check(host.rate===spot.rate && host.channels===spot.channels,'Match sample rates and mono/stereo layouts before comparing.')
  check(spot.duration>=6&&spot.duration<=180,'Use a sponsor spot from 6 to 180 seconds.')
  const r=host.rate
  const cues=[]
  for(const ms of cut){
    const f=Math.round(ms*r/1000)
    check(f>=r*3 && f+r*3<=host.frames,timeOf(ms)+' needs 3 seconds of episode on either side.')
    const pcm=await read(host,f-r*3,6*r)
    cues.push({ms,frame:f,before:pcm.map(ch=>ch.subarray(0,3*r)),after:pcm.map(ch=>ch.subarray(3*r))})
  }
  return {host,spot,cues,rate:r,pcm:await read(spot,0,spot.frames)}
}
