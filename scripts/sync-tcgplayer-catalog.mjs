/** TCGCSV documented server-side daily export, Pokémon category 3 only.
 * All groups are processed, not a hard-coded list of cards. Reuse unchanged
 * products; read each group's prices once per daily timestamp. No browser
 * requests and no archive downloads. Stop on provider rate/access limits.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cache=path.join(root,'.cache/tcgcsv-global'),out=path.join(root,'public/data/tcgplayer');
const api='https://tcgcsv.com/tcgplayer/3',agent='tiopoketcg/0.1.9 (+https://github.com/aparrav88-source/tiopoketcg)';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const parseDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:undefined;
const code=v=>typeof v==='string'&&/^[A-Za-z0-9.-]{1,32}(?:\s*\/\s*[A-Za-z0-9.-]{1,18})?$/.test(v.trim())?v.trim().replace(/\s/g,''):null;
const read=async f=>{try{return JSON.parse(await fs.readFile(f,'utf8'))}catch{return null}};
const save=async(f,data)=>{await fs.mkdir(path.dirname(f),{recursive:true});await fs.writeFile(f+'.tmp',JSON.stringify(data));await fs.rename(f+'.tmp',f)};
export const bucketOf=id=>id%32;
export function buildGroup({group,products,prices,stamp}){
 const date=parseDate(stamp);
 if(group?.categoryId!==3||!Number.isSafeInteger(group.groupId)||typeof group.name!=='string'||!date||!products?.success||!prices?.success||!Array.isArray(products.results)||!Array.isArray(prices.results))throw Error('Invalid category/group export');
 const map=new Map();
 for(const p of prices.results){
  if(!Number.isSafeInteger(p.productId)||typeof p.subTypeName!=='string'||!p.subTypeName.trim()||!positive(p.marketPrice))continue;
  const a=map.get(p.productId)||[];a.push({printing:p.subTypeName.trim(),market:p.marketPrice,low:positive(p.lowPrice),high:positive(p.highPrice)});map.set(p.productId,a);
 }
 const rows=[];
 for(const c of products.results){
  if(c.categoryId!==3||c.groupId!==group.groupId||!Number.isSafeInteger(c.productId)||c.productId<1||typeof c.name!=='string')continue;
  const number=code(c.extendedData?.find(x=>x.name==='Number')?.value);
  if(!number)continue; // Exclude packs, boxes and products without a card number.
  const raw=map.get(c.productId)||[],counts=new Map();
  for(const p of raw){const k=p.printing.toLowerCase();counts.set(k,(counts.get(k)||0)+1)}
  const values=raw.filter(p=>counts.get(p.printing.toLowerCase())===1);
  if(values.length)rows.push({id:c.productId,number,name:c.name,groupId:group.groupId,setName:group.name,setCode:group.abbreviation||'',date,values});
 }
 return {schema:1,groupId:group.groupId,date,rows};
}
async function get(url,json=true){
 await sleep(200);
 const r=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(25000),redirect:'error'});
 if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;throw e}
 return json?r.json():r.text();
}
export async function publishGroups(groups,destination=out){
 const all=new Map(),duplicates=new Set();
 for(const g of groups)for(const row of g.rows||[]){
  if(all.has(row.id)){duplicates.add(row.id);continue;}all.set(row.id,row);
 }
 for(const id of duplicates)all.delete(id);
 const buckets=new Map();
 for(const row of all.values()){
  const b=bucketOf(row.id),dict=buckets.get(b)||{};dict[row.id]=row;buckets.set(b,dict);
 }
 for(let b=0;b<32;b++)await save(path.join(destination,b+'.json'),{schema:1,rows:buckets.get(b)||{}});
 return {products:all.size,buckets:buckets.size,duplicates:duplicates.size};
}
async function main(){
 await fs.mkdir(cache,{recursive:true});await fs.mkdir(out,{recursive:true});
 const meta=await read(path.join(cache,'meta.json'));
 let groups=[],stamp='';
 const states=new Map();
 // Restore verified group records even if the network is unavailable.
 for(const f of await fs.readdir(cache))if(/^group-\d+\.json$/.test(f)){
  const g=await read(path.join(cache,f));if(g?.schema===1&&Number.isSafeInteger(g.groupId)&&Array.isArray(g.rows)&&parseDate(g.date))states.set(g.groupId,g);
 }
 const selected=process.env.TCGPLAYER_GROUPS?.split(',').map(Number);
 const fixture=process.env.TCGPLAYER_FIXTURES;
 let failures=0,done=0,total=0,stopped=false;
 try{
  stamp=(fixture?await fs.readFile(path.join(fixture,'last-updated.txt'),'utf8'):await get('https://tcgcsv.com/last-updated.txt',false)).trim();
  const date=parseDate(stamp);if(!date)throw Error('No verified export date');
  const collection=fixture?await read(path.join(fixture,'groups.json')):meta?.complete&&meta.date===date&&states.size>=meta.total&&!selected?null:await get(api+'/groups');
  if(collection===null){total=meta.total;done=total}
  else{
   if(!collection.success||!Array.isArray(collection.results))throw Error('No valid group list');
   groups=collection.results.filter(g=>g.categoryId===3&&Number.isSafeInteger(g.groupId));
   total=groups.length;
   if(selected)groups=groups.filter(g=>selected.includes(g.groupId));
   // Start with the latest collections, then walk all others; no named-card list.
   groups.sort((a,b)=>Date.parse(b.publishedOn||0)-Date.parse(a.publishedOn||0)||b.groupId-a.groupId);
   for(const group of groups){
    const gid=group.groupId,old=states.get(gid);
    if(old?.date>=date){done++;continue}
    try{
     const metaFile=path.join(cache,'products-'+gid+'.json');
     const previous=await read(metaFile);
     // Product metadata is reused when the provider's group revision is unchanged.
     // Refresh at least weekly to capture any additions with unchanged group revision.
     let products=previous?.revision===group.modifiedOn&&Date.now()-Date.parse(previous.checkedAt)<7*864e5?previous.products:null;
     if(fixture)products=await read(path.join(fixture,gid+'-products.json'));
     else if(!products){products=await get(api+'/'+gid+'/products');if(products?.success)await save(metaFile,{revision:group.modifiedOn,checkedAt:new Date().toISOString(),products})}
     const prices=fixture?await read(path.join(fixture,gid+'-prices.json')):await get(api+'/'+gid+'/prices');
     const record=buildGroup({group,products,prices,stamp});
     states.set(gid,record);await save(path.join(cache,'group-'+gid+'.json'),record);done++;
    }catch(e){failures++;console.warn('Group',gid,e.message);if([401,403,429].includes(e.status)){stopped=true;break}}
   }
  }
  await save(path.join(cache,'meta.json'),{date,total,complete:!selected&&!fixture&&done===total&&!failures&&!stopped});
 }catch(e){failures++;console.warn('Sync:',e.message)}
 // Do not delete the last verified bucket files if a request failed.
 if(states.size){
  // Carry forward committed initial snapshots for products not reached this run.
  const seeded=new Map();
  for(const f of await fs.readdir(out))if(/^\d+\.json$/.test(f)){
   const b=await read(path.join(out,f));for(const v of Object.values(b?.rows||{}))if(!states.has(v.groupId))seeded.set(v.id,v);
  }
  const records=[...states.values(),{rows:[...seeded.values()]}];
  const summary=await publishGroups(records);
  await save(path.join(out,'coverage.json'),{schema:1,source:'TCGplayer via TCGCSV',date:parseDate(stamp)||meta?.date||null,groups:states.size,totalGroups:total||meta?.total||null,complete:!selected&&!fixture&&done===total&&!failures&&!stopped,...summary});
  console.log('TCGplayer Pokémon catalog:',summary,'groups',states.size,'/',total,'failed',failures);
 }else console.log('No new global records; keeping published snapshots.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
