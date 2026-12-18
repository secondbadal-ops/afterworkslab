// Cloudflare Pages Function. Secrets, approvals, and the private KV binding are server-side only.
import catalog from '../../../awl-leads/catalog.js';
const origin='https://afterworkslab.com';
const version='2026-12-lead-1';
const encoder = new TextEncoder();
const response = (status, data={received:false}) => new Response(JSON.stringify(data), {
  status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer',
    'Cross-Origin-Resource-Policy':'same-origin'}
});
const mail = s => typeof s==='string' && s.length<=254 && s.split('@')[0].length<=64 &&
  /^[A-Za-z0-9_+%-]+(?:\.[A-Za-z0-9_+%-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,63}$/.test(s);
const approved = (env,slug) =>
  env.AWL_LEAD_OPEN?.split(',').map(s=>s.trim()).includes(slug) &&
  env.AWL_LEAD_APPROVAL === version &&
  typeof env.AWL_INBOX?.put === 'function' &&
  typeof env.AWL_LEAD_SECRET==='string' && env.AWL_LEAD_SECRET.length >= 40 &&
  typeof env.AWL_LEAD_CONTROLLER==='string' && /^[가-힣a-zA-Z0-9(). &_-]{2,70}$/.test(env.AWL_LEAD_CONTROLLER.trim()) &&
  mail(env.AWL_LEAD_CONTACT) && !/@(?:example\.(?:org|net|com)|[^@]+\.(?:invalid|test))$/i.test(env.AWL_LEAD_CONTACT) &&
  typeof env.AWL_LEAD_POLICY==='string' && /^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/?$/.test(env.AWL_LEAD_POLICY);
async function read(request) {
  const limit=1400;
  if (Number(request.headers.get('Content-Length')||'0')>limit || !request.body) return null;
  const reader=request.body.getReader(), buf=new Uint8Array(limit);
  let used=0;
  while (true) {
    const {done,value}=await reader.read();
    if (done) break;
    if (used+value.length>limit) { await reader.cancel();return null; }
    buf.set(value,used);used+=value.length;
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,used)));
}
function valid(data, product) {
  return data && typeof data==='object' && !Array.isArray(data)
    && Object.keys(data).sort().join(',')==='consent,email,goal,intent,scale,stamp'
    && data.consent===true && mail(data.email)
    && [['scale','sizes'],['goal','goals'],['intent','intent']].every(([k,p]) =>
      typeof data[k]==='string' && /^[0-9]$/.test(data[k]) && product[p][+data[k]]!==undefined)
    && typeof data.stamp==='string' && /^\d{13}\.[0-9a-f-]{36}\.[a-f0-9]{64}$/.test(data.stamp);
}
const hex = bytes=>Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
const raw = h=>Uint8Array.from(h.match(/../g).map(x=>parseInt(x,16)));
async function run({request, params, env}) {
  const {product:slug}=params;
  const url=new URL(request.url);
  if(!Object.hasOwn(catalog,slug) || url.origin!==origin || url.pathname!=='/api/awl-interest/'+slug || url.search)
    return response(404);
  const method=request.method;
  if (!['GET','POST'].includes(method)) return response(405);
  if (!approved(env,slug)) return response(503,{active:false});
  if (request.headers.has('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site')!=='same-origin')
    return response(403);
  const product=catalog[slug];
  const policy=env.AWL_LEAD_POLICY, controller=env.AWL_LEAD_CONTROLLER.trim(), contact=env.AWL_LEAD_CONTACT;
  const key=await crypto.subtle.importKey('raw',encoder.encode(env.AWL_LEAD_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const context=block=>encoder.encode(JSON.stringify([version,slug,product,controller,policy,contact,block]));
  if (method==='GET') {
    const block=Date.now()+'.'+crypto.randomUUID();
    const tag=await crypto.subtle.sign('HMAC',key,context(block));
    return response(200,{active:true,version,slug,controller,contact,policy,stamp:block+'.'+hex(tag)});
  }
  if (request.headers.get('Origin')!==origin) return response(403);
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')||'')) return response(415);
  let d;
  try{d=await read(request);}catch{return response(400);}
  if (!valid(d,product)) return response(422);
  const [ts,nonce,sig]=d.stamp.split('.');
  const age=Date.now()-Number(ts);
  if (age<0 || age>20*60*1000 || !await crypto.subtle.verify('HMAC',key,raw(sig),context(ts+'.'+nonce))) return response(409);
  // A retry of the same signed form and exact choices addresses the same KV row.
  const signed=await crypto.subtle.sign('HMAC',key,encoder.encode(JSON.stringify(['receipt',slug,nonce,d.email,d.scale,d.goal,d.intent])));
  const ticket=hex(signed).slice(0,20).toUpperCase();
  const record={slug,version,ticket,plan:product.plan,proposed:product.price,email:d.email,scale:product.sizes[d.scale],
    goal:product.goals[d.goal],intent:product.intent[d.intent],consent:true,receivedAt:new Date().toISOString()};
  await env.AWL_INBOX.put('lead:'+slug+':'+ticket,JSON.stringify(record),{expiration:Math.floor(Number(ts)/1000)+14*86400});
  return response(201,{received:true,slug,ticket});
}
export async function onRequest(context) {
  try {return await run(context);} catch {return response(502);}
}
