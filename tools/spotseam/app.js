import {timeOf} from './wav.js'
import {example} from './demo.js'
const $=id=>document.getElementById(id)
let files=[],demo=false,index=0,worker,report,wav,originalCues='',seq=0,preview='',checklist=new Map(),checkKey='',deliveryId=''
const num=n=>n===null?'—':(Math.abs(n)<.05?'0.0':n.toFixed(1).replace('-','−'))
const signed=n=>n===null?'—':(n>=.05?'+':'')+num(n)
function el(tag,txt,cls){const t=document.createElement(tag);t.textContent=txt;if(cls)t.className=cls;return t}
function showFiles(){
  $('mode').textContent=demo?'Demo · synthetic tones':'Local files · private'
  for(let j=0;j<2;j++){
    $('name'+j).textContent=files[j]?.name||'Choose WAV'
    $('name'+j).title=files[j]?.name||''
  }
}
function invalidate(msg='Settings changed. Check breaks again.',alert=false,preserveChecklist=false){
  seq++;worker?.terminate();worker=null
  $('player').pause();$('player').removeAttribute('src');$('player').load()
  if(preview)URL.revokeObjectURL(preview);preview=''
  $('results').hidden=true;$('notice').hidden=false;$('notice').textContent=msg;$('notice').className=alert?'bad':''
  $('scan').disabled=false;report=wav=null;if(!preserveChecklist){checklist=new Map();checkKey=''}deliveryId=''
}
function scan(group=false){
  if(!group){originalCues='';$('back').hidden=true}
  if(!files[0]||!files[1])return invalidate('Select the episode and the sponsor WAV. Demo and real sources are never combined.',true)
  if(!$('settings').reportValidity())return
  invalidate('Checking both sides of each break…',false,group&&checklist.size>0)
  $('scan').disabled=true
  const policy={ceiling:$('ceiling').valueAsNumber,target:$('target').value===''?null:Number($('target').value),limit:$('limit').valueAsNumber}
  try{
    const w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
    worker=w
    w.onmessage=({data})=>{
      if(w!==worker)return
      if(data.job==='error')return invalidate(data.message,true)
      if(data.job==='ready'){
        report=data.report;wav=data.wav;deliveryId=(globalThis.crypto?.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10)).replace(/-/g,'').slice(0,12);recordCheck()
        $('notice').hidden=true;$('scan').disabled=false;index=0
        $('results').hidden=false;render();window.spotseamMeasure?.('spotseam_scan_complete',{source_type:demo?'demo':'local_wav',cue_count:report.actual.rows.length,ready:report.ready})
      }else if(data.job==='audio'&&data.sequence===seq){
        if(preview)URL.revokeObjectURL(preview)
        preview=URL.createObjectURL(data.blob);$('player').src=preview;plot(data.peaks)
      }
    }
    w.onerror=()=>{if(w===worker)invalidate('Audio worker unavailable. Check your browser or try a shorter spot.',true)}
    w.postMessage({job:'mix',files,marks:$('marks').value,policy})
  }catch{invalidate('Use a recent browser supporting module workers.',true)}
}
function reset(){
  $('settings').reset();$('marks').value='00:06, 00:16, 00:26';$('side').value='in';$('dry').value='wet'
  files=example();demo=true;showFiles();scan()
}
for(let i=0;i<2;i++)$('file'+i).onchange=e=>{
  const file=e.target.files[0];if(!file)return
  if(demo){files=[];demo=false;$('marks').value=''}
  files[i]=file;e.target.value='';showFiles()
  $('back').hidden=true;originalCues=''
  invalidate(files[1-i]?'Enter the ad cues and check both files.':'Choose the other WAV. Both demo sources have been removed.')
}
$('settings').onsubmit=e=>{e.preventDefault();scan(Boolean(originalCues))}
$('settings').oninput=e=>{if(e.target.type!=='file'){if(e.target.id==='marks'){$('back').hidden=true;originalCues=''}invalidate()}}
$('reset').onclick=reset
$('back').onclick=()=>{$('marks').value=originalCues;scan()}
function recordCheck(){
  const key=report.actual.rows.map(r=>r.ms).join(',')
  if(!checkKey)checkKey=key
  if(report.splitPlan?.groups?.length>1&&!originalCues){checkKey=key;checklist=new Map(report.splitPlan.groups.map((ms,i)=>[ms.join(','),{label:String.fromCharCode(65+i),ms,status:'pending'}]))}
  else if(checklist.has(key))checklist.set(key,{...checklist.get(key),status:report.ready?'pass':'fail',gain:report.gain,peak:report.actual.ad.peak})
}
function renderChecklist(box){
  if(!checklist.size)return
  const done=[...checklist.values()].filter(x=>x.status==='pass').length
  box.append(el('p','Split delivery checklist: '+done+' / '+checklist.size+' passed'+(done===checklist.size?' — all groups checked. Manual cues remain separate.':''),'tip'))
  for(const x of checklist.values()){box.append(el('p',x.label+' · '+x.ms.map(timeOf).join(', ')+' · '+(x.status==='pass'?'Pass':x.status==='fail'?'Fail':'Pending')+(x.gain!==undefined?' · gain '+signed(x.gain)+' dB · peak '+num(x.peak)+' dBFS':''),'tip'));if(originalCues){const b=el('button','Check '+x.label+' · '+x.ms.map(timeOf).join(', '),'secondary');b.onclick=()=>{$('marks').value=x.ms.map(timeOf).join(', ');scan(true)};box.append(b)}}
}
function render(){
  const {actual,original,ready,splitPlan,conforms,gain,review,rate,channels}=report
  $('source').textContent=(demo?'Demo · ':'')+rate/1000+' kHz · '+(channels===1?'mono':'stereo')
  $('fits').textContent=actual.fit+' / '+actual.rows.length
  $('gain').textContent=signed(gain)+' dB'
  $('worst').textContent=num(actual.worst)+' LU'
  $('note').className=ready?'ok':'review'
  $('note').textContent=ready?'Both sides fit at every cue. Listen before export.':!conforms?'The encoded trim missed the spot limits. Adjust the brief or remix.':'Hold the export. Check '+review.join(', ')+'.'
  const box=$('groups');box.replaceChildren()
  if(!ready){
    if(splitPlan.groups.length===1&&!splitPlan.manual.length){
      box.append(el('p','The rendered 24-bit spot is on a boundary. Recheck the limits or the source.','tip'))
    }else{
      if(splitPlan.groups.length)box.append(el('p','Check separately for '+splitPlan.groups.length+(splitPlan.groups.length===1?' version':' versions')+' on the trim grid:','tip'))
      for(const [i,ms] of splitPlan.groups.entries()){
        const b=el('button',String.fromCharCode(65+i)+' · '+ms.map(timeOf).join(', '),'secondary')
        b.onclick=()=>{if(!originalCues)originalCues=$('marks').value;$('back').hidden=false;$('marks').value=ms.map(timeOf).join(', ');scan(true)}
        box.append(b)
      }
      if(splitPlan.manual.length)box.append(el('p','No workable trim: '+splitPlan.manual.map(timeOf).join(', ')+'. Move those cues or remix the source.','tip'))
    }
  }
  renderChecklist(box)
  $('rows').replaceChildren()
  actual.rows.forEach((row,i)=>{
    const btn=el('button','','row')
    btn.setAttribute('aria-label','Audition '+timeOf(row.ms)+'. Into ad: '+signed(original.rows[i].into)+' to '+signed(row.into)+' LU. Return: '+signed(original.rows[i].out)+' to '+signed(row.out)+' LU. '+(row.fits?'Fits':'Review'))
    btn.append(el('strong',timeOf(row.ms)))
    for(const key of ['into','out']){
      const cell=el('span','')
      cell.append(el('small',signed(original.rows[i][key])+' → '),el('b',signed(row[key])+(row[key]!==null && Math.abs(row[key])>report.options.limit+1e-10 && Number(Math.abs(row[key]).toFixed(1))<=report.options.limit?'*':'')))
      btn.append(cell)
    }
    btn.append(el('span',row.fits?'Fits':row.worst===null?'Silent':'Check',row.fits?'pass':'warn'))
    btn.onclick=()=>{index=i;listen()}
    $('rows').append(btn)
  })
  const detail=$('levels');detail.replaceChildren()
  for(const [key,label] of [['head','First 3s'],['tail','Last 3s'],['whole','Whole spot'],['peak','Sample peak']]){
    detail.append(el('p',label+': '+num(original.ad[key])+' → '+num(actual.ad[key])+(key==='peak'?' dBFS':' LUFS')))
  }
  for(const r of actual.rows)detail.append(el('p',timeOf(r.ms)+' · Show: '+num(r.before)+' before, '+num(r.after)+' after (LUFS).'))
  detail.append(el('p',report.validGridPoints+' / 301 trim steps meet the spot limits. Jumps use full precision. Worst excludes unmeasured cues.'))
  $('download').disabled=!ready
  listen()
}
function listen(){
  if(!worker||!report)return
  const side=$('side').value,dry=$('dry').value==='raw'
  Array.from($('rows').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
  $('hear').textContent='Listen · '+timeOf(report.actual.rows[index].ms)
  $('left').textContent=side==='in'?'Show':'Ad'
  $('right').textContent=side==='in'?'Ad':'Show'
  $('player').pause();$('player').removeAttribute('src');$('player').load();$('head').style.left='0%'
  worker.postMessage({job:'play',side,dry,index,sequence:++seq})
}
function plot(peaks){
  const canvas=$('wave'),ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.clearRect(0,0,canvas.width,canvas.height)
  for(const [i,p] of peaks.entries()){
    ctx.fillStyle=(i<100)===($('side').value==='in')?'#17214d':'#2448ce'
    const y=Math.max(1,55*Math.sqrt(p))
    ctx.fillRect(i*5,57-y,3.4,y*2)
  }
  ctx.fillStyle='#c03115';ctx.fillRect(499,0,3,114)
}
$('player').ontimeupdate=()=>{$('head').style.left=Math.min(100,$('player').currentTime/6*100)+'%'}
$('side').onchange=$('dry').onchange=listen
function save(blob,name){
  const u=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(u),60000)
}
function handle(){
  return 'spotseam-'+(demo?'demo-':'')+deliveryId+'-'+report.actual.rows[0].ms+'ms-'+(report.gain<0?'minus':report.gain>0?'plus':'')+Math.abs(report.gain).toFixed(1)+'dB'
}
$('csv').onclick=()=>{if(!checklist.size)return;const rows=[['cue_time','group','gain_db','sample_peak_dbfs','status'],...[...checklist.values()].flatMap(x=>x.ms.map(ms=>[timeOf(ms),x.label,x.gain??'',x.peak??'',x.status]))];save(new Blob(['\ufeff'+rows.map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv'}),'spotseam-checklist.csv')}
$('json').onclick=()=>{if(report){window.spotseamMeasure?.('spotseam_export',{export_type:'json',source_type:demo?'demo':'local_wav'});save(new Blob([JSON.stringify({...report,demo,delivery_id:deliveryId,wav_filename:report.ready?handle()+'.wav':null,checklist:[...checklist.values()].map(x=>({group:x.label,cues:x.ms.map(timeOf),status:x.status,gain_db:x.gain??null,sample_peak_dbfs:x.peak??null}))},null,2)+'\n'],{type:'application/json'}),handle()+'.json')}}
$('download').onclick=()=>{if(wav&&report?.ready){window.spotseamMeasure?.('spotseam_export',{export_type:'wav',source_type:demo?'demo':'local_wav'});save(wav,handle()+'.wav')}}
reset()
