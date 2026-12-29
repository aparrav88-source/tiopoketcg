/**
 * Daily TCGplayer Pokémon Japan data snapshot, using TCGCSV's documented
 * server-side exports. Never call TCGCSV from the browser. No API key.
 * Only exact, unique set abbreviations + printed catalog number/denominator.
 * CardCorpus supplies newer Japanese set metadata when TCGdex lags.
 * All downloaded groups are cached and re-used until last-updated.txt changes.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'public/data/jp'), cache=path.join(root,'.cache/tcgcsv-jp');
const api='https://tcgcsv.com/tcgplayer/85', agent='tiopoketcg/0.1.9 (+https://github.com/aparrav88-source/tiopoketcg)';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const safeCode=v=>typeof v==='string'&&/^[a-z0-9.]{1,24}$/i.test(v)?v.toUpperCase():null;
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null;
const stampDate=stamp=>{const m=String(stamp).match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/);return m&&!Number.isNaN(Date.parse(stamp))?new Date(stamp).toISOString():null};
export function buildSnapshot({set,group,products,prices,stamp}){
 const code=safeCode(set.id), date=stampDate(stamp), official=set.cardCount?.official;
 if(!code||code!==safeCode(group.abbreviation)||!date||group.categoryId!==85||!Number.isInteger(official)||official<1)throw Error('Invalid source mapping');
 if(!products.success||!prices.success||!Array.isArray(products.results)||!Array.isArray(prices.results)||products.results.length===0||prices.results.length===0)throw Error('Invalid or empty source response');
 const map=new Map();for(const p of prices.results){if(!Number.isInteger(p.productId)||typeof p.subTypeName!=='string'||!p.subTypeName.trim())continue;const prev=map.get(p.productId)||[];prev.push(p);map.set(p.productId,prev)}
 const cards={};
 for(const product of products.results){
  if(product.categoryId!==85||product.groupId!==group.groupId||!Number.isInteger(product.productId)||typeof product.name!=='string')continue;
  const num=product.extendedData?.find(e=>e.name==='Number')?.value;
  if(typeof num!=='string')continue;
  const m=num.trim().match(/^(\d{1,5})\s*\/\s*(\d{1,5})$/);
  if(!m||Number(m[2])!==official||Number(m[1])<1)continue;
  let rows=map.get(product.productId)||[];
  if(!rows.length)continue;
  const key=String(Number(m[1]));
  for(const p of rows){
   const variant={productId:product.productId,name:product.name,printing:p.subTypeName,market:positive(p.marketPrice),low:positive(p.lowPrice),high:positive(p.highPrice)};
   (cards[key]??=[]).push(variant);
  }
 }
 // Duplicate listings or unidentified printings are never collapsed to one price.
 for(const list of Object.values(cards)){
  const counts=new Map();
  for(const item of list){const k=item.productId+'|'+item.printing.toLowerCase();counts.set(k,(counts.get(k)||0)+1)}
  for(let i=list.length-1;i>=0;i--){const k=list[i].productId+'|'+list[i].printing.toLowerCase();if(counts.get(k)>1)list.splice(i,1)}
  list.sort((a,b)=>a.productId-b.productId||a.printing.localeCompare(b.printing));
 }
 return {schema:1,setCode:code,official,sourceUpdated:date,groupId:group.groupId,cards};
}
// Merge verified code/printed-count metadata from both catalogues. Codes
// with disagreeing counts or multiple ambiguous entries remain excluded.
export function mergeJapanSets(dex,corpus){
 const all=new Map(),conflicts=new Set();
 function add(rows){
  const seen=new Set();
  for(const row of rows){
   const code=safeCode(row.id),official=row.cardCount?.official;
   if(!code||!Number.isInteger(official)||official<1)continue;
   if(seen.has(code)){conflicts.add(code);continue}seen.add(code);
   const old=all.get(code);
   if(old&&old.cardCount.official!==official){conflicts.add(code);continue}
   all.set(code,{id:code,cardCount:{official},date:row.date||old?.date||''});
  }
 }
 add(Array.isArray(dex)?dex:[]);
 if(corpus?.schema===1&&corpus.catalog==='japanese'&&corpus.sets&&typeof corpus.sets==='object'){
  add(Object.entries(corpus.sets).filter(([id,m])=>id.startsWith('japanese/')&&m?.language==='ja').map(([,m])=>({id:m.code||m.printedCode,cardCount:{official:m.total},date:m.date})));
 }
 return [...all.values()].filter(x=>!conflicts.has(x.id)).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
async function readJSON(file){try{return JSON.parse(await fs.readFile(file,'utf8'))}catch{return null}}
async function writeJSON(file,data){await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file+'.tmp',JSON.stringify(data));await fs.rename(file+'.tmp',file)}
async function get(url,json=true){
 await sleep(150);
 const r=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(30000)});
 if(!r.ok){const error=new Error('HTTP '+r.status+' '+url);error.status=r.status;throw error}
 return json?r.json():r.text()
}
async function main(){
 await fs.mkdir(out,{recursive:true});await fs.mkdir(cache,{recursive:true});
 // Restore last good snapshots; committed samples are kept if no cache exists.
 for(const entry of await fs.readdir(cache)){if(!/^[A-Z0-9.]+\.json$/.test(entry))continue;const old=await readJSON(path.join(cache,entry)), seed=await readJSON(path.join(out,entry));if(old?.schema===1&&(!seed||old.sourceUpdated>=seed.sourceUpdated))await writeJSON(path.join(out,entry),old)}
 const fixtureDir=process.env.TCGJP_FIXTURE_DIR;
 let stamp,groups,sets;
 const corpus=await readJSON(path.join(root,'public/data/corpus/japanese.json'));
 if(fixtureDir){
  // Verified captured provider responses can be used to reproduce a local validation without repeat requests.
  stamp=(await fs.readFile(path.join(fixtureDir,'tcgcsv_lastupdated.txt'),'utf8')).trim();
  groups=await readJSON(path.join(fixtureDir,'tcgcsv_jp_groups.json'));
  sets=await readJSON(path.join(fixtureDir,'tcgdex_jp_sets.json'));
 }else{
  stamp=(await get('https://tcgcsv.com/last-updated.txt',false)).trim();
  groups=await get(api+'/groups');
  try{sets=await get('https://api.tcgdex.net/v2/ja/sets')}catch(e){console.warn('TCGdex metadata unavailable; using CardCorpus:',e.message);sets=[]}
 }
 const date=stampDate(stamp);
 if(!date||!groups?.success||!Array.isArray(groups.results))throw Error('Could not validate catalog version');
 sets=mergeJapanSets(sets,corpus);
 if(!sets.length)throw Error('No verified Japanese sets');
 const chosen=process.env.TCGJP_SETS?.split(',').map(x=>x.toUpperCase());
 const map=new Map();
 for(const g of groups.results){const code=safeCode(g.abbreviation);if(code&&g.categoryId===85){const all=map.get(code)||[];all.push(g);map.set(code,all)}}
 // Reject ambiguous provider or catalog abbreviations.
 const seen=new Map();for(const s of sets){const c=safeCode(s.id);if(c)seen.set(c,(seen.get(c)||0)+1)}
 const targets=sets.filter(s=>{const c=safeCode(s.id);return c&&(!chosen||chosen.includes(c))&&seen.get(c)===1&&map.get(c)?.length===1&&Number.isInteger(s.cardCount?.official)&&s.cardCount.official>0});
 const signature=targets.map(s=>safeCode(s.id)+':'+s.cardCount.official+':'+map.get(safeCode(s.id))[0].groupId).sort().join('|');
 const prevMeta=await readJSON(path.join(cache,'sync-meta.json'));
 if(!chosen&&!fixtureDir&&prevMeta?.sourceUpdated===date&&prevMeta.complete&&prevMeta.signature===signature){console.log('Already synchronized for '+stamp);return}
 console.log('Exact set-code matches:',targets.length,'data:',date);
 let success=0,failed=0,stop=false;
 for(const set of targets){
  const code=safeCode(set.id), group=map.get(code)[0], name=code+'.json';
  const previous=await readJSON(path.join(out,name));
  if(previous?.sourceUpdated>=date&&previous.groupId===group.groupId){success++;continue}
  try{
   const products=fixtureDir?await readJSON(path.join(fixtureDir,'tcgcsv_'+group.groupId+'_products.json')):await get(api+'/'+group.groupId+'/products');
   const prices=fixtureDir?await readJSON(path.join(fixtureDir,'tcgcsv_'+group.groupId+'_prices.json')):await get(api+'/'+group.groupId+'/prices');
   const record=buildSnapshot({set,group,products,prices,stamp});
   if(!Object.keys(record.cards).length){console.log(code,'no safely matched card numbers; keeping prior snapshot');continue}
   await writeJSON(path.join(out,name),record);await writeJSON(path.join(cache,name),record);success++;
   console.log(code,Object.keys(record.cards).length,'cards');
  }catch(e){console.warn(code,e.message);failed++;if([401,403,429].includes(e.status)){stop=true;break}}
 }
 // Set complete only for an unrestricted, successful pass; partial runs never hide gaps.
 await writeJSON(path.join(cache,'sync-meta.json'),{sourceUpdated:date,complete:!chosen&&!fixtureDir&&!failed&&!stop,signature,success,failed});
 console.log('Validated sets:',success,'failed:',failed);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
