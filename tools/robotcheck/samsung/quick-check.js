/* Brand-guide checker uses the site's existing manufacturer evidence engine. */
(() => {
'use strict';
const form=document.getElementById('samsung-bag-quick-form');
const link=document.getElementById('quick-bag-offer');
const hint=document.getElementById('quick-offer-hint');
const result=document.getElementById('quick-bag-result');
const next=document.getElementById('quick-bag-next');
const model=document.getElementById('quick-machine');
const part=document.getElementById('quick-part');
const region=document.getElementById('quick-region');
const label=document.getElementById('quick-label');
function reset(){
  link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.tabIndex=-1;
  link.hidden=true;next.hidden=true;hint.hidden=false;result.textContent='';
}
reset();
form.addEventListener('input',reset);
form.addEventListener('change',reset);
form.addEventListener('submit',e=>{
  e.preventDefault();reset();
  if(!model.value.trim()||!part.value.trim()){result.textContent='본체 모델명과 봉투 품번을 모두 입력하세요.';return;}
  const m=DustEngine.identify(model.value);
  if(!m.sm||!m.known||Object.hasOwn(DustData.packages,m.r)){
    result.textContent='삼성 본체 라벨 전체가 확인되지 않았습니다. 패키지·스테이션 번호가 아닌 본체 모델명을 확인하세요.';return;
  }
  const r=DustEngine.assess({model:model.value,part:part.value,market:region.value,label:label.value,title:''});
  result.textContent=r.display+' — '+r.why+' '+r.action;
  const eligible=r.state==='line'&&r.part==='VCA-RDB95B'&&r.market==='KR'&&r.label==='OEM'&&!m.r.includes('/');
  if(eligible){
    link.href=link.dataset.href;link.removeAttribute('aria-disabled');link.removeAttribute('tabindex');
    link.hidden=false;hint.hidden=true;next.hidden=false;
  }
  if(typeof window.gtag==='function')window.gtag('event','samsung_bag_quick_check',{tool_id:'robotcheck',placement:'samsung_guide',outcome:eligible?'purchase_ready':r.state});
});
})();
