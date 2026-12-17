/* 로봇체크 · 판매자 주장과 포장 대조. All edges are positive, local, directed lookups, never inferred substitutions. */
(() => {
'use strict';
const version='2026.12.16-kit1';
const models=['X10+','X20+','X20 Pro','X20 Max'];
const kinds={bag:'먼지봉투',filter:'필터',pad:'물걸레 패드',main:'일반 메인 브러시',side:'사이드 브러시',cover:'브러시 커버',cut:'헤어컷 브러시'};
const markets={kr:'한국판끼리',uk:'영국판끼리',mix:'기타·혼합·미확인'};
const labels={oem:'제조사 정품 표기',third:'타사 호환품',unclear:'혼합·미확인'};
const stages={before:'주문 전',after:'수령 후'};
const regions={kr:'한국',uk:'영국'};
const sources={};
for(const [r,t] of Object.entries(regions)){
 for(const [id,slug,name] of [
  ['a','x10-plus-accessories','X10+ 소모품'],
  ['b','x20-max-x20-pro-accessories','X20 Pro·Max 소모품'],
  ['f','x10-plus-filter','X10+ 필터'],
  ['m','s10-plus-mop-pad','S10+ 계열 패드']
 ])sources[r+id]={name:t+' · '+name,url:'https://www.mi.com/'+r+'/product/xiaomi-robot-vacuum-'+slug+'/specs/'};
}
sources.g={name:'글로벌 · 호환 목록 35~41',url:'https://www.mi.com/global/support/faq/details/KA-709864/'};
sources.t={name:'대만 · 호환 목록 35~41',url:'https://www.mi.com/tw/support/faq/details/KA-733750/'};
const [ten,plus,pro,max]=models;
const catalogue=[
 // Order: code; expected kind; source family; KR list; UK list. Subset limited to the four models above.
 ['B101CN-CHD','bag','a',[ten],[ten,plus,pro,max]],
 ['STLW01ZHM','filter','f',[ten,plus],[ten,plus]],
 ['D109GL-GLW','filter','b',[pro,max],[pro,max]],
 ['B101CN-TB','pad','a',[ten],[ten,plus]],
 ['B105GL-TB','pad','m',[pro,max],[pro,max]],
 ['B101CN-ZS','main','a',[ten],[ten,plus,pro,max]],
 ['B101CN-BS','side','a',[ten],[ten,plus,pro,max]],
 ['B101CN-ZSZ','cover','a',[ten],[ten,plus,pro]],
 ['D109GL-ZSZ','cover','b',[max],[max]],
 ['B101GL-ZS','cut','b',[max],[]],
 ['D109GL-GMZS','cut','b',[],[max]]
].map(([code,kind,src,kr,uk])=>({code,kind,src,kr,uk}));
const byCode=new Map(catalogue.map(a=>[a.code,a]));
const items=kind=>catalogue.filter(a=>a.kind===kind);
function evidence(code,model,market){
 const a=byCode.get(code);
 if(!a||!models.includes(model)||!Object.hasOwn(markets,market))return {local:false,regions:[],refs:[]};
 const rs=['kr','uk'].filter(r=>a[r].includes(model));
 return {local:rs.includes(market),regions:rs,refs:rs.map(r=>r+a.src)};
}
function matrix(kind,model,other,market){
 const targets=other?[model,other]:[model];
 return items(kind).map(a=>{
   const detail=targets.map(name=>({name,...evidence(a.code,name,market)}));
   const both=['kr','uk'].filter(r=>detail.every(d=>d.regions.includes(r)));
   return {code:a.code,detail,both,refs:['kr','uk'].filter(r=>a[r].length).map(r=>r+a.src)};
 });
}
const reserved={'':'번호 미표기',unknown:'표 밖의 번호',none:'주문 안 함',missing:'미동봉'};
const label=v=>Object.hasOwn(reserved,v)?reserved[v]:v;
const marks={mismatch:'번호 차이',missing:'미동봉',extra:'주문 외 구성',unread:'번호 확인',outside:'자료 밖',unlisted:'기종 미기재',region:'지역 확인',third:'호환품 확인',unclear:'제조사 확인',claim:'겸용 확인',match:'표기 일치'};
const exact=(s,o)=>typeof s==='string'&&Object.hasOwn(o,s);
function assess(input){
 const {model,other='',market,stage,brand,rows}=input;
 if(!models.includes(model)||other!==''&&!models.includes(other)||other===model||!exact(market,markets)||!exact(stage,stages)||!exact(brand,labels))throw Error('본체 기종과 비교 기종을 구분해서 선택하세요.');
 if(!Array.isArray(rows)||!rows.length||rows.length>Object.keys(kinds).length||new Set(rows.map(x=>x.kind)).size!==rows.length)throw Error('세트에 있는 구성품을 하나 이상 선택하세요.');
 const after=stage==='after';
 const result=rows.map(({kind,ordered,received})=>{
  const valid=v=>v===''||v==='unknown'||byCode.get(v)?.kind===kind;
  if(!exact(kind,kinds)||!(valid(ordered)||(after&&ordered==='none'))||after&&!(valid(received)||received==='missing')||ordered==='none'&&received==='missing')throw Error('주문과 포장 내용을 다시 확인하세요. 양쪽에 없는 구성은 선택을 해제하세요.');
  const actual=after?received:ordered, ref=matrix(kind,model,other,market), row=ref.find(p=>p.code===actual), mine=row?.detail[0], peer=row?.detail[1];
  const differences=[],issues=[],requests=[];
  function flag(key,request){issues.push(key);requests.push(request);}
  if(after){
    if(received==='missing'){differences.push('missing'); flag('missing','동봉 여부와 별도 발송 여부');}
    else if(ordered==='none'){differences.push('extra'); flag('extra','선택하지 않은 구성의 포함 이유');}
    else if(byCode.has(ordered)&&byCode.has(received)&&ordered!==received){differences.push('mismatch');flag('mismatch','주문과 포장 번호가 다른 이유 및 선택 옵션과 같은 구성인지');}
  }
  if(actual!=='missing'){
    if(actual===''||after&&ordered==='')flag('unread',!actual?(after?'받은 구성의 실제 품번과 선택 옵션 일치 여부':'출고할 옵션의 정확한 품번'):'주문 옵션에서 약속한 품번');
    if(actual==='unknown'||after&&ordered==='unknown')flag('outside','표 밖의 번호에 대한 해당 기종 적용 자료');
    const localCodes=ref.filter(p=>p.detail[0].local).map(p=>p.code);
    const localNote=localCodes.length?' ('+regions[market]+' 사양의 '+model+' 표기: '+localCodes.join(', ')+')':'';
    if(other&&!mine)flag('claim','두 기종에 각각 적용되는 품번 및 근거'+localNote);
    if(mine){
      if(!mine.regions.length)flag('unlisted',model+'에 이 번호가 명시된 자료'+localNote);
      else if(!mine.local)flag('region',model+'용 현지 품번 자료');
      if(peer&&!peer.local)flag('claim',other+' 겸용 표기의 적용 범위');
    }
    if(brand==='third')flag('third','타사품 자체의 적용 근거');
    else if(brand==='unclear')flag('unclear','제조사와 정품·호환품 구분');
  }
  const badge=differences[0]||issues[0]||'match';
  return {kind,ordered,received:after?received:null,ref,actual,badge,issues,requests,differences,shared:other?ref.filter(a=>a.both.length).map(a=>a.code):[],highlight:row?.code||''};
 });
 const follow=result.filter(r=>r.issues.length),diff=result.filter(r=>r.differences.length);
 const header=[model+(other?' · 겸용 표기 '+other:''),markets[market],labels[brand],stages[stage]].join(' / ');
 const partLine=r=>kinds[r.kind]+' : '+label(r.ordered)+(after?' → '+label(r.received):'');
 // Group exactly matching questions. Never merge different local numbers or lost items.
 const groups=new Map();
 for(const r of follow){
  const key=r.requests.join(', ');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(partLine(r));
 }
 const request=follow.length?['안녕하세요. 샤오미 '+model+' 소모품 세트 문의드립니다.'+(other?' 함께 표기된 기종은 '+other+'입니다.':''),
 '판매 지역: '+markets[market]+' / '+labels[brand]+' / '+(after?'주문 옵션 → 받은 포장':'상품 옵션'),
 ...Array.from(groups,([question,parts])=>'• '+parts.join(' / ')+'\n  '+question),
 '위 항목을 구성품별로 확인 부탁드립니다. 감사합니다.'].join('\n'):'';
 const refs=[...new Set(result.flatMap(r=>r.ref.flatMap(a=>a.refs)))];
 const lines=result.flatMap(r=>[partLine(r)+' ['+marks[r.badge]+']',...r.ref.map(a=>'  '+a.code+' | '+a.detail.map(d=>d.name+' '+(d.regions.map(t=>regions[t]).join('·')||'미기재')).join(' / '))]);
 const report=['로봇체크 · '+version,header,after?'표시: 주문 옵션 → 받은 포장':'표시: 주문 옵션',...lines,
 '표기 일치는 해당 지역 제조사 자료와 선택 번호가 맞다는 뜻입니다. 실물 장착·정품·타사품을 인증하지 않습니다. 목록 밖은 불호환 판정이 아닙니다.',
 '',request,'',...refs.map(id=>sources[id].name+' '+sources[id].url)].join('\n');
 return {header,result,request,report,follow:follow.length,diff:diff.length,matched:result.length-follow.length,refs};
}
globalThis.KitAudit={assess,evidence,matrix,kinds,markets,regions,models,labels,stages,marks,sources,items,label,version};
})();
