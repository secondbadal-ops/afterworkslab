/* Direct links only on verified, domestic, manually entered matches. No network calls. */
(() => {
'use strict';
const site='https://afterworkslab.com/tools/robotcheck/';
const approved=[];
const keys=new Map([['DJ67-00878A','A'],['DJ67-00878B','B'],['B101CN-CHD','X']]);
const time=t=>typeof t==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t.slice(0,-1)+'.000Z'?Date.parse(t):NaN;
function urlOK(url){
  if(typeof url!=='string'||!/^(?:https:\/\/link\.coupang\.com\/a\/[A-Za-z0-9_-]{4,64})$/.test(url))return false;
  try{return new URL(url).href===url;}catch{return false;}
}
function valid(row,now){
  if(!row||!keys.has(row.sku)||!urlOK(row.href)||!Number.isFinite(now))return false;
  const start=time(row.start),end=time(row.end);
  return start<=now&&now<end&&end-start<=7*86400000;
}
function eligible(r){
  if(!r||r.state!=='exact'||r.market!=='KR'||r.label!=='OEM'||!keys.has(r.part)||typeof r.title!=='string')return false;
  // Do not infer an ad's eligibility from unstructured seller copy, even when
  // the manufacturer's reference would still be shown.
  if(r.title.trim()!==''&&r.title.trim().toUpperCase()!==r.part)return false;
  const model=DustEngine.identify(r.model);
  if(!model.known||!Array.isArray(r.refs)||!r.refs.includes(keys.get(r.part))||!DustGuide.official(r))return false;
  if(r.part==='B101CN-CHD'&&model.xn!=='X10+')return false;
  if(r.part!=='B101CN-CHD'&&(!model.sm||model.r.includes('/')||Object.hasOwn(DustData.packages,model.r)))return false;
  const fresh=DustEngine.assess(r);
  return fresh.state==='exact'&&fresh.part===r.part&&fresh.canonical===r.canonical&&!!DustGuide.official(fresh);
}
function lookup(rows,r,page,now){
  if(page!==site||!Array.isArray(rows)||!rows.length||rows.length>keys.size||!eligible(r))return null;
  if(rows.some(v=>!v||!keys.has(v.sku))||new Set(rows.map(v=>v.sku)).size!==rows.length||new Set(rows.map(v=>v.href)).size!==rows.length)return null;
  return rows.find(v=>v.sku===r.part&&valid(v,now))||null;
}
function attach(box,r,current){
  const nothing=()=>{};
  const where=()=>location.origin+location.pathname;
  const selected=()=>current()&&(!location.hash||location.hash==='#match')&&lookup(approved,r,where(),Date.now());
  const row=selected();
  if(!row)return nothing;
  const area=document.createElement('aside'),label=document.createElement('strong'),message=document.createElement('p'),link=document.createElement('a');
  area.className='purchaseNotice';
  area.setAttribute('aria-label','제휴 구매 안내');
  label.textContent='광고 · 쿠팡 파트너스';
  message.id='partnerDisclosure';
  message.textContent='이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';
  link.textContent=row.sku+' 정품 옵션 보기 · 쿠팡 ↗';
  link.setAttribute('aria-describedby',message.id);
  link.setAttribute('aria-label',row.sku+' 정품 옵션 보기 · 쿠팡 · 제휴 광고, 새 창');
  link.target='_blank';link.rel='sponsored nofollow noopener noreferrer';
  link.referrerPolicy='no-referrer';
  link.href=row.href;
  area.append(label,message,link);box.append(area);
  const timer=setTimeout(detach,Math.max(0,time(row.end)-Date.now()));
  let detached=false;
  function detach(){
    if(detached)return;
    detached=true;
    clearTimeout(timer);
    link.removeAttribute('href');area.remove();
    window.removeEventListener('pageshow',verify);
    window.removeEventListener('hashchange',verify);
    document.removeEventListener('visibilitychange',verify);
  }
  function verify(e){
    if(detached||selected()!==row||link.href!==row.href){
      if(e.cancelable)e.preventDefault();
      detach();
    }
  }
  for(const key of ['click','auxclick','contextmenu','pointerdown','dragstart','focus'])link.addEventListener(key,verify);
  window.addEventListener('pageshow',verify);
  window.addEventListener('hashchange',verify);
  document.addEventListener('visibilitychange',verify);
  return detach;
}
globalThis.DustPurchase=Object.freeze({attach});
if(typeof module==='object'&&module.exports)module.exports={lookup,valid,urlOK,time,site,keys};
})();
