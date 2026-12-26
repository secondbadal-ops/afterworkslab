import fs from 'node:fs';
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
if(bad.length){console.error('preflight FAIL',bad);process.exit(1)}
console.log('preflight OK');
