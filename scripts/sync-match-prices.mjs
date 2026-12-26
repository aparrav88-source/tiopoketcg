/**
 * Limited synchronization of factual prices displayed by public TCGmatch
 * catalog pages. No private endpoints, authentication, listing data or images.
 * Check robots.txt before every network run; stop on access limits.
 * Seven reviewed cards + at most eight additional catalog requests per run.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'public/data/match'),cache=path.join(root,'.cache/tcgmatch');
const domain='https://tcgmatch.cl',agent='tiopoketcg/0.1.9 (+https://github.com/aparrav88-source/tiopoketcg)';
const limit=8;
const seeds=JSON.parse(await fs.readFile(path.join(root,'scripts/match-seeds.json'),'utf8'));
const read=async f=>{try{return JSON.parse(await fs.readFile(f,'utf8'))}catch{return null}};
const save=async(f,o)=>{await fs.mkdir(path.dirname(f),{recursive:true});await fs.writeFile(f+'.tmp',JSON.stringify(o));await fs.rename(f+'.tmp',f)};
const numberCode=x=>typeof x==='string'&&/^[A-Z0-9.-]{1,10}\s*\/\s*[A-Z0-9.-]{1,10}$/i.test(x)?x.toUpperCase().replace(/\s/g,'').split('/').map(v=>v.replace(/^0+(?=\d)/,'')).join('/'):null;
const price=x=>Number.isSafeInteger(x)&&x>0?x:undefined;
const normalize=x=>String(x||'').trim().normalize('NFC');
const delay=()=>new Promise(r=>setTimeout(r,1500));
export function pageProps(html){
 const m=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!m)throw Error('No public SSR catalog data');
 const parsed=JSON.parse(m[1]);
 if(!parsed?.props?.pageProps)throw Error('No page props');
 return parsed.props.pageProps;
}
// Numeric values and source identity only; do not retain the rest of the HTML.
export function recordFromPage(html,target,fetchedAt=new Date().toISOString()){
 const c=pageProps(html).catalog;
 if(!c||c._id!==target.catalogId||c.tcg?._id!=='pokemon'||c.type&&c.type!=='card')throw Error('Not the expected public catalog card');
 const productId=Number(c.markets?.tcgplayer?.id),number=numberCode(c.cardInfo?.code),setCode=normalize(c.set?.code).toUpperCase(),artist=normalize(c.cardInfo?.artist);
 if(!Number.isSafeInteger(productId)||productId<1||productId!==target.productId||!number||number!==numberCode(target.number)||!setCode||setCode!==target.setCode.toUpperCase()||!artist||target.artist&&artist!==target.artist)throw Error('Card identity mismatch');
 const raw=c.markets?.tcgmatch?.byLanguage;
 const g=c.markets?.tcgmatch?.prices;const general=price(g?.market)?{market:price(g.market),low:price(g.low),high:price(g.high)}:undefined;
 const rows=[];
 for(const [language,r] of Object.entries(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{})){
  if(!/^[a-z][a-z0-9 _-]{0,39}$/i.test(language)||/^(?:unknown|other|none|undefined|unspecified|unconfirmed|all|any|not specified)$/i.test(language.trim()))continue;
  const v=r?.prices,market=price(v?.market);
  if(!market)continue; // Never substitute mid or listing price for market.
  // Keep published min and max independently; never invent missing values.
  rows.push({language:language.toLowerCase().trim(),market,low:price(v.low),high:price(v.high)});
 }
 if(!rows.length&&!general)throw Error('No valid market values');
 const updated=typeof c.updatedAt==='string'&&!Number.isNaN(Date.parse(c.updatedAt))?new Date(c.updatedAt).toISOString():null;
 const printings=Array.isArray(c.markets?.tcgplayer?.printings)?c.markets.tcgplayer.printings.flatMap(p=>typeof p.subTypeName==='string'?[p.subTypeName]:[]):[];
 return {schema:1,productId,catalogId:c._id,number,setCode,artist,sourceUpdated:updated,fetchedAt,printings:[...new Set(printings)],rows,general};
}
// Only the public paths used by the catalog; fail closed if robots rules change.
export function robotsAllows(text,pathname){
 const groups=[];let users=[],rules=[],seen=false;
 for(const line of text.split(/\r?\n/)){
  const m=line.replace(/#.*$/,'').trim().match(/^([^:]+):\s*(.*)$/);if(!m)continue;
  const k=m[1].trim().toLowerCase(),v=m[2].trim();
  if(k==='user-agent'){if(seen){groups.push({users,rules});users=[];rules=[];seen=false}users.push(v.toLowerCase());}
  else if(k==='allow'||k==='disallow'){seen=true;if(v)rules.push({allow:k==='allow',value:v})}
 }
 if(users.length)groups.push({users,rules});
 const specific=groups.filter(g=>g.users.some(u=>u!=='*'&&agent.toLowerCase().startsWith(u)));
 const chosen=specific.length?specific:groups.filter(g=>g.users.includes('*'));
 if(!chosen.length)return false;
 const relevant=chosen.flatMap(g=>g.rules).filter(r=>{
  const escaped=r.value.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*');
  return new RegExp('^'+escaped).test(pathname);
 }).sort((a,b)=>b.value.length-a.value.length||Number(b.allow)-Number(a.allow));
 return !relevant.length||relevant[0].allow;
}
let robots='';
async function get(p,{check=true}={}){
 if(!/^\/(?:robots\.txt|sitemap-sets\.xml|cartas\/pokemon\/[a-z0-9-]+|producto\/catalogo\/\d+)$/.test(p))throw Error('Unexpected public path');
 if(check&&!robotsAllows(robots,p))throw Error('Robots disallows '+p);
 await delay();
 const r=await fetch(domain+p,{headers:{'User-Agent':agent,'Accept':'text/html,application/xml,text/plain'},signal:AbortSignal.timeout(20000),redirect:'error'});
 if(!r.ok){const e=Error('HTTP '+r.status+' '+p);e.status=r.status;throw e}
 return r.text();
}
export function setCandidates(html){
 const p=pageProps(html),code=normalize(p.set?.code).toUpperCase();
 if(p.tcgSlug!=='pokemon'||!code||!Array.isArray(p.singles?.items))return [];
 return p.singles.items.flatMap(x=>{
  const productId=Number(String(x.image||'').match(/^https:\/\/tcgplayer-cdn\.tcgplayer\.com\/product\/(\d+)_/)?.[1]);
  return x.type==='card'&&Number.isSafeInteger(x.id)&&Number.isSafeInteger(productId)&&productId>0&&numberCode(x.cardCode)?[{catalogId:x.id,productId,number:x.cardCode,setCode:code,listingsCount:Number.isSafeInteger(x.listingsCount)?x.listingsCount:0}]:[];
 });
}
const dateOk=d=>typeof d==='string'&&!Number.isNaN(Date.parse(d));
async function main(){
 await fs.mkdir(out,{recursive:true});await fs.mkdir(cache,{recursive:true});
 // Restore and reuse last good cached records without overwriting newer seeds.
 for(const f of await fs.readdir(cache)){
  if(!/^\d+\.json$/.test(f))continue;
  const prev=await read(path.join(cache,f)),seed=await read(path.join(out,f));
  if(prev?.schema===1&&dateOk(prev.fetchedAt)&&(!seed||prev.fetchedAt>=seed.fetchedAt))await save(path.join(out,f),prev);
 }
 const fixtures=process.env.TCGMATCH_FIXTURES;
 if(fixtures){
  for(const target of seeds){
   const html=await fs.readFile(path.join(fixtures,target.catalogId+'.html'),'utf8');
   const record=recordFromPage(html,target);
   await save(path.join(out,target.productId+'.json'),record);await save(path.join(cache,target.productId+'.json'),record);
   console.log('Validated fixture:',target.productId,record.rows.length,'languages');
  }
  return;
 }
 const meta=await read(path.join(cache,'meta.json')),now=new Date();
 if(meta?.finished&&now.getTime()-Date.parse(meta.finished)<20*60*60*1000){console.log('Recent synchronization, using last good records');return}
 robots=await get('/robots.txt',{check:false});
 if(!robotsAllows(robots,'/producto/catalogo/332261'))throw Error('Catalog browsing is disallowed');
 const pool=new Map([...(await read(path.join(root,'scripts/match-discovery.json'))||[]),...(await read(path.join(cache,'pool.json'))||[])].map(x=>[x.productId,x]));
 // One public edition page per day, listed in the public set sitemap. No API crawling.
 try{
  const xml=await get('/sitemap-sets.xml');
  const slugs=[...new Set([...xml.matchAll(/<loc>https:\/\/tcgmatch\.cl\/cartas\/pokemon\/([a-z0-9-]+)<\/loc>/g)].map(x=>x[1]))].sort();
  if(slugs.length){const i=Math.floor(now.getTime()/864e5)%slugs.length;for(let n=0;n<2;n++){const slug=slugs[(i+n)%slugs.length];const discovered=setCandidates(await get('/cartas/pokemon/'+slug));for(const x of discovered)if(!pool.has(x.productId))pool.set(x.productId,x);console.log('Public discovery:',slug,'pool:',pool.size);if(discovered.length)break}}
 }catch(e){if([401,403,429].includes(e.status))throw e;console.warn('Public set discovery unavailable:',e.message)}
 await save(path.join(cache,'pool.json'),[...pool.values()]);
 const priority=new Set(seeds.map(s=>s.productId)),candidates=[];
 const attempts=await read(path.join(cache,'attempts.json'))||{};
 for(const x of pool.values())if(!priority.has(x.productId)){const prev=await read(path.join(out,x.productId+'.json'));candidates.push({x,last:Math.max(Date.parse(prev?.fetchedAt||'')||0,Date.parse(attempts[x.productId]||'')||0)})}
 candidates.sort((a,b)=>a.last-b.last||(b.x.listingsCount||0)-(a.x.listingsCount||0)||a.x.productId-b.x.productId);
 const targets=[...seeds,...candidates.slice(0,limit).map(x=>x.x)];
 for(const target of targets){
  try{
   const current=await read(path.join(out,target.productId+'.json'));
   if(current?.schema===1&&now.getTime()-Date.parse(current.fetchedAt)<20*60*60*1000)continue;
   attempts[target.productId]=now.toISOString();await save(path.join(cache,'attempts.json'),attempts);
   const record=recordFromPage(await get('/producto/catalogo/'+target.catalogId),target);
   await save(path.join(out,target.productId+'.json'),record);await save(path.join(cache,target.productId+'.json'),record);
   console.log('TCGmatch',target.productId,record.rows.length,'languages');
  }catch(e){if([401,403,429].includes(e.status))throw e;console.warn('Record unavailable; keeping last verified snapshot:',target.productId,e.message)}
 }
 await save(path.join(cache,'meta.json'),{finished:now.toISOString()});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
