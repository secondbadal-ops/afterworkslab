// XLSX subset: values, shared/inline text, serial dates. No formulas evaluated, no external relationships fetched.
import {parseText,advice,nextStep,labels} from './audit.js';
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const crcTable=Uint32Array.from({length:256},(_,j)=>{let v=j;for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);return v>>>0});
function crc(a){let n=-1;for(const c of a)n=(n>>>8)^crcTable[(n^c)&255];return (n^-1)>>>0}
function check(ok,m='지원하지 않거나 손상된 XLSX예요. 값만 UTF-8 CSV로 옮겨 주세요.'){if(!ok)throw Error(m)}
export function unzip(a){
 check(a.length>=22&&a.length<=6291456,'XLSX 크기를 확인하세요 (6MB 이하).');
 const v=new DataView(a.buffer,a.byteOffset,a.length),u=i=>v.getUint16(i,true),w=i=>v.getUint32(i,true);
 let e=a.length-22;
 while(e>=Math.max(0,a.length-65557)&&w(e)!==0x06054b50)e--;
 check(e>=0&&w(e)===0x06054b50&&u(e+20)+e+22===a.length&&u(e+4)===0&&u(e+6)===0&&u(e+10)===u(e+8)&&u(e+10)<=450);
 let p=w(e+16),total=0;const dir=new Map();
 check(p+w(e+12)===e);
 for(let i=0;i<u(e+10);i++){
    check(p+46<=e&&w(p)===0x02014b50&&!(u(p+8)&1));
    const method=u(p+10),checksum=w(p+16),compressed=w(p+20),size=w(p+24),h=w(p+42),name=dec.decode(a.subarray(p+46,p+46+u(p+28)));
    total+=size;check(total<=33554432&&size<=18874368,'압축 해제 크기가 커요. 필요한 열만 CSV로 옮겨 주세요.');
    check([0,8].includes(method)&&!dir.has(name)&&!name.includes('..')&&!name.includes('\\')&&!/vbaProject|macrosheet|embeddings|externalLinks|activeX/i.test(name),'복잡한 개체·외부 연결·매크로가 없는 XLSX나 CSV를 사용하세요.');
    check(h+30<=w(e+16)&&w(h)===0x04034b50&&u(h+8)===method&&dec.decode(a.subarray(h+30,h+30+u(h+26)))===name);
    const start=h+30+u(h+26)+u(h+28);check(start+compressed<=w(e+16));
    dir.set(name,async()=>{
      let bytes=a.subarray(start,start+compressed);
      if(method===8){
        check(typeof DecompressionStream==='function','이 브라우저에서는 XLSX 대신 CSV를 사용하세요.');
        const r=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const out=new Uint8Array(size);let n=0;
        for(;;){
          const {done,value}=await r.read();if(done)break;
          if(n+value.length>size){await r.cancel();check(false)}
          out.set(value,n);n+=value.length;
        }
        check(n===size);bytes=out;
      }
      check(bytes.length===size&&crc(bytes)===checksum);
      const raw=dec.decode(bytes);check(!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(raw));
      return raw;
    });
    p+=46+u(p+28)+u(p+30)+u(p+32);
 }
 check(p===e);return dir;
}
function xml(raw){const x=new DOMParser().parseFromString(raw,'application/xml');check(!x.getElementsByTagName('parsererror').length);return x}
const nodes=(el,key)=>Array.from(el.getElementsByTagNameNS('*',key));
const attr=(el,key)=>el.getAttribute(key);
function rich(el){return nodes(el,'t').filter(p=>['r','is','si'].includes(p.parentElement.localName)).map(p=>p.textContent).join('')}
export async function openBook(buf){
 const files=unzip(buf);
 async function get(k){check(files.has(k));return xml(await files.get(k)())}
 const wb=await get('xl/workbook.xml'),links=await get('xl/_rels/workbook.xml.rels');
 const epoch=['1','true'].includes(nodes(wb,'workbookPr')[0]?.getAttribute('date1904'));
 const strings=files.has('xl/sharedStrings.xml')?nodes(await get('xl/sharedStrings.xml'),'si').map(rich):[];
 const sheets=nodes(wb,'sheet').filter(s=>!attr(s,'state')||attr(s,'state')==='visible').map(sh=>{
    const id=attr(sh,'r:id')||Array.from(sh.attributes).find(x=>x.localName==='id')?.value;
    const link=nodes(links,'Relationship').find(k=>attr(k,'Id')===id);
    check(link&&attr(link,'TargetMode')!=='External');
    const target=attr(link,'Target');const path=target.startsWith('/')?target.slice(1):'xl/'+target;
    check(/^xl\/worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(path));
    return {name:attr(sh,'name'),async read(){
       const doc=await get(path),rows=[];let cellsCount=0,prev=0;
       for(const row of nodes(doc,'row')){
          const n=Number(attr(row,'r')),cells=[];
          check(Number.isInteger(n)&&n>prev&&n<=1048576);prev=n;
          const hidden=['true','1'].includes(attr(row,'hidden'));
          for(const cell of nodes(row,'c')){
             const ref=/^([A-Z]{1,2})(\d+)$/.exec(attr(cell,'r'));check(ref&&+ref[2]===n);
             let i=0;for(const ch of ref[1])i=i*26+ch.charCodeAt(0)-64;i--;
             check(i<120&&++cellsCount<=240000,'120열·24만 셀 이내로 정리해 주세요.');
             check(cells[i]===undefined);
             const type=attr(cell,'t')||'n',v=nodes(cell,'v')[0]?.textContent;
             if(nodes(cell,'f').length||!['inlineStr','s','n','str','d'].includes(type))cells[i]=null;
             else if(type==='s'){check(/^\d+$/.test(v)&&strings[+v]!==undefined);cells[i]=strings[+v]}
             else if(type==='inlineStr')cells[i]=rich(cell);
             else if(v==null||!v.trim())cells[i]='';
             else if(type==='n')cells[i]={num:v};
             else cells[i]=v;
          }
          if(cells.some(c=>c!==undefined&&c!=='')){
             check(!hidden,'숨겨진 행이 있어요. 필터를 해제하고 실제 점검 범위만 새 시트에 복사하세요.');
             rows.push({n,cells:Array.from(cells)});
          }
          check(rows.length<=20022,'최대 20,000행으로 나눠 주세요.');
       }
       check(rows.length>=2,'제목 행과 데이터가 필요해요.');return {rows,epoch};
    }}
 });
 check(sheets.length&&sheets.length<=20,'보이는 시트가 1~20개인 파일만 지원해요.');
 return sheets;
}
// Store-only ZIP for small offline review workbooks; never writes macros, links or formulas.
function zip(parts){
 const local=[],central=[];let pos=0,len=0;
 function head(n,fields){const b=new Uint8Array(n),v=new DataView(b.buffer);for(const [k,x,size] of fields)size===4?v.setUint32(k,x,true):v.setUint16(k,x,true);return b}
 for(const [k,t] of Object.entries(parts)){
   const name=enc.encode(k),bytes=enc.encode(t),hash=crc(bytes),l=bytes.length;
   const a=head(30,[[0,0x04034b50,4],[4,20],[12,33],[14,hash,4],[18,l,4],[22,l,4],[26,name.length]]);
   const b=head(46,[[0,0x02014b50,4],[4,20],[6,20],[14,33],[16,hash,4],[20,l,4],[24,l,4],[28,name.length],[42,pos,4]]);
   local.push(a,name,bytes);central.push(b,name);pos+=a.length+name.length+l;len+=b.length+name.length;
 }
 const k=central.length/2;
 return new Blob([...local,...central,head(22,[[0,0x06054b50,4],[8,k],[10,k],[12,len,4],[16,pos,4]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function workbook(sheets){
 const root='http://schemas.openxmlformats.org/',ss=root+'spreadsheetml/2006/main',rel=root+'officeDocument/2006/relationships',rs=root+'package/2006/relationships',ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const p={};let types='',sr='',wr='';
 sheets.forEach(([name,rows],j)=>{
   const i=j+1,path='worksheets/sheet'+i+'.xml';
   types+='<Override PartName="/xl/'+path+'" ContentType="'+ct+'worksheet+xml"/>';
   sr+='<sheet name="'+esc(name)+'" sheetId="'+i+'" r:id="rId'+i+'"/>';
   wr+='<Relationship Id="rId'+i+'" Type="'+rel+'/worksheet" Target="'+path+'"/>';
   const content=rows.map((r,z)=>'<row r="'+(z+1)+'">'+r.map((v,m)=>{
     const start='<c r="'+String.fromCharCode(m+65)+(z+1)+'" ';
     return typeof v==='number'?start+'t="n"><v>'+v+'</v></c>':start+'t="inlineStr"><is><t>'+esc(v??'')+'</t></is></c>';
   }).join('')+'</row>').join('');
   const widths=rows[0].map((_,n)=>'<col min="'+(n+1)+'" max="'+(n+1)+'" width="'+(n===rows[0].length-1?62:21)+'" customWidth="1"/>').join('');
   p['xl/'+path]='<worksheet xmlns="'+ss+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths+'</cols><sheetData>'+content+'</sheetData><autoFilter ref="A1:'+String.fromCharCode(64+rows[0].length)+rows.length+'"/></worksheet>';
 });
 p['[Content_Types].xml']='<Types xmlns="'+root+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+ct+'sheet.main+xml"/>'+types+'</Types>';
 p['_rels/.rels']='<Relationships xmlns="'+rs+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 p['xl/workbook.xml']='<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><sheets>'+sr+'</sheets></workbook>';
 p['xl/_rels/workbook.xml.rels']='<Relationships xmlns="'+rs+'">'+wr+'</Relationships>';
 return zip(p);
}
export const fixture=(csv,j)=>[labels[j],parseText(csv,j).rows.map(({cells},n)=>cells.map((v,i)=>n&&i===cells.length-1?Number(v):v))];
export function report(out,sources){
 const brief=[['점검 기준','내용'],['범위','단일 점포 · KST 정산예정일 · KRW · 선택 자료 전체 · 빈 자료는 확인 필요'],['의미','상세−일별, 전표−상세. 한쪽만 있으면 0을 대입한 참고 차이일 뿐 미지급액이 아님.'],['한계','입금·세금·정확성 보증 아님. 기준 자료에 함께 빠진 항목은 탐지할 수 없음.'],['보안','주문번호와 임의 항목명은 대체. 날짜·금액·행 번호가 있어 내부용으로 관리.'],['키','주문·항목은 동일 값에 동일한 임시 코드. 이 파일 내에서만 유효.'],['날짜 수',out.days.length],['확인 날짜',out.controls],['상쇄 날짜',out.offsets]];
 sources.forEach((x,i)=>brief.push([labels[i],out.lengths[i]+'행 / 제목 '+x.data.rows[x.map.head].n+'행 / 선택 '+x.map.cols.map(k=>k<0?'없음':(x.fields?x.fields[k].col:k)+1).join('·')+'열 / 부호 '+(x.map.invert?'반전':'유지')]));
 const d=[['예정일','A 일별','B 상세','C 전표','B−A 참고','C−B 참고','표시','다음 확인']], g=[['예정일','주문 코드','항목 코드','상세','전표','전표−상세','표시','다음 확인']], r=[['자료','예정일','원본 행·배열순번','주문 코드','항목 코드','비교 금액']];
 const t=new Map();const cod=(m,v,p)=>{if(!v)return '';if(!m.has(v))m.set(v,p+(m.size+1));return m.get(v)};
 for(const day of out.days){
   d.push([day.d,day.a,day.b,day.c,day.ab,day.bc,day.notes.join(' · ')||'차이 없음',advice(day)]);
   for(const group of day.groups)g.push([day.d,group.orderCode,cod(t,group.t,'T'),group.b,group.c,group.delta,group.notes.join(' · ')||(out.erp?'차이 없음':'상세 집계'),nextStep(group)]);
   day.rows.forEach((xs,j)=>xs.forEach(a=>r.push([labels[j],a.d,a.n,a.orderCode||'',cod(t,a.t,'T'),a.a])));
 }
 const sh=[['후보 ID','구분','주문 코드','항목 코드','자료','예정일','원본 행 번호','금액 구성','합계']];
 const cand=new Map();
 for(const day of out.days)for(const group of day.groups)if(group.shift){
   if(!cand.has(group.shift.id))cand.set(group.shift.id,{multi:group.shift.multi,groups:[]});
   cand.get(group.shift.id).groups.push(group);
 }
 for(const [id,c] of cand)for(const group of c.groups){
   const side=group.rows[0].length?0:1,xs=group.rows[side];
   sh.push([id,c.multi?'복수 후보':'1:1 후보',group.orderCode,cod(t,group.t,'T'),side?'전표':'상세',group.d,xs.map(a=>a.n).join(', '),xs.map(a=>a.a).join(', '),side?group.c:group.b]);
 }
 if(sh.length===1)sh.push(['후보 없음','','','','','','','','']);
 return workbook([['점검 요약',brief],['날짜별',d],['구성별',g],['날짜 불일치 후보',sh],['원본 행 참조',r]]);
}

