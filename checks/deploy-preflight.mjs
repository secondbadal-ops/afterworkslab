import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const bad=[];
const consumables=['airfilter-check','waterfilter-check','capsule-check','toothbrush-check','robotcheck','blanket-check'];
for(const f of process.argv.slice(2)){
  if(!fs.existsSync(f)||fs.statSync(f).size===0){bad.push(f+' missing/empty');continue}
  if(f.endsWith('.html')){
    const s=fs.readFileSync(f,'utf8');
    if(s.trim().length<200)bad.push(f+' too small');
    const m=f.match(/^tools\/([^/]+)\/(.*\/)?index\.html$/);
    if(m&&consumables.includes(m[1])){
      const dir=f.slice(0,-'index.html'.length);
      const expected='https://afterworkslab.com/'+dir;
      const cans=[...s.matchAll(/<link[^>]+rel=["']canonical["'][^>]*>/gi)].map(x=>x[0].match(/href=["']([^"']+)["']/i)?.[1]);
      if(cans.length!==1||cans[0]!==expected)bad.push(f+' canonical expected '+expected+' got '+JSON.stringify(cans));
      const scripts=[...s.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi)];
      scripts.forEach((sc,i)=>{try{new vm.Script(sc[1])}catch(e){bad.push(f+' inline script '+(i+1)+' syntax '+e.message)}});
      const og=s.match(/<meta[^>]+property=["']og:url["'][^>]*>/i)?.[0].match(/content=["']([^"']+)["']/i)?.[1];
      if(og&&og!==expected)bad.push(f+' og:url expected '+expected+' got '+og);
    }
  }
}

function walk(d){if(!fs.existsSync(d))return[];return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)])}
function resolveRef(from,ref){ref=ref.split(/[?#]/)[0];if(!ref||/^(https?:)?\/\//.test(ref)||ref.startsWith('data:'))return null;return ref.startsWith('/')?ref.slice(1):path.normalize(path.join(path.dirname(from),ref))}
const seen=new Set();
function checkJs(file,from){const key=file;if(seen.has(key))return;seen.add(key);if(!fs.existsSync(file)||fs.statSync(file).size===0){bad.push(from+' -> '+file+' missing/empty');return}const js=fs.readFileSync(file,'utf8');for(const m of js.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)){const r=resolveRef(file,m[1]);if(r)checkJs(r,file)}}
for(const c of consumables){for(const f of walk('tools/'+c).filter(x=>x.endsWith('.html'))){const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)){const r=resolveRef(f,m[1]);if(r)checkJs(r,f)}}}

const lgPairs={AGM75449901:'jKNYwntekm',AGM75450001:'jKQnPKHFUi',AGM30040101:'jLcjkwdks0',AGM30063801:'jLh6bQH28O'};
const lgFiles={'tools/waterfilter-check/index.html':Object.keys(lgPairs),'tools/waterfilter-check/wd100aw/index.html':['AGM75449901','AGM75450001'],'tools/waterfilter-check/wd520acb/index.html':['AGM30040101','AGM30063801']};
for(const [f,products] of Object.entries(lgFiles)){if(!fs.existsSync(f)){bad.push(f+' missing');continue}const s=fs.readFileSync(f,'utf8');const anchors=[...s.matchAll(/href=["']https:\/\/link\.coupang\.com\/a\/([A-Za-z0-9]+)["'][^>]*data-product=["'](AGM\d+)["']/g)].map(m=>[m[2],m[1]]);for(const product of products){const got=anchors.filter(a=>a[0]===product).map(a=>a[1]);if(got.length!==1||got[0]!==lgPairs[product])bad.push(f+' '+product+' expected '+lgPairs[product]+' got '+JSON.stringify(got))}for(const [product,id] of anchors){if(lgPairs[product]&&lgPairs[product]!==id)bad.push(f+' '+product+' wrong link '+id)}}

const capFile='tools/capsule-check/index.html';
if(!fs.existsSync(capFile))bad.push(capFile+' missing');else{const s=fs.readFileSync(capFile,'utf8');
 const need=[['fillCalc def',/function fillCalc\(/],['fillCalc 32200,50',/fillCalc\(32200,50\)/],['fillCalc 18530,30',/fillCalc\(18530,30\)/],['fillCalc 40000,40',/fillCalc\(40000,40\)/],['fillCalc 27940,40',/fillCalc\(27940,40\)/],['fillCalc 37410,54',/fillCalc\(37410,54\)/],['saveMachine',/saveMachine/],['deleteMachine',/deleteMachine/],['awl-capsule-machine',/awl-capsule-machine/],['trackOfferView def',/function trackOfferView\(/],['trackOfferView call',/trackOfferView\(\);/],['IntersectionObserver',/IntersectionObserver/],['affiliate_offer_view',/affiliate_offer_view/],['candSys',/candSys/],['candVerdict',/candVerdict/],['cand change',/candSys'\);if\(!sel\)return;sel\.addEventListener\('change'/]];
 for(const [n,re] of need)if(!re.test(s))bad.push(capFile+' capsule feature missing '+n);}
if(bad.length){console.error('preflight FAIL',bad);process.exit(1)}
console.log('preflight OK');
