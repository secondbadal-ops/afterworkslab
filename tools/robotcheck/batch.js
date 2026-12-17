(() => {
'use strict';
const E=globalThis.DustEngine,D=globalThis.DustData;
const head=['본체모델','봉투품번','판매지역','상품표기','상품명'];
const resultHead=head.concat(['근거판','판정','판정코드','판정이유','확인할일','근거주소','이전결과비교']);
const example=[
  ['VR30T85513W','DJ67-00878A','KR','OEM','제조사 봉투 DJ67-00878A'],
  ['VR90F01AAG98C','VCA-RDB95B','KR','OEM',''],
  ['X20+','B101CN-CHD','KR','OEM',''],
  ['B101GL','B101CN-CHD','KR','THIRD','호환 먼지봉투'],
  ['VR90F01SAG98C','VCA-RDB95B','KR','OEM','VCA-ADB95B 5매'],
  ['X20','B101CN-CHD','GLOBAL','OEM',''],
  ['X10+','B101CN-ZS','KR','OEM',''],
  ['VR30T85513W/EU','DJ67-00878B','OTHER','OEM','']
];
function parse(text){
  if(typeof text!=='string'||text.length>3000000)throw Error('CSV는 300만 자까지 읽을 수 있습니다.');
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\ufffd]/.test(text))throw Error('읽을 수 없는 문자가 있습니다. UTF-8 CSV로 다시 저장하세요.');
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const out=[];let row=[],v='',quoted=false,end=false;
  for(let i=0;i<=text.length;i++){
    const c=i===text.length?'\n':text[i];
    if(quoted){
      if(c==='"'){
        if(text[i+1]==='"'){v+='"';i++}else{quoted=false;end=true;}
      }else v+=c;
    }else if(c===','||c==='\n'){
      if(row.length>=resultHead.length)throw Error('열이 너무 많습니다. 쉼표가 있는 값은 큰따옴표로 감싸세요.');
      row.push(v.trim());v='';end=false;
      if(c==='\n'){if(row.some(Boolean))out.push(row);row=[];}
      if(out.length>501)throw Error('500행까지 한 번에 검사할 수 있습니다.');
    }else if(c==='"'&&!v&&!end)quoted=true;
    else if(end||c==='"')throw Error('따옴표가 올바로 닫히지 않았습니다.');
    else v+=c;
  }
  if(quoted)throw Error('닫히지 않은 큰따옴표가 있습니다.');
  const header=out.shift(),same=h=>header&&h.length===header.length&&h.every((x,i)=>x===header[i]);
  const replay=same(resultHead);
  if(!replay&&!same(head))throw Error('첫 줄을 내려받은 CSV 양식과 같은 순서로 맞춰주세요.');
  if(!out.length)throw Error('첫 줄 아래에 검사할 기기와 봉투를 입력하세요.');
  return out.map((r,i)=>{
    const fail=s=>{throw Error('데이터 '+(i+1)+'행: '+s)};
    if(r.length!==header.length)fail('열 수가 맞지 않습니다.');
    const [model,part,market,label,title]=r;
    const len=s=>s.replace(/^'(?=[\s\u200b\u200c\u200d]*[=+\-@＝＋－＠])/,'').length;
    if(!model||!part||len(model)>50||len(part)>40||len(title)>250)fail('본체 1~50자, 품번 1~40자, 상품명 250자 이내가 필요합니다.');
    if(!Object.hasOwn(E.regions,market)||!Object.hasOwn(E.labels,label))fail('판매지역 또는 상품표기 코드를 확인하세요.');
    const now=E.assess({model,part,market,label,title});
    let delta='처음 검사';
    if(replay) {
      if(!/^\d{4}\.\d{2}\.\d{2}-r\d{1,4}$/.test(r[5])||!Object.hasOwn(E.states,r[7]))fail('기존 판정코드나 근거판 값이 잘못됐습니다.');
      delta=r[7]!==now.state?'판정 변경 · '+E.states[r[7]][0]+' → '+now.display:r[10]!==urls(now)||r[8]!==now.why||r[9]!==now.action?'설명·출처 변경':r[5]!==D.version?'근거판 갱신 · 판정 동일':'동일';
    }
    return {...now,seq:i+1,inputs:[model,part,market,label,title],delta};
  });
}
const urls=r=>r.refs.map(k=>D.sources[k].url).join(' | ');
const quote=v=>{
  let s=String(v);
  if(/^[\s\u200B\u200C\u200D]*[=+\-@＝＋－＠]/.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
};
const csv=rs=>'\uFEFF'+rs.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
const sample=csv([head,...example]);
const exportRows=rs=>csv([resultHead,...rs.map(r=>[...r.inputs,D.version,r.display,r.state,r.why,r.action,urls(r),r.delta])]);
globalThis.DustCSV={sample,head,csv,parse,exportRows};
})();
