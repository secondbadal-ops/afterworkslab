/* Model redirects carry a fixed public example only. No visitor data leaves this page. */
(() => {
'use strict';
const single=new Map([
 ['steam-ultra','VR90F01AAG'],['steam-set','VR90F01AAG98C'],['steam-pipe','VR90F01SAG'],
 ['jet-white','VR30T85513W'],['jet-b','VR30T85513B'],['jet-p','VR30T85513P'],['jet-eu','VR30T85513W/EU']
]);
const kits=new Map([['x20-pro',''],['plus-pro','X20+'],['max-pro','X20 Max']]);
function seed(query,view){
 const q=new URLSearchParams(query), k=q.get('model');
 if(q.getAll('model').length!==1)return null;
 if(view==='single'&&single.has(k))return {model:single.get(k),region:k==='jet-eu'?'UNKNOWN':'KR'};
 if(view==='kit'&&kits.has(k))return {model:'X20 Pro',other:kits.get(k),cover:k==='max-pro'};
 return null;
}
function link(raw){
 const m=DustEngine.identify(raw);
 if(!m.known)return null;
 if(m.sm&&['VR90F01AAG','VR90F01AAG98C','VR90F01SAG','VR90F01SAG98C'].includes(m.r))return {url:'samsung/vr90f01aag/',text:'스팀 울트라 본체와 패키지 번호 구분하기'};
 if(m.sm&&['VR30T85513W','VR30T85513B','VR30T85513P','VR30T85513W/EU'].includes(m.r))return {url:'samsung/vr30t85513w/',text:'제트 봇 A·B형과 /EU 차이 보기'};
 if(['X20 Pro','X20+','X20 Max'].includes(m.xn))return {url:'xiaomi/x20-pro/',text:'X20 시리즈 필터·커버도 비교하기'};
 return null;
}
// Only official product records that match a domestic individual model, not paid promotions.
function official(r){
 if(r.state!=='exact'||r.market!=='KR'||r.label!=='OEM')return null;
 const key=new Map([['DJ67-00878A','A'],['DJ67-00878B','B'],['B101CN-CHD','X']]).get(r.part);
 if(!key||!r.refs?.includes(key))return null;
 return {url:DustData.sources[key].url,text:key==='X'?'샤오미 공식 봉투 사양 확인':'삼성전자서비스 적용표·판매 상태 확인'};
}
globalThis.DustGuide=Object.freeze({seed,link,official});
})();
