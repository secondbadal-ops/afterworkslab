import fs from 'node:fs';
const bad=[];
for(const f of process.argv.slice(2)){if(!fs.existsSync(f)||fs.statSync(f).size===0)bad.push(f+' missing/empty');else if(f.endsWith('.html')&&fs.readFileSync(f,'utf8').trim().length<200)bad.push(f+' too small');}
if(bad.length){console.error('preflight FAIL',bad);process.exit(1)}
console.log('preflight OK');
