import {readRevision,capture,bridge,proposalBody,proposalHTML,limits} from './revision.js';
import {sample} from './engine.js';
export function bindRevision({byId,getCurrent,save}){
 const $=byId;
 let token=0,former=null,pair=null;
 const msg=s=>{$('revMsg').textContent=s;};
 function resetPreview(){
   pair=null;$('revPreview').hidden=true;$('revBody').replaceChildren();
   $('revExport').disabled=true;
 }
 function clearBasis(){
   former=null;$('revAlign').checked=false;$('revAlignLabel').hidden=true;
   $('revBasisLabel').textContent='이전 기준 없음';
 }
 function invalidate(drop=false,price=true){
   token++;resetPreview();
   if(price)$('revConfirm').checked=false;
   if(drop)clearBasis();
   msg('선택한 상황 또는 가격이 바뀌었어요. 고객용 안내서를 다시 비교해 주세요.');
 }
 function get(){
   const cur=getCurrent();
   if(!cur)throw Error('현재 견적과 참석 상황을 먼저 계산해 주세요.');
   return capture(cur.form,cur.count,cur.example,$('revConfirm').checked);
 }
 function load(old,next){
   if(old.example!==next.example)throw Error('가상 예시와 실제 입력을 섞지 않아요.');
   former=old;
   $('revBasisLabel').textContent=old.example?'이전 기준: 가상 견적':'이전 기준: 이 탭에 열려 있음';
   $('revAlignLabel').hidden=false;$('revAlign').checked=false;
   msg('두 번의 A·B홀이 각각 같은 곳인지 확인한 뒤 비교하세요.');
 }
 $('revConfirm').onchange=()=>{token++;resetPreview();msg('가격 기준을 확인한 뒤 비교하세요.')};
 $('revAlign').onchange=()=>{token++;resetPreview();msg('같은 A·B 기준으로 비교하세요.')};
 $('revClear').onclick=()=>{token++;clearBasis();resetPreview();msg('이전 기준을 비웠어요.')};
 $('revOpen').onclick=()=>$('revFile').click();
 $('revFile').onchange=async()=>{
   const f=$('revFile').files?.[0];$('revFile').value='';if(!f)return;
   token++;const key=token;clearBasis();resetPreview();
   try{
     if(f.size>limits.revision)throw Error('이전 기준 파일은 16KB 이하 JSON만 열어요.');
     const old=readRevision(await f.text());
     if(key===token)load(old,get());
   }catch(e){if(key===token)msg(e.message);}
 };
 $('revKeep').onclick=()=>{
   try{
     const v=get();
     save(new Blob([JSON.stringify(v,null,2)],{type:'application/json'}),'GuestClause-private-basis.json');
     msg('개인 작업용 기준 파일을 만들었어요. 나이 가정과 입력 가격이 있으므로 고객에게 보내지 마세요.');
   }catch(e){msg(e.message);}
 };
 $('revDemo').onclick=()=>{
   token++;resetPreview();clearBasis();
   try{
     const cur=getCurrent();
     if(!cur?.example)throw Error('먼저 가상 예시를 열어 주세요.');
     $('revConfirm').checked=true;
     const old=structuredClone(sample);old.venues[0].adult=73000;old.venues[1].high=11;
     const n=cur.form.groups.map(g=>g.n);
     const oldCount=old.groups.map((g,i)=>Math.min(n[i]??0,g.n,cur.count[i]??0));
     if(oldCount[2]>0)oldCount[2]--;
     load(capture(old,oldCount,true,true),get());
     $('revAlign').checked=true;
     draw();
   }catch(e){msg(e.message);}
 };
 function draw(){
   resetPreview();
   try{
     const cur=get();
     if(!former)throw Error('이전 기준 JSON을 넣거나 가상 변경 예시를 열어 주세요.');
     const yes=$('revAlign').checked;
     bridge(former,cur,yes);
     $('revBody').innerHTML=proposalBody(former,cur,yes);
     pair={former,cur};$('revPreview').hidden=false;$('revExport').disabled=false;
     msg('고객용 안내서 준비 완료. 보이는 숫자를 확인하고 파일로 저장하세요.');
   }catch(e){msg(e.message);}
 }
 $('revCompare').onclick=draw;
 $('revExport').onclick=()=>{
   if(!pair)return;
   save(new Blob([proposalHTML(pair.former,pair.cur,true)],{type:'text/html;charset=utf-8'}),'GuestClause-'+(pair.cur.example?'example':'client')+'-revision.html');
   msg('안내서를 만들었어요. 열어서 확인한 뒤 직접 전달하거나 인쇄로 PDF를 저장하세요.');
 };
 return {invalidate};
}
