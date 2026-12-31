(() => {
'use strict';
const D=globalThis.DustData, {parts,sources,a,b,packages,xmodels,globalList,hk}=D;
const own=(m,k)=>Object.hasOwn(m,k), unique=xs=>[...new Set(xs)];
const norm=s=>String(s??'').trim().replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/[‐‑–−]/g,'-').replace(/[a-z]/g,c=>c.toUpperCase()).replace(/[ \t\u3000]+/g,' ');
const robot=s=>norm(s).replace(/^(?:(?:SAMSUNG|삼성|삼성전자|XIAOMI|샤오미) +)?(?:ROBOT VACUUM |로봇청소기 |로봇 청소기 )?/,'');
const formatSku=s=>s.replace(/^(VCA|DJ67|B101CN) ?-? ?([A-Z0-9]+)$/,'$1-$2');
const sku=s=>{
  const raw=norm(s), base=formatSku(raw);
  if(own(parts,base)||!(/\s/.test(raw)))return base;
  const compact=formatSku(raw.replace(/\s/g,''));
  // Only a full registered part number may recover an inserted space.
  return own(parts,compact)?compact:base;
};
const sam=unique([...b,...a,...Object.keys(packages)]);
const xm=unique(['X10+',...globalList,'S10+','S10','S20','S20+','X20']);
const alias=new Map();
for(const name of xm){
  alias.set(norm(name),name);
  if(name.includes(' ')) alias.set(norm(name.replace(' ','')),name);
  if(name.endsWith('+')) for(const tail of [' PLUS','PLUS',' 플러스','플러스',' +'])alias.set(norm(name.slice(0,-1)+tail),name);
}
const suggestions=unique([...sam,...xm.map(k=>'샤오미 '+k),...xmodels.flatMap(([,code])=>code?[code]:[])]);
const main=Object.keys(parts).slice(0,4);
const regions={KR:'한국판',GLOBAL:'글로벌판',HK:'홍콩판',OTHER:'그 외 지역판',UNKNOWN:'지역 미확인'};
const labels={OEM:'제조사 정품',THIRD:'호환품',UNKNOWN:'표기 미확인'};
const states={
  exact:['적용표 일치','good'],line:['제품군 일치','series'],global:['해외 근거만','warn'],
  unknown:['확인 필요','warn'],seller:['호환품 별도 확인','warn'],conflict:['표기 충돌','bad'],
  wrong:['먼지봉투 아님','bad'],other:['다른 제품군','bad']
};
function identify(raw){
  const full=norm(raw); let r=robot(raw);
  // Preserve existing aliases and match only one full registered model or dock code.
  // Do not remove '+', '/', suffixes, or other punctuation.
  if(/\s/.test(r)&&!sam.includes(r)&&!alias.has(r)&&!xmodels.some(([,v,d])=>v===r||d===r)){
    const compact=r.replace(/\s/g,'');
    const codes=[...sam,...xmodels.flatMap(([,v,d])=>[v,d]).filter(Boolean)].filter(v=>v===compact);
    const names=[...alias].filter(([key])=>key.replace(/\s/g,'')===compact).map(([,name])=>norm(name));
    const hits=unique([...codes,...names]);
    if(hits.length===1)r=hits[0];
  }
  const sm=sam.includes(r), k=xmodels.find(([,v])=>v&&v===r), station=xmodels.find(([,,v])=>v&&v===r);
  const xn=k?k[0]:alias.get(r);
  const ids=sm?[...a.includes(r)?['A']:[],...b.includes(r)?['B']:[],...own(packages,r)?[r]:[]]:xn&&own(sources,'K'+xn)?['K'+xn]:station?['K'+station[0]]:[];
  const crossed=(/^(XIAOMI|샤오미) /.test(full)&&sm)||(/^(삼성|삼성전자|SAMSUNG) /.test(full)&&(xn||station));
  return {r,sm:sm&&!crossed,xn:crossed?null:xn,isCode:!!k,station,crossed,ids,known:!!(sm||xn)&&!crossed};
}
function recommendations(model,market){
  const m=identify(model);
  if(m.sm){
    const out=[];
    if(b.includes(m.r))out.push('DJ67-00878B');
    if(a.includes(m.r))out.push('DJ67-00878A');
    if(!m.r.includes('/')&&/^(VR30T85|VR50C95|VR7MD9|VR[89]0F01)/.test(m.r))out.push('VCA-RDB95B');
    return out;
  }
  return m.xn&&(globalList.includes(m.xn)||m.xn==='X10+')?['B101CN-CHD']:[];
}
// A seller's explicit exclusion of the selected model/part must outrank a
// positive manufacturer table. Never treat generic shipping restrictions as
// model exclusions. Only known anchors become patterns, not free-text input.
function titleHold(m,p,text){
  const anchors=new Set([m.r,p]);
  for(const [aliasName,name] of alias)if(name===m.xn)anchors.add(aliasName);
  for(const [name,code] of xmodels)if(code&&name===m.xn)anchors.add(code);
  const before=/(?:제외|미지원|사용\s*불가|장착\s*불가|지원\s*불가|NOT\s+FOR|EXCEPT|EXCLUDING)(?:\s*모델)?\s*[:：(\[-]?\s*$/;
  const after=/^[\s(\[·:,-]*(?:용\s*)?(?:은|는|이|가|에|에서|도)?\s*(?:(?:사용|지원|적용|장착|설치)\s*)?(?:제외|미지원|불가|안\s*(?:됨|돼|되)|(?:하|되)지\s*않|NOT SUPPORTED|EXCLUDED)/;
  for(const a of anchors){
    const pattern=a.replace(/[.*+?^$|{}()[\]\\]/g,'\\$&').replace('-','[ -]?').replace('/','\\s*/\\s*');
    for(const hit of text.matchAll(new RegExp('(?:^|[^A-Z0-9])('+pattern+')(?![A-Z0-9+])','g'))){
      const end=hit.index+hit[0].length;
      if(before.test(text.slice(0,end-hit[1].length))||after.test(text.slice(end)))return '상품명에 선택한 기종이나 부품을 제외하는 표현이 있습니다.';
    }
  }
  if(/^DJ67-00878[AB]$/.test(p)){
    const split=/DJ67[ -]?00878([AB])\s*(?:[+/,·&]|또는)\s*([AB])(?:형)?(?=$|[\s,)/·])/g;
    if(Array.from(text.matchAll(split)).some(x=>x[1]!==x[2]))return '상품명에 A형과 B형 봉투 옵션이 함께 기재돼 있습니다.';
  }
  return '';
}

function assess({model,part,market='UNKNOWN',label='UNKNOWN',title=''}){
  const m=identify(model), p=sku(part), item=own(parts,p)&&parts[p], refs=unique([...m.ids,...item?[item[1]]:[]]), titleText=norm(title);
  const send=(state,why,action,extra=[])=>({state,why,action,refs:unique([...refs,...extra]),part:p,canonical:m.sm?m.r:m.xn?'샤오미 '+m.xn:'',model:norm(model),market,label,title:String(title),display:states[state][0]});
  if(!own(regions,market)||!own(labels,label))throw Error('판매지역이나 상품표기가 양식과 달라요.');
  if(!p||!m.r)return send('unknown','본체와 봉투를 둘 다 입력해 주세요.','기기 바닥의 모델명과 판매 페이지의 품번을 확인하세요.');
  if(item&&item[2])return send('wrong','이 품번은 샤오미의 '+item[0]+'에 해당합니다.','일회용 봉투의 끝자리는 CHD입니다. 부품명을 다시 확인하세요.');
  if(m.crossed)return send('conflict','브랜드와 본체 코드가 서로 맞지 않습니다.','브랜드를 다시 확인한 뒤 본체의 모델 코드만 입력하세요.');
  if(m.station)return send('unknown','도크 품번입니다. '+m.station[0]+'의 국내 사양에 나오는 번호예요.','도크가 교체됐을 수도 있습니다. 본체 바닥에서 '+m.station[1]+'인지 확인하세요.');
  if(!m.known){
    const family=/^VR/.test(m.r)&&sam.some(s=>s.startsWith(m.r)||m.r.startsWith(s));
    return send('unknown',family?'비슷한 코드가 있지만 전체 모델명이 다릅니다.':'아직 근거표에 없는 모델명입니다.','숫자·영문·+·슬래시 뒤 지역 코드까지 확인하세요. 일부가 같아도 자동으로 합치지 않습니다.');
  }
  if(!item)return send('unknown',p.endsWith('95B')||p.startsWith('VCA-')?'등록된 95B 계열의 정확한 품번이 아닙니다.':'등록된 봉투 품번이 아닙니다.','포장에 적힌 품번 전체를 입력하세요. 판매자 자체 품번은 판매처에 문의하세요.');
  if(p==='VCA-ADB95B')return send('other','ADB95B는 VS 등 제트 청정스테이션용입니다. RDB95B와 같은 번호가 아닙니다.','로봇청소기용으로 표시됐다면 판매처에 재확인하세요. 물리적 불호환을 단정하지 않습니다.',['R']);
  if((m.sm&&p.startsWith('B101'))||(m.xn&&!p.startsWith('B101')))return send('other','본체와 부품이 서로 다른 제조사의 제품입니다.','공식 교차 호환 근거가 없습니다. 해당 제조사의 부품 번호를 확인하세요.');
  const note=titleHold(m,p,titleText);
  if(note)return send('conflict',note,'판매자에게 선택한 옵션이 맞는지 먼저 문의하세요. 표시 충돌은 실제 불호환 판정이 아닙니다.');
  const codes=unique(Array.from(titleText.matchAll(/(?:^|[^A-Z0-9])((?:VCA|DJ67|B101CN) ?-? ?[A-Z0-9]+(?:\/[A-Z0-9]+)?)(?![A-Z0-9])/g),x=>sku(x[1])));
  const foreign=codes.find(c=>c!==p);
  if(foreign&&!own(parts,foreign))return send('unknown','상품명에 '+foreign+' 같은 다른 코드가 있습니다.','스테이션 품번이 함께 적혔을 수도 있습니다. 선택한 봉투 옵션의 전체 품번을 확인하세요.');
  if(foreign)return send('conflict','상품명에 다른 부품 번호 '+foreign+'가 있습니다.','여러 옵션을 묶은 상품은 실제 선택한 옵션의 품번을 따로 대조하세요.');
  const titleMachines=titleText.replace(/(VR[A-Z0-9]{7,})\s*\/\s*([A-Z]{2,4})(?![A-Z0-9])/g,'$1/$2').match(/\b(?:VR[A-Z0-9]{7,}(?:\/[A-Z0-9]+)?|[BD]\d{3}GL|[OP]V\d{2}GL)\b/g)||[];
  if(titleMachines.length&&!titleMachines.some(c=>identify(c).known&&(c===m.r||(m.xn&&identify(c).xn===m.xn))))return send('conflict','상품명에 적힌 본체 코드와 입력한 모델이 다릅니다.','판매자가 실제로 지원하는 모델 목록을 확인하세요.');
  const named=unique(Array.from(titleText.matchAll(/(?:^|[^A-Z0-9])((?:X10|X20|S10|S20)(?:\s?(?:PLUS|플러스|\+|PRO|MAX))?|H50(?:\s?PRO)?|(?:5|6)\s?(?:PRO|MAX))(?![A-Z0-9+])/g),v=>alias.get(v[1])||v[1]));
  if(named.length&&(!m.xn||!named.includes(m.xn)))return send('conflict','상품명 속 기종이 입력한 본체명과 다릅니다.','플러스·Pro·Max 표기를 포함해 실제로 선택한 옵션의 모델명을 확인하세요.');
  const third=/호\s*환|비\s*정품|정품(?:이|은)?\s*(?:아님|아닌|아닙|아니|대체)|NOT\s+(?:GENUINE|ORIGINAL)|대체\s*품|사제|서드\s*파티|COMPATIBLE|AFTERMARKET|REPLACEMENT|NON[ -]?OEM/.test(titleText);
  if(label==='OEM'&&third)return send('conflict','정품을 선택했지만 상품명에 호환·대체 등의 표현이 있습니다.','제조사 정품을 뜻하는지 확인하세요. 호환 기종 설명일 수도 있습니다.');
  if(label==='THIRD'||third)return send('seller','정품의 호환 근거는 별도 제조사의 상품으로 이어지지 않습니다.','판매자에게 본체 전체 코드, 스테이션 종류, 고정부 사진과 반품 기준을 확인하세요.');
  if(label==='UNKNOWN')return send('unknown','부품 번호를 인용한 호환품일 수 있어요.','포장과 판매처에서 제조사 정품 여부를 먼저 확인하세요.');
  if(m.sm){
    if(!m.r.includes('/')&&market!=='KR')return send('unknown','한국 자료만 있고 이 판매 지역은 검증되지 않았습니다.','한국판인지, 별도 국가 코드가 있는지 확인하세요.');
    if(m.r.includes('/')&&(market==='KR'||market==='HK'))return send('unknown','지역 코드가 붙은 모델과 선택한 지역이 같은지 검증하지 못했습니다.','본체 라벨 전체가 적용표와 일치하는지와 구매 국가를 확인하세요.');
    if(!recommendations(model,market).includes(p))return send('unknown','확인한 제조사 표에 이 조합이 명시되지 않았습니다.','목록에 없다는 사실만으로 불호환은 아닙니다. 다른 품번의 표를 대신 쓰지 마세요.');
    if(m.r.includes('/'))return send('global','한국 서비스 표에 지역 접미사까지 일치하지만 현지 유통 사양은 미확인입니다.','현지 지원센터에서 동일 스테이션용인지 확인하세요.');
    if(p==='VCA-RDB95B'){
      const rule=m.r.startsWith('VR30T85')?'VR30T85*':m.r.startsWith('VR7MD9')?'VR7MD9*':m.r.startsWith('VR50C95')?'VR50C95*':'VR*0F01*';
      return send('line','등록된 '+(own(packages,m.r)?'패키지':'본체')+' 코드가 삼성의 '+rule+' 조건에 해당합니다.','개별 품번을 직접 나열한 표는 아닙니다. 본체 라벨과 스테이션이 원래 구성인지 대조하세요.');
    }
    return send('exact','삼성전자서비스의 해당 봉투 적용표에 전체 모델 코드가 있습니다.','받은 제품의 품번과 고정부를 대조한 뒤 개봉하세요. 정품 여부는 별도입니다.');
  }
  const extra=['G','T'];
  if(m.isCode&&market!=='KR')return send('unknown','국내 사양표의 본체 코드입니다. 다른 지역 코드와 같다고 가정하지 않습니다.','판매 지역과 현지 모델명을 확인하세요.');
  if(market==='KR'&&m.xn==='X10+')return send('exact','샤오미 한국에서 X10+용 일회용 봉투로 명시한 품번입니다.','본체 B101GL과 봉투 B101CN-CHD는 끝자리가 다릅니다.');
  if(market==='HK'&&hk.includes(m.xn))return send('exact','홍콩판 부품 사양과 적용표의 일회용 봉투 행에 함께 표시됩니다.','홍콩 판매 모델명 기준입니다. 다른 지역판까지 보증하지 않습니다.',['H','HX']);
  if(market==='UNKNOWN'||market==='OTHER')return send('unknown','판매 지역을 특정할 수 없어 현지 근거를 적용하지 않았습니다.','본체를 구매한 시장과 그 지역의 제품명을 확인하세요.',extra);
  if(globalList.includes(m.xn)||m.xn==='X10+')return send('global','X10+ 일회용 봉투와 모델명은 연결되지만, 이 조합의 현지 품번 적용표를 확인하지 못했습니다.','국내·현지 판매처에 스테이션 호환 여부를 문의하세요. 글로벌 FAQ는 제품명 기준입니다.',extra);
  return send('unknown','공식 X10+ 봉투 호환 자료에 해당 모델이 명시되지 않았습니다.','특히 X20과 X20+는 구분합니다. 공란은 불호환을 뜻하지 않습니다.',extra.concat('H'));
}
function receipt(r){
  return [r.model+' × '+r.part+' · '+regions[r.market]+' · '+labels[r.label],r.display+': '+r.why,r.action,'로봇체크 '+D.version,...r.refs.map(k=>sources[k].title+' '+sources[k].url)].join('\n');
}
// Minimise delivered cost for one part. Separate fee once per chosen listing; overage, then pack count break ties.
function plan(target,offers){
  const ok=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  if(!ok(target,1,200)||!Array.isArray(offers)||offers.length<1||offers.length>5||!offers.every(o=>ok(o.size,1,100)&&ok(o.price,1,10000000)&&ok(o.fee,0,10000000)&&(o.freeAt==null||ok(o.freeAt,0,10000000))&&(o.maxPacks==null||ok(o.maxPacks,0,1000))))throw Error('필요량 1~200매, 묶음 1~100매, 가격 1~1천만 원, 배송비 0~1천만 원으로 입력하세요.');
  const better=(a,b)=>!b||a.cost<b.cost||a.cost===b.cost&&(a.count<b.count||a.count===b.count&&a.packs<b.packs);
  let dp=[{cost:0,count:0,packs:0,picks:Array(offers.length).fill(0)}];
  offers.forEach(({size,price,fee,freeAt,maxPacks},i)=>{
    const next=dp.slice();
    dp.forEach(base=>{
      const cap=Math.min(maxPacks==null?Infinity:maxPacks,Math.max(1,Math.ceil((target-base.count)/size)));
      const ns=new Set();for(let n=1;n<=cap;n++)ns.add(n);
      if(freeAt>0&&Math.ceil(freeAt/price)<= (maxPacks==null?Infinity:maxPacks))ns.add(Math.ceil(freeAt/price));
      for(const n of ns){
        const sub=price*n,ship=freeAt!=null&&sub>=freeAt?0:fee;
        const x={cost:base.cost+sub+ship,count:base.count+size*n,packs:base.packs+n,picks:[...base.picks]};
        x.picks[i]=n;
        const key=Math.min(x.count,target);
        if(better(x,next[key]))next[key]=x;
      }
    });
    dp=next;
  });
  return dp[target];
}
globalThis.DustEngine={norm,sku,identify,assess,receipt,recommendations,plan,main,regions,labels,states,suggestions};
})();

