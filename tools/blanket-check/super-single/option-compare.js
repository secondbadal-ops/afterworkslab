import { judge } from '../core.js';
const $=id=>document.getElementById(id);
const form=$('ss-option-form'),out=$('ss-option-result'),next=$('ss-option-next');
const bedFields=['bed','bedW','bedL','bedHeight'].map($);
const fmt=n=>new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2}).format(n);
function clear(){out.replaceChildren();next.hidden=true;}
function add(text){const p=document.createElement('p');p.textContent=text;out.append(p);}
form.addEventListener('input',clear);
for(const el of bedFields){el.addEventListener('input',clear);el.addEventListener('change',clear);}
form.addEventListener('submit',e=>{
  e.preventDefault();clear();
  const bw=$('bedW').valueAsNumber,bl=$('bedL').valueAsNumber,height=$('bedHeight');
  const h=height.value===''?null:height.valueAsNumber;
  try{
    if(height.validity.badInput||(h!==null&&(!Number.isFinite(h)||h<5||h>150)))throw new Error('침대 높이는 5~150cm 또는 빈칸으로 입력하세요.');
    const rows=['a','b'].map(k=>{
      const w=$('ss-'+k+'w').valueAsNumber,l=$('ss-'+k+'l').valueAsNumber;
      const price=$('ss-'+k+'p');
      const p=price.value===''?null:price.valueAsNumber;
      if(price.validity.badInput||(p!==null&&(!Number.isInteger(p)||p<1||p>10000000)))throw new Error('결제액은 1~10,000,000원 정수 또는 빈칸으로 입력하세요.');
      const r=judge(bw,bl,w,l);
      const floor=h===null?null:h-Math.max(r.dropEach,r.footExtra,0);
      const suitable=r.dropEach>=15&&r.dropEach<=25&&r.footExtra>=0&&(floor===null||floor>0);
      return {k:k.toUpperCase(),w,l,p,r,floor,suitable};
    });
    for(const {k,w,l,p,r,floor,suitable} of rows){
      const clearance=floor===null?'높이 미입력: 바닥 닿음 미확인':floor>0?'최소 바닥 여유 약 '+fmt(floor)+'cm':floor===0?'바닥에 닿을 수 있음':'바닥에 약 '+fmt(-floor)+'cm 닿을 수 있음';
      const side=r.dropEach<0?'폭 '+fmt(-2*r.dropEach)+'cm 부족':'한쪽 '+fmt(r.dropEach)+'cm';
      const foot=r.footExtra<0?'길이 '+fmt(-r.footExtra)+'cm 부족':'발쪽 여유 '+fmt(r.footExtra)+'cm';
      add(k+' '+fmt(w)+'×'+fmt(l)+'cm · '+r.label+' · '+side+' · '+foot+' · '+clearance+' · '+(suitable?'비교 기준 충족':'비교 기준 벗어남')+(p===null?' · 가격 미입력':' · 결제 '+fmt(p)+'원'));
    }
    const eligible=rows.filter(x=>x.suitable);
    if(eligible.length===0)add('두 후보 모두 비교 기준을 충족하지 않아요. 상품의 실측 크기를 다시 확인하세요.');
    else if(eligible.length===1)add('치수 비교 기준으로는 후보 '+eligible[0].k+'가 맞습니다.'+(h===null?' 침대 높이를 넣으면 바닥 여유까지 확인할 수 있어요.':''));
    else if(rows.every(x=>x.p!==null)){
      const dif=rows[0].p-rows[1].p;
      add(dif===0?'두 후보 모두 치수 기준 충족, 결제액 동일.':'두 후보 모두 치수 기준 충족. 후보 '+(dif<0?'A':'B')+'의 결제액이 '+fmt(Math.abs(dif))+'원 낮아요.');
    }else add('두 후보 모두 치수 기준 충족. 최종 결제액을 두 개 모두 입력하면 가격을 비교해요.');
    next.hidden=eligible.length===0;
    if(typeof window.gtag==='function')window.gtag('event','ss_option_compare',{tool_id:'blanket-check',placement:'ss_guide',fit_count:eligible.length});
  }catch(err){clear();add(err.message);}
});
