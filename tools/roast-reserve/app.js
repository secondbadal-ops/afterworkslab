import {sample,plan,has,csv,validate} from './engine.js'
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('ko-KR')
const g=n=>fmt(n)+'g'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const spaces=(list)=>list.join(' · ')||'없음'
let data=sample(),mode='base',report,userEdited=false,calcTimer
const labels={name:'이름',green:'생두 g',keep:'보호량 g',ready:'볶은 재고 g',readyKeep:'볶은 재고 보호량 g',load:'회당 투입 g',yield:'수율 %',minutes:'배치당 시간 분',grams:'주문량 g',margin:'예상 공헌이익 원'}
function field(group,i,key,val,k){val=val==null?'':val;
  const label=k==null?labels[key]:'원두 '+(k+1)+' %'
  const title=(group==='lots'?'원두 ':'주문 ')+(i+1)+' '+label
  const id=[group,i,key,k??''].join('_')
  const attr=key==='name'?'maxlength="28"':('maxlength="9" inputmode="'+(key==='yield'?'decimal':'numeric')+'"')
  return '<label class="f '+key+'">'+(k==null?label:'<span data-head="'+k+'">'+esc(data.lots[k].name)+' %</span>')+'<input '+attr+' autocomplete="off" id="'+id+'" aria-label="'+esc(title)+'" data-field="'+id+'" value="'+esc(val)+'"></label>'
}
function del(group,i){
  return '<button aria-label="'+(group==='lots'?'원두':'주문')+' '+(i+1)+' 삭제" class="remove" data-del="'+group+':'+i+'" '+(data[group].length===1?'disabled':'')+'>삭제</button>'
}
function edit(){
  for(const id of ['batches','risk','aim','workMinutes'])if($(id))$(id).value=data[id]??''
  $('lots').innerHTML=data.lots.map((l,i)=>'<div class="entry lot"><strong>'+(i+1)+'</strong>'+['name','green','keep','ready','readyKeep','load','yield','minutes'].map(key=>field('lots',i,key,l[key])).join('')+del('lots',i)+'</div>').join('')
  $('orders').innerHTML=data.orders.map((o,i)=>'<div class="entry ord"><label class="pin"><input type="checkbox" data-lock="'+i+'" aria-label="주문 '+(i+1)+' 필수" '+(o.lock?'checked':'')+'>필수</label>'+field('orders',i,'name',o.name)+field('orders',i,'grams',o.grams)+field('orders',i,'margin',o.margin??'')+'<div class="ratios">'+o.ratios.map((v,k)=>field('orders',i,'ratios',v,k)).join('')+'</div><small id="sum'+i+'"></small>'+del('orders',i)+'</div>').join('')
  $('addLot').disabled=data.lots.length>=6
  $('addOrder').disabled=data.orders.length>=16
  update()
}
function message(p,d){
  const parts=p.rows.flatMap((x,i)=>x.shortage?[esc(d.lots[i].name)+' 생두 '+g(x.shortage)]:[])
  if(p.over)parts.push('추가 '+p.over+'배치')
  if(p.overTime)parts.push('작업시간 '+p.overTime+'분 초과')
  return parts.length?parts.join(' + ')+' 필요':'현재 재고와 배치로 가능'
}
const diff=(first,second,d)=>spaces(d.orders.flatMap((o,i)=>has(first,i)&&!has(second,i)?[esc(o.name)]:[]))
function selected(r,d,p){
  return '<div class="cards">'+p.rows.map((x,i)=>{
    const l=d.lots[i],frac=x.need/(x.carry+x.need||1)
    return '<div class="roast"><b>'+esc(l.name)+'</b><span>'+(x.n?g(l.load)+' × '+x.n+'회':'추가 로스팅 없음')+'</span><div class="meter" aria-hidden="true"><i style="width:'+100*frac+'%"></i></div><small>필요 '+g(x.need)+' · 남음 '+g(x.carry)+'</small><small>재고 사용 '+g(x.existing)+' · 새로 볶음 '+g(x.made)+'</small><small>생두 '+g(x.use)+' 투입 · 보호량 외 '+g(l.green-x.use-l.keep)+' 잔여</small></div>'
  }).join('')+'</div><h3>포장 전 배합표 <span class="micro">볶은 원두 기준</span></h3><div class="mix">'+d.orders.map((o,i)=>has(p.mask,i)?'<div><b>'+esc(o.name)+(o.lock?' <em>필수</em>':'')+'</b><strong>'+g(o.grams)+'</strong><small>'+spaces(r.mix[i].flatMap((v,k)=>v?[esc(d.lots[k].name)+' '+g(v)]:[]))+'</small></div>':'').join('')+'</div>'
}
function render(){
  const d=report.data,r=report[mode],p=r.best,h=report.held
  const label=mode==='base'?'기준 수율':'수율 −'+d.risk+'%p'
  const held=h&&!h.ok?'기준 출고안은 수율이 '+d.risk+'%p 낮아지면 유지하기 어려워요. '+message(h,d)+'.':''
  $('announce').textContent=label+' · '+(p?p.count+'건 '+g(p.grams)+' 배정':'필수 주문 불가')
  const full='<div class="full"><b>주문 '+d.orders.length+'건을 모두 보내려면</b><p>'+message(r.all,d)+'</p></div>'
  if(!p){
    $('result').innerHTML='<div class="warn"><h3>'+label+'에서 필수 주문을 모두 지킬 수 없어요.</h3><p>'+message(r.mustPlan,d)+'</p><p>필수 표시를 검토하거나 사용 가능한 생두와 배치 수를 다시 입력하세요. 필수 주문을 임의로 빼지 않았어요.</p><a href="#orders">필수 주문 보기 ↓</a></div>'+full
    return
  }
  let html='<div class="overview"><div><span>'+label+' · 배정 가능</span><strong>'+p.count+'<i> / '+d.orders.length+'건</i></strong></div><div><span>납품 무게</span><strong>'+fmt(p.grams)+'<i> g</i></strong></div><div><span>사용 배치</span><strong>'+p.runs+'<i> / '+d.batches+'회</i></strong></div><div><span>보류 주문</span><strong>'+(d.orders.length-p.count)+'<i>건</i></strong></div></div>'
  if(held)html+='<div class="alert">'+held+(mode==='base'?'<button id="showStress">하락 시 대안 보기 →</button>':'')+'</div>'
  else if(d.risk>0&&h)html+='<p class="sub">기준 출고안은 수율이 '+d.risk+'%p 낮아져도 입력 조건 안에 들어와요.</p>'
  if(mode==='stress'&&report.base.best&&report.base.best.mask!==p.mask)html+='<p><b>기준 대비 제외</b> '+diff(report.base.best.mask,p.mask,d)+'<br><b>대신 배정</b> '+diff(p.mask,report.base.best.mask,d)+'</p>'
  html+='<div class="row"><h3>로스팅 작업표</h3><div class="act"><button id="export">CSV 저장</button><button id="print">인쇄</button></div></div>'
  html+=p.count?selected(r,d,p):'<p>현재 조건을 만족하는 주문이 없어요. 아래 보류 사유를 확인하세요.</p>'
  if(p.count<d.orders.length){
    html+='<h3>보류 · 한 건씩 바꿔 본다면?</h3><p class="sub">각 대안은 현재 배정에서 따로 계산해요. ‘필수로 전환’을 누르면 해당 주문을 고정하고 다시 계산해요.</p>'
    html+=d.orders.map((o,i)=>{
      if(has(p.mask,i))return ''
      const c=r.choices[i],f=c.force
      return '<div class="hold"><b>'+esc(o.name)+' · '+g(o.grams)+'</b><p>그대로 더하면: '+message(c.append,d)+'</p>'+(f?'<p>뺄 주문: '+diff(p.mask,f.mask,d)+'<br>넣을 주문: '+diff(f.mask,p.mask,d)+'</p><div class="row"><strong>변경 후 '+f.count+'건 · '+g(f.grams)+' · '+f.runs+'배치</strong><button data-force="'+i+'">필수로 전환</button></div>':'<p>기존 필수 주문과 이 한 건만 남겨도 '+message(c.min,d)+'</p>')+'</div>'
    }).join('')
  }
  $('result').innerHTML=html+full+'<p class="sub">조건을 충족한 조합 '+fmt(r.feasible)+'개 (필수가 없으면 0건 포함). '+(d.aim==='orders'?'건수':d.aim==='margin'?'공헌이익':'납품 무게')+' 우선으로 골랐어요. <a href="#orders">필수 표시 변경 ↓</a></p>'
}
function update(){
  $('base').setAttribute('aria-pressed',mode==='base')
  $('stress').setAttribute('aria-pressed',mode==='stress')
  data.orders.forEach((o,i)=>{
    const valid=o.ratios.every(v=>/^\d+$/.test(String(v).trim())&&+v<=100)
    const s=o.ratios.reduce((s,v)=>s+Number(v),0)
    const el=$('sum'+i);el.textContent=Number.isFinite(s)?(Math.round(s*10)/10)+'%':'?';el.className=valid&&s===100?'ok':'bad'
  })
  document.querySelectorAll('[data-head]').forEach(el=>{
    const name=data.lots[+el.dataset.head].name
    el.textContent=name+' %'
    el.closest('label')?.querySelector('input')?.setAttribute('aria-label',name+' 배합률 %')
  })
  try{report=plan(data)}
  catch(e){
    report=null
    $('feedback').textContent=$('announce').textContent=e.message
    $('feedback').className='bad'
    $('result').innerHTML='<div class="warn">'+esc(e.message)+' <a href="#editor">수정하기 ↓</a></div>'
    return
  }
  if(userEdited&&window.roastMeasure){clearTimeout(calcTimer);calcTimer=setTimeout(()=>window.roastMeasure('roast_calculate'),800)}
  const p=report[mode].best
  $('feedback').textContent=(mode==='base'?'기준':'하락')+' · '+(p?p.count+'건 배정 / '+g(p.grams):'필수 주문 불가')
  $('feedback').className=p?'ok':'bad'
  render()
}
function changed(){
  userEdited=true
  $('state').textContent='직접 입력';$('loaded').textContent=''
  // An editor's guide must not replace their unsaved in-memory batch sheet.
  document.querySelectorAll('a[href="./guide/"]').forEach(a=>{
    a.target='_blank';a.rel='noopener';a.title='새 탭에서 열기'
  })
  document.querySelector('.brand').href='#state'
}
document.addEventListener('input',e=>{
  const t=e.target
  if(t.dataset.field){
    const [group,i,key,k]=t.dataset.field.split('_')
    if(key==='ratios')data.orders[i].ratios[k]=t.value
    else data[group][i][key]=t.value
  }else if(t.dataset.lock!==undefined)data.orders[t.dataset.lock].lock=t.checked
  else if(['batches','risk','aim','workMinutes'].includes(t.id))data[t.id]=t.value
  else return
  changed();update()
})
function fresh(blank){
  if($('state').textContent!=='예시 데이터'&&!confirm('현재 재고와 주문을 교체할까요?'))return
  data=blank?{batches:1,risk:2,aim:'orders',lots:[{name:'원두 1',green:0,keep:0,ready:0,readyKeep:0,load:1000,yield:85}],orders:[{name:'주문 1',grams:1000,margin:'',lock:false,ratios:[100]}]}:sample()
  changed();mode='base';$('state').textContent=blank?'직접 입력':'예시 데이터'
  edit()
  if(blank)$('lots_0_name_').focus()
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button')
  if(!t)return
  if(t.id==='reset'||t.id==='blank')return fresh(t.id==='blank')
  if(t.id==='base'||t.id==='stress'||t.id==='showStress'){
    mode=t.id==='base'?'base':'stress';update()
    if(mode==='stress'&&window.roastMeasure)window.roastMeasure('roast_stress')
    if(t.id==='showStress'){$('output').scrollIntoView();$('review').focus({preventScroll:true})}
    return
  }
  if(t.dataset.force!==undefined){
    data.orders[t.dataset.force].lock=true;changed();edit();$('output').scrollIntoView();$('review').focus({preventScroll:true});return
  }
  if(t.id==='addLot'||t.id==='addOrder'){
    const lot=t.id==='addLot',k=lot?'lots':'orders',i=data[k].length
    if(lot){
      data.lots.push({name:'',green:0,keep:0,ready:0,readyKeep:0,load:1000,yield:85})
      data.orders.forEach(o=>o.ratios.push(0))
    }else data.orders.push({name:'',grams:1000,margin:'',lock:false,ratios:data.lots.map((l,j)=>j?0:100)})
    changed();edit();$(k+'_'+i+'_name_').focus();return
  }
  if(t.dataset.del){
    const [k,i]=t.dataset.del.split(':')
    if(!confirm('이 '+(k==='lots'?'원두와 배합 열':'주문')+'을 삭제할까요?'))return
    data[k].splice(+i,1)
    if(k==='lots')data.orders.forEach(o=>o.ratios.splice(+i,1))
    changed();edit();return
  }
  if(t.id==='fill'){
    if(!report){$('loaded').textContent='입력 오류를 먼저 수정해 주세요.';return}
    $('payload').value=JSON.stringify(report.data,null,2)
    $('payload').select();$('loaded').textContent='선택한 내용을 복사해 두세요.';return
  }
  if(t.id==='restore'){
    try{
      const parsed=validate(JSON.parse($('payload').value))
      if(!confirm('입력값 전체를 백업 내용으로 바꿀까요?'))return
      data=parsed;mode='base';changed();edit();$('loaded').textContent='적용했어요.'
    }catch(err){$('loaded').textContent=err instanceof SyntaxError?'올바른 JSON을 붙여 넣으세요.':err.message}
    return
  }
  if(!report)return
  if(t.id==='print')window.print()
  if(t.id==='export'){
    if(window.roastMeasure)window.roastMeasure('roast_csv')
    const url=URL.createObjectURL(new Blob([csv(report,mode)],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='roast-reserve-'+mode+'.csv';document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
})
edit()
