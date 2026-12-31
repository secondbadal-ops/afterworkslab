(function(){
  const $=id=>document.getElementById(id);
  const region=$('disposal-region'), item=$('disposal-item'), result=$('disposal-result'), source=$('disposal-source');
  const urls={
    gwanak:'https://www.gwanak.go.kr/site/gwanak/08/10803010800002021012201.jsp',
    yeonsu:'https://www.yeonsu.go.kr/main/part/clean/clothes.asp',
    yongin:'https://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1059&q_bbscttSn=20250123104212274',
    other:'https://news.seoul.go.kr/env/archives/571542?listPage=1'
  };
  function clear(){result.textContent='';source.hidden=true;source.removeAttribute('href');}
  [region,item].forEach(el=>{el.addEventListener('input',clear);el.addEventListener('change',clear);});
  $('disposal-run').addEventListener('click',()=>{
    clear();
    const r=region.value,i=item.value;
    if(!Object.hasOwn(urls,r)||!['thin','filled','cover','electric','unknown'].includes(i)){result.textContent='지역과 이불 종류를 선택하세요.';return;}
    let outcome='local_check', text='현재 품목의 배출을 확정할 수 없어요. 의류수거함 투입 전에 관할 시·구청에 문의하세요.';
    if(i==='electric')text='전기요·전기장판·옥매트는 일반 이불과 배출법이 다를 수 있습니다. 관할 지자체의 전기제품·대형폐기물 기준을 따르세요.';
    else if(i==='unknown')text='오염되었거나 종류가 불명확한 이불은 의류수거함에 넣지 말고 관할 지자체의 생활폐기물 배출 안내를 확인하세요.';
    else if(r==='gwanak'&&(i==='thin'||i==='cover')){outcome='collection_candidate';text='관악구 안내상 담요·누비이불·이불커버는 의류수거 대상입니다. 깨끗하고 마른 품목인지, 해당 수거함의 허용 품목인지 확인하세요.';}
    else if(r==='gwanak'&&i==='filled'){outcome='not_collection';text='관악구 안내상 솜이불은 의류수거함에 넣을 수 없습니다. 구청의 대형·생활폐기물 배출 방법을 확인하세요.';}
    else if(r==='yeonsu'&&i==='thin'){outcome='collection_candidate';text='연수구 안내상 세탁한 담요·얇은 이불은 의류수거 대상입니다. 실제 수거함 안내도 확인하세요.';}
    else if(r==='yeonsu'&&i==='filled'){outcome='local_bag';text='연수구 안내상 솜이불은 의류수거함 대상이 아니며 가정사업계 봉투 안내 대상입니다. 크기와 정확한 배출 방법을 먼저 확인하세요.';}
    else if(r==='yongin'&&i==='filled'){outcome='bag_or_bulk';text='용인시 공개 답변은 솜이불을 종량제 봉투에 배출할 수 있고, 어려우면 대형폐기물 접수할 수 있다고 안내합니다. 최신 구체 기준을 확인하세요.';}
    result.textContent=text;
    source.href=urls[r];source.textContent=r==='other'?'서울시 일반 참고 안내 (내 지역 기준은 별도 확인) ↗':'선택 지역 공식 안내 확인 ↗';source.hidden=false;
    if(typeof gtag==='function')gtag('event','blanket_disposal_check',{tool_id:'blanket-check',outcome});
  });
  document.querySelectorAll('[data-disposal-next]').forEach(a=>a.addEventListener('click',()=>{
    if(typeof gtag==='function')gtag('event','disposal_to_size',{tool_id:'blanket-check',destination:a.dataset.disposalNext});
  }));
})();
