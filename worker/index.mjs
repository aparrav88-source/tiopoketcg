// Optional Cloudflare Worker. Key remains in a Worker secret; never in frontend.
const safe=/^[\p{L}\p{N} ./'’_:+&()-]{1,120}$/u;
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
const num=s=>String(s||'').toUpperCase().replace(/^([A-Z]*)0+(?=\d)/,'$1');
const numberPart=s=>String(s).split('/')[0];
const reply=(body,status=200,origin='')=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});
export function validate(url){
 const u=new URL(url),code=u.searchParams.get('code')||'',number=u.searchParams.get('number')||'',name=u.searchParams.get('name')||'',set=u.searchParams.get('set')||'';
 if(!/^[A-Za-z0-9.-]{1,16}$/.test(code)||!/^[A-Za-z0-9-]{1,16}(\/[A-Za-z0-9-]{1,16})?$/.test(number)||!safe.test(name)||!safe.test(set))return;
 return {code,number,name,set};
}
export function exactMatch(rows,q){
 if(!Array.isArray(rows))return;
 const candidates=rows.filter(x=>{
  const m=String(x?.code||'').match(/^\s*([A-Za-z0-9.-]+)\s+([A-Za-z0-9-]+)(?:\/([A-Za-z0-9-]+))?\s*$/);
  return x?.type==='card'&&x.game?.id==='pokemon'&&/^\d{1,12}$/.test(String(x.id))&&m&&norm(m[1])===norm(q.code)&&num(m[2])===num(numberPart(q.number))&&(!m[3]||!q.number.includes('/')||num(m[3])===num(q.number.split('/')[1]))&&norm(x.set?.code)===norm(q.code)&&norm(x.set?.name)===norm(q.set)&&norm(x.name)===norm(q.name);
 });
 return candidates.length===1?candidates[0]:undefined;
}
const monthKey=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit'}).format(new Date());
export async function queryOfficial(q,key,fetcher=fetch){
 const search=new URL('https://api.tcgmatch.cl/v1/marketplace/cards');
 search.searchParams.set('q',q.code+' '+numberPart(q.number));search.searchParams.set('game','pokemon');search.searchParams.set('type','card');search.searchParams.set('limit','100');
 const read=async url=>fetcher(url,{headers:{Authorization:'Bearer '+key,Accept:'application/json'},signal:AbortSignal.timeout(6500)});
 const error=async r=>{if(r.status!==429)return {status:'unavailable'};const e=await r.json().catch(()=>null);return {status:e?.error?.code==='quota_exceeded'?'quota':'busy'}};
 const a=await read(search);
 if(!a.ok)return error(a);
 const row=exactMatch((await a.json()).data,q);if(!row)return {status:'not_found'};
 if(fetcher===fetch)await new Promise(r=>setTimeout(r,1100));
 const b=await read('https://api.tcgmatch.cl/v1/marketplace/cards/'+row.id+'/price');
 if(!b.ok)return error(b);
 const d=(await b.json()).data;
 if(String(d?.card_id)!==String(row.id)||d?.currency!=='CLP')return {status:'unavailable'};
 if(d.market==null)return {status:'empty'};
 const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
 if(!positive(d.market))return {status:'unavailable'};
 return {status:'ok',currency:'CLP',id:Number(row.id),market:d.market,low:positive(d.low)?d.low:null,high:positive(d.high)?d.high:null,cache:b.headers.get('X-Cache'),age:b.headers.get('Age'),checkedAt:new Date().toISOString()};
}
export class BudgetGate{
 constructor(state,env){this.state=state;this.env=env;this.running=false;this.last=0}
 async fetch(req){
  const q=validate(req.url);if(!q)return reply({status:'invalid'},400);
  const cacheKey='quote:'+norm(q.code)+':'+norm(q.number)+':'+norm(q.name)+':'+norm(q.set);
  const cached=await this.state.storage.get(cacheKey);
  if(cached&&Date.now()-cached.savedAt<(cached.data.status==='ok'?24*3600000:3600000))return reply({...cached.data,localCache:true},cached.data.status==='ok'?200:404);
  if(!this.env.TCGMATCH_API_KEY)return reply({status:'unavailable'},503);
  if(this.running||Date.now()-this.last<1500)return reply({status:'busy'},429);
  this.running=true;
  try{
   const month=monthKey(),max=Math.min(900,Math.max(0,Number(this.env.MONTHLY_BUDGET)||900));
   const reserved=await this.state.storage.transaction(async tx=>{const current=await tx.get('budget');const used=current?.month===month?current.used:0;if(used+4>max)return false;await tx.put('budget',{month,used:used+4});return true});
   if(!reserved)return reply({status:'quota'},429);
   const data=await queryOfficial(q,this.env.TCGMATCH_API_KEY);
   if(['ok','empty','not_found'].includes(data.status))await this.state.storage.put(cacheKey,{savedAt:Date.now(),data});
   return reply(data,data.status==='ok'?200:['quota','busy'].includes(data.status)?429:data.status==='unavailable'?503:404);
  }catch{return reply({status:'unavailable'},503)}
  finally{this.last=Date.now();this.running=false}
 }
}
export default {async fetch(req,env){
 const origin=req.headers.get('Origin');
 if(origin!==env.ALLOWED_ORIGIN)return reply({status:'forbidden'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, OPTIONS','Cache-Control':'no-store','Vary':'Origin'}});
 if(req.method!=='GET'||!validate(req.url))return reply({status:'invalid'},400,origin);
 const res=await env.GATE.get(env.GATE.idFromName('tcgmatch-monthly')).fetch(req);
 return new Response(res.body,{status:res.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Vary':'Origin'}});
}};
