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
if(bad.length){console.error('preflight FAIL',bad);process.exit(1)}
console.log('preflight OK');
