/* 로봇체크 • public manufacturer references only */
(() => {
  const sources = {};
  const source=(key,title,scope,detail,url)=>sources[key]={title,scope,detail,url}
  const ss='https://www.samsung.com/sec/', svc='https://www.samsungsvc.co.kr/shop/product/', mi='https://www.mi.com/';
  const spec=path=>mi+'kr/product/xiaomi-robot-vacuum-'+path+'/specs/';
  source('A','삼성전자서비스 · DJ67-00878A','한국 · 적용표','상품 적용 모델의 로봇청소기 코드 8개만 사용. 비슷한 번호의 B와 구분합니다.',svc+'0000083959');
  source('B','삼성전자서비스 · DJ67-00878B','한국 · 적용표','적용표의 VR 코드 70개를 슬래시 뒤까지 대조합니다. 부품끼리 서로 대체할 수 있다는 뜻은 아닙니다.',svc+'0000079860');
  source('R','삼성전자 · VCA-RDB95B','한국 · 제품군','제트 봇 VR30T85*, VR50C95* 및 스팀 VR7MD9*, VR*0F01* 조건. 한국판의 확인된 모델에만 적용합니다.',ss+'living-accessories/accessory-vca-rdb95b-d2c/VCA-RDB95B/');
  source('AD','삼성전자 · VCA-ADB95B','한국 · 다른 제품군','제트 청정스테이션용 VS·VCA-SA 계열입니다. 로봇청소기용 RDB와 코드 한 글자가 다릅니다.',ss+'living-accessories/accessory-vca-adb95b-d2c/VCA-ADB95B/');
  source('X','샤오미 · X10+ 액세서리 사양','한국 · 부품 식별','일회용 먼지 봉투는 B101CN-CHD입니다. 같은 B101CN이라도 물걸레 패드와 브러시는 별도 번호입니다.',spec('x10-plus-accessories'));
  source('G','Xiaomi Global · FAQ 36번','글로벌 · 이름 기준','X10+ 봉투를 사용할 수 있는 모델명 목록입니다. 접속 지역에 따라 홈으로 이동하면 대만판 36번을 보세요.',mi+'global/support/faq/details/KA-709864/');
  source('T','샤오미 대만 · FAQ 36번','대만 · 이름 기준','글로벌 FAQ와 같은 X10+ 봉투 호환 목록을 제공합니다. 한국용 세부 모델의 단독 근거로 쓰지 않습니다.',mi+'tw/support/faq/details/KA-733750/');
  source('H','샤오미 홍콩 · 부품 대조표','홍콩 · 표','일회용 봉투 행에 X10+, X10, X20+가 표시됩니다. 빈칸은 불호환 판정이 아닙니다.',mi+'hk/support/terms/spareparts/');
  source('HX','샤오미 홍콩 · X10+ 부품','홍콩 · 부품 식별','X10+ 일회용 봉투 품번 B101CN-CHD를 확인할 수 있습니다.',mi+'hk/product/xiaomi-robot-vacuum-x10-plus-accessories/specs/');
  const a=["VR50T95935Y","VR50T95935N","VR50T95935B","VR50T95935P","VR50T95935W","VR30T85513P","VR30T85513B","VR30T85513W"];
  const b=["VR30T85514W","VR30T85514C","VR30T85514U","VR50T95936W","VR50T95936C","VR50T95936U","VR50T95936R","VR50T95936H","VR50B9563AE","VR50B9563AG","VR30T85513B","VR30T85513B/WA","VR30T85513K","VR30T85513P","VR30T85513W","VR30T85513W/AA","VR30T85513W/AX","VR30T85513W/AZ","VR30T85513W/BG","VR30T85513W/BZ","VR30T85513W/EU","VR30T85513W/EV","VR30T85513W/GE","VR30T85513W/ME","VR30T85513W/SA","VR30T85513W/SP","VR30T85513W/ST","VR30T85513W/SV","VR30T85513W/SW","VR30T85513W/TL","VR30T85513W/UK","VR30T85513W/WA","VR30T85513W/ZS","VR50B9563A1","VR50B95936H","VR50B95936R","VR50T95735W/AA","VR50T95735W/AZ","VR50T95735W/BZ","VR50T95735W/EU","VR50T95735W/EV","VR50T95735W/GE","VR50T95735W/ME","VR50T95735W/SA","VR50T95735W/ST","VR50T95735W/SW","VR50T95735W/UK","VR50T95735W/WA","VR50T95735W/ZS","VR50T95935B","VR50T95935K","VR50T95935N","VR50T95935P","VR50T95935W","VR50T95935Y","VR7MD97714G/AZ","VR7MD97714G/TR","VR70F00AGG","VR70F00AGH","VR70F00SGG","VR7MD96516G","VR7MD96516H","VR7MD97716G","VR7MD97716H","VR80F01ADG","VR80F01ADH","VR80F01SDG","VR90F01AAG","VR90F01AAH","VR90F01SAG"];
  const packages={
    VR90F01AAG98C:'스팀 울트라',VR90F01AAH98C:'스팀 울트라',VR90F01SAG98C:'스팀 울트라 자동 급배수',VR90F01SAG98CS:'스팀 울트라 자동 급배수 · 리폼비 포함',VR80F01ADH98C:'스팀 플러스'
  };
  Object.entries(packages).forEach(([code,name])=>source(code,'삼성전자 · '+code,'한국 · 패키지','비스포크 AI '+name+' 패키지 코드입니다. 본체 모델과 구분합니다.',ss+'vacuum-cleaners/package-'+code.toLowerCase()+'-d2c/'+code+'/'));
  const xmodels=[
    ['X10+','B101GL','JZ2202'],['X20+','',''],['X20 Pro','D102GL','D102-JZEU'],['X20 Max','D109GL','D109-JZEU'],
    ['5 Pro','OV21GL',''],['5','OV31GL','OV31-JZEU'],['6','PV32GL','PV32-JZEU'],['6 Max','PV11GL','PV11-JZEU']
  ];
  const globalList=['X10','X20+','X20 Pro','X20 Max','5','5 Pro','H50','H50 Pro','6','6 Pro','6 Max'];
  const hk=['X10+','X10','X20+'];
  xmodels.forEach(([name,code,base])=>source('K'+name,'샤오미 · '+name+' 사양','한국 · 기기 식별',(code?'본체 '+code+(base?' · 도크 '+base:''):'국내 모델명 '+name)+'. 봉투 호환은 별도의 자료로 확인합니다.',spec(name.toLowerCase().replace(' ','-').replace('+','-plus'))));
  const parts={
    'VCA-RDB95B':['삼성 · 스팀 / 제트 봇','R'],
    'DJ67-00878B':['삼성 서비스 · B형','B'],
    'DJ67-00878A':['삼성 서비스 · A형','A'],
    'B101CN-CHD':['샤오미 · X10+','X'],
    'VCA-ADB95B':['삼성 · 다른 제품군','AD'],
    'B101CN-TB':['물걸레 패드','X','notbag'],
    'B101CN-BS':['사이드 브러시','X','notbag'],
    'B101CN-ZS':['메인 브러시','X','notbag'],
    'B101CN-ZSZ':['브러시 커버','X','notbag']
  }
  globalThis.DustData={version:'2026.12.16-r2',sources,a,b,packages,xmodels,globalList,hk,parts};
})();

