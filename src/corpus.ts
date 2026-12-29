import {parseJapanListings,type Card,type Lang,type Result,type Price} from './model.ts';
import type {Quote,Print} from './comparison.ts';
import {parseMatchRecord,marketCode} from './market.ts';
import {parseGlobalRecord,bucketOf} from './globalPrices.ts';
export const CORPUS='https://pokemon.cardcorpus.com/v1/';
export const PRICEHOST='https://prices.cardcorpus.com/';
export const catalogLangs={english:'en',spanish:'es','latin-american-spanish':'es-mx',japanese:'ja'} as const;
export type Catalog=keyof typeof catalogLangs;
export type SetMeta={name:string;englishName?:string;code?:string;printedCode?:string|null;era?:string;total?:number;date?:string;symbol?:string;language?:string};
export type CorpusRef={set:string;id:string;name:string;englishName:string;number:string;picture:string;rarity:string;date:string;language:string;meta:SetMeta};
export type CorpusResult=Result&{corpus:CorpusRef};
export type Copy={id:string;name:string;role?:string;finish?:string;edition?:string;stamp?:string;material?:string;size?:string;errorState?:string;picture?:{front?:{image?:string}};tell?:{text?:string}};
type RawCard={id:string;set:string;name:string;englishName?:string;number?:{printed?:string;short?:string};rarity?:string;language:string;credit?:string;artists?:{name:string}[];regulationMark?:string;cardType?:string;legality?:Record<string,string>;released?:{date:string};picture?:{front?:{image?:string}};variants:Copy[];defaultVariant?:string;painting?:{id:string};hp?:number;description?:{text:string}};
type RawSet={id:string;name:string;englishName?:string;code?:string;printedCode?:string;era?:{name:string};printedTotal?:number;released?:{date:string};language:string;cards:RawCard[]};
export type CorpusPrint={ref:CorpusRef;raw:RawCard;print:Print};
export type Family={primary:CorpusPrint;members:CorpusPrint[];partial:boolean};
type Index={schema:1;catalog:Catalog;sets:Record<string,SetMeta>;cards:string[][]};
const base=()=>import.meta.env?.BASE_URL||'./';
const safeSet=(s:string)=>/^[a-z0-9-]+\/[a-z0-9-]+$/.test(s);
const safeId=(id:string)=>typeof id==='string'&&id.length>0&&id.length<=80;
export const normalize=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[’']/g,'').trim();
export const numberKey=(s:string)=>normalize(s).replace(/\s+/g,'').split('/').map(x=>x.replace(/^(\D*)0+(?=\d)/,'$1')).join('/');
export function langOf(raw:string,set:string):Lang|undefined{
 if(raw==='en'||raw==='ja')return raw;
 if(['es-419','es-MX','es-mx'].includes(raw))return 'es-mx';
 if(raw==='es')return set.startsWith('latin-american-spanish/')?'es-mx':'es';
}
export function picture(id?:string,width=960){return id&&/^[a-f0-9]{32}$/i.test(id)?'https://img.cardcorpus.com/s1/'+width+'/'+id+'.avif':undefined}
export function asResult(ref:CorpusRef):CorpusResult{
 const lang=langOf(ref.language,ref.set)||catalogLangs[ref.set.split('/')[0] as Catalog];
 return {id:'cc:'+ref.set+'/'+ref.id,localId:ref.number.split('/')[0],name:ref.name,image:picture(ref.picture,480),lang,set:{id:ref.set,name:ref.meta.name,cardCount:ref.meta.total?{official:ref.meta.total,total:ref.meta.total}:undefined},collectorNumber:ref.number,corpus:ref};
}
const memo=new Map<string,Promise<any>>();
async function json(url:string,optional=false,cache=true):Promise<any>{
 const run=async()=>{const r=await fetch(url,{cache:cache?'default':'no-store',signal:AbortSignal.timeout(12000)});if(r.status===404&&optional)return null;if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
 if(!cache)return run();
 if(!memo.has(url))memo.set(url,run().catch(e=>{memo.delete(url);throw e}));
 return memo.get(url);
}
async function index(c:Catalog):Promise<Index>{const v=await json(base()+'data/corpus/'+c+'.json');if(v?.schema!==1||v.catalog!==c||!Array.isArray(v.cards)||!v.sets)throw Error('Invalid corpus index');return v;}
function rowRef(r:string[],sets:Record<string,SetMeta>):CorpusRef{return {set:r[0],id:r[1],name:r[2],englishName:r[3],number:r[4],picture:r[5],rarity:r[6],date:r[7],language:r[8],meta:sets[r[0]]}}
export function queryParts(raw:string){
 const q=normalize(raw).replace(/\s*\/\s*/g,'/'); const ratio=q.match(/\b([A-Z]{0,4}\d{1,5})\/([A-Z]{0,4}\d{1,5})\b/);
 const single=!ratio?q.match(/(?:^|\s)([A-Z]{0,4}\d{1,5})(?=\s|$)/):undefined;
 const n=ratio?.[0]||single?.[1];
 const lang=q.match(/\b(EN|ES|LA|JP|JA)\b/)?.[1];
 const text=n?q.replace(ratio?.[0]||single![1],' ').replace(/\b(EN|ES|LA|JP|JA)\b/g,' ').replace(/\s+/g,' ').trim():q;
 return {q,n,text,lang:lang==='JP'||lang==='JA'?'ja':lang==='EN'?'en':lang==='ES'?'es':lang==='LA'?'es-mx':undefined};
}
export function matchesRef(r:CorpusRef,raw:string){
 const {n,text,lang}=queryParts(raw);const l=langOf(r.language,r.set);
 if(lang&&l!==lang)return false;
 if(n){const k=numberKey(n),actual=numberKey(r.number);if(k.includes('/')?k!==actual:k!==actual.split('/')[0]&&k!==numberKey(r.id))return false;}
 if(!text)return !!n;
 const code=normalize(r.meta.code||''),printed=normalize(r.meta.printedCode||'').split(' ')[0];
 if(n&&(text===code||text===printed||text===normalize(r.meta.name)||text===normalize(r.meta.englishName||'')))return true;
 const names=[r.name,r.englishName].map(normalize);
 return names.some(x=>x.includes(text));
}
export async function searchCorpus(raw:string):Promise<{results:CorpusResult[];partial:boolean}>{
 const replies=await Promise.allSettled((Object.keys(catalogLangs) as Catalog[]).map(index));
 const rows=replies.flatMap(x=>x.status==='fulfilled'?x.value.cards.map(c=>rowRef(c,x.value.sets)):[]).filter(x=>x.meta&&langOf(x.language,x.set)&&matchesRef(x,raw));
 rows.sort((a,b)=>{const q=normalize(raw);const rank=(c:CorpusRef)=>normalize(c.name)===q||normalize(c.englishName)===q?1:0;return rank(b)-rank(a)||b.date.localeCompare(a.date)||a.set.localeCompare(b.set)||a.number.localeCompare(b.number,undefined,{numeric:true})});
 const unique=new Map<string,CorpusResult>();for(const r of rows){const item=asResult(r);unique.set(item.id,item);}
 return {results:[...unique.values()],partial:replies.some(x=>x.status==='rejected')};
}
export async function recentCorpus(){const v=await json(base()+'data/corpus/recent.json',false,false);return {mode:v.mode==='observed'?'observed' as const:'released' as const,checkedAt:v.checkedAt,cards:(v.cards as (CorpusRef&{observedAt?:string})[]).slice(0,5).map(x=>({...asResult(x),releaseDate:x.date,observedAt:x.observedAt}))};}
function adapt(set:RawSet,raw:RawCard):CorpusPrint{
 const ref:CorpusRef={set:set.id,id:raw.id,name:raw.name,englishName:raw.englishName||raw.name,number:raw.number?.printed||raw.number?.short||raw.id,picture:raw.picture?.front?.image||'',rarity:raw.rarity||'',date:raw.released?.date||set.released?.date||'',language:raw.language,meta:{name:set.name,englishName:set.englishName,code:set.code,printedCode:set.printedCode,era:set.era?.name,total:set.printedTotal,date:set.released?.date,language:set.language}};
 const result=asResult(ref);return {raw,ref,print:{lang:result.lang,cached:false,card:{...result,set:result.set!,image:picture(ref.picture),illustrator:raw.credit||raw.artists?.map(x=>x.name).join(', '),rarity:raw.rarity}}};
}
async function getPrint(setId:string,id:string):Promise<CorpusPrint>{
 if(!safeSet(setId)||!safeId(id))throw Error('Invalid pointer');
 const set=await json(CORPUS+'sets/'+setId+'.json') as RawSet;
 if(set.id!==setId||!Array.isArray(set.cards))throw Error('Invalid set');
 const raw=set.cards.find(c=>c.id===id);if(!raw||raw.set!==setId||!langOf(raw.language,setId))throw Error('Print not found');
 return adapt(set,raw);
}
export async function loadCorpusFamily(ref:CorpusRef):Promise<Family>{
 const primary=await getPrint(ref.set,ref.id);const p=primary.raw.painting?.id;
 let partial=false;const members=[primary];
 if(p&&/^[a-z0-9-]+$/.test(p))try{
  const painting=await json(CORPUS+'paintings/'+p+'.json');
  if(painting?.id!==p)throw Error('Invalid painting');
  const links=painting.prints?.[ref.set]?.[ref.id]?.links?.counterparts||{};
  const targets=(Object.keys(catalogLangs) as Catalog[]).flatMap(c=>links[c]&&!links[c].via&&safeSet(links[c].set)&&links[c].set.startsWith(c+'/')&&safeId(links[c].id)?[links[c]]:[]);
  const replies=await Promise.allSettled(targets.map(t=>getPrint(t.set,t.id)));
  for(const r of replies)if(r.status==='fulfilled'){if(!members.some(x=>x.ref.set===r.value.ref.set&&x.ref.id===r.value.ref.id))members.push(r.value)}else partial=true;
 }catch{partial=true}
 return {primary,members,partial};
}
export const validCopies=(p:CorpusPrint)=>Array.isArray(p.raw.variants)?p.raw.variants.filter(v=>v&&safeId(v.id)&&v.role!=='test'):[];
export function copyImage(p:CorpusPrint,v:Copy){return picture(v.picture?.front?.image)||picture(p.raw.picture?.front?.image);}
const copyKey=(c:Copy)=>[c.finish||'',c.edition||'',c.stamp||'',c.material||'',c.size||'',c.errorState||''].join('|');
export function equivalentCopy(primary:CorpusPrint,selected:Copy,other:CorpusPrint):Copy|undefined{
 if(other===primary)return selected;
 const copies=validCopies(other);
 // Exact physical properties, or a unique standard print with the same finish
 // and no exceptional edition/stamp/material. Never transfer a specialty finish.
 const exact=copies.filter(x=>copyKey(x)===copyKey(selected));if(exact.length===1)return exact[0];
 // For explicit language counterparts, a unique standard copy of the
 // same finish can have an omitted stamp field in one catalog. Do not
 // equate two different explicit stamps, special editions or parallels.
 if(selected.role==='standard'&&selected.finish&&validCopies(primary).filter(x=>x.role==='standard').length===1){
  const standards=copies.filter(x=>x.role==='standard');const c=standards[0];
  if(standards.length===1&&c.finish===selected.finish&&(c.edition||'')===(selected.edition||'')&&(c.material||'')===(selected.material||'')&&(c.size||'')===(selected.size||'')&&(c.errorState||'')===(selected.errorState||'')&&(!c.stamp||!selected.stamp||c.stamp===selected.stamp))return c;
 }
 if(selected.role==='standard'&&selected.finish&&!selected.edition&&!selected.stamp&&!selected.material&&!selected.errorState){
  const v=copies.filter(x=>x.role==='standard'&&x.finish===selected.finish&&!x.edition&&!x.stamp&&!x.material&&!x.errorState);
  if(v.length===1)return v[0];
 }
}
function byId(obj:any,id:string){if(!obj||typeof obj!=='object')return; if(Object.hasOwn(obj,id))return obj[id];const matches=Object.keys(obj).filter(k=>numberKey(k)===numberKey(id));return matches.length===1?obj[matches[0]]:undefined;}
const positive=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>0;
const priceDate=(d:unknown)=>typeof d==='string'&&Number.isFinite(Date.parse(d));
function quoteFor(p:CorpusPrint,v:Copy,price:Price):Quote{
 return {print:{...p.print,card:{...p.print.card,image:copyImage(p,v)}},variant:v.id,price};
}
export function parseCorpusPrice(p:CorpusPrint,v:Copy,prices:any,market:any):Quote|undefined{
 if(prices?.set!==p.ref.set||market?.set!==p.ref.set||prices.tcgplayer?.currency!=='USD'||!priceDate(prices.tcgplayer.updated||prices.tcgplayer.day))return;
 const row=byId(prices.cards,p.ref.id)?.[v.id]?.tcgplayer;
 const mapping=byId(market.cards,p.ref.id)?.variants?.[v.id]?.tcgplayer;
 if(!row||!positive(row.market)||!Number.isSafeInteger(mapping?.product)||mapping.product<1)return;
 return quoteFor(p,v,{id:'corpus:'+mapping.product+':'+v.id,currency:'USD',value:row.market,low:positive(row.low)?row.low:undefined,high:positive(row.high)?row.high:undefined,source:'TCGplayer',url:'https://www.tcgplayer.com/product/'+mapping.product,date:prices.tcgplayer.updated||prices.tcgplayer.day,language:p.print.lang,label:'TCGplayer · vía CardCorpus · impresión '+v.name,variant:v.id,scope:'edition',productId:mapping.product});
}
// TCGplayer commonly appends the collector number to its product title.
// Remove only a verified collector-number suffix, never arbitrary descriptors.
export function matchesProductTitle(title:string,englishName:string,number:string){
 if(normalize(title)===normalize(englishName))return true;
 const m=title.match(/^(.+?)\s+[-–—]\s+([A-Z]*\d+[A-Z]*(?:\s*\/\s*[A-Z]*\d+[A-Z]*)?)$/i);
 if(!m||normalize(m[1])!==normalize(englishName))return false;
 const suffix=numberKey(m[2]),printed=numberKey(number);
 return suffix.includes('/')?suffix===printed:suffix===printed.split('/')[0];
}
function fallbackProduct(p:CorpusPrint,v:Copy,market:any){
 if(market?.set!==p.ref.set||!validCopies(p).some(c=>c.id===v.id))return;
 const row=byId(market.cards,p.ref.id),mapped=row?.variants?.[v.id]?.tcgplayer;
 const sku=mapped?.product||(validCopies(p).length===1&&row?.tcgplayer?.length===1?row.tcgplayer[0]:undefined);
 if(!Number.isSafeInteger(sku)||sku<1)return;
 return {sku:sku as number,mapped};
}
export function parseCorpusGeneralPrice(p:CorpusPrint,v:Copy,market:any,raw:unknown):Quote|undefined{
 const product=fallbackProduct(p,v,market);if(!product)return;
 const {sku,mapped}=product,rec=parseGlobalRecord(raw,sku);
 if(!rec||!matchesProductTitle(rec.name,p.ref.englishName,rec.number)||!p.ref.meta.code||normalize(rec.setCode)!==normalize(p.ref.meta.code)||numberKey(rec.number)!==numberKey(p.ref.number))return;
 const expected=mapped?.subtype||({holo:'holofoil',non_holo:'normal',reverse_holo:'reverse-holofoil'} as Record<string,string>)[v.finish||''];
 if(!expected)return;
 const rows=rec.values.filter(x=>normalize(x.printing).replace(/[ -]+/g,'')===normalize(expected).replace(/[ -]+/g,''));
 if(rows.length!==1)return;const value=rows[0];
 // TCGCSV does not provide SKU language. Keep this reference general.
 return quoteFor(p,v,{id:'tcgcsv:'+sku+':'+v.id,currency:'USD',value:value.market,low:value.low,high:value.high,source:'TCGplayer',url:'https://www.tcgplayer.com/product/'+sku,date:rec.date,language:'unknown',reference:'general',label:'Referencia general · TCGCSV · impresión '+v.name,variant:v.id,scope:'edition',productId:sku});
}
// Category 85 is TCGplayer Pokémon Japan. The daily exported snapshot has
// explicit set code + denominator + product number, not an unrelated western
// printing. Match the chosen CardCorpus physical copy before assigning value.
const japanBucket=(code:string)=>[...code].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0)%16;
const finishKey=(s:string)=>normalize(s).replace(/[ _-]+/g,'');
const ballKind=(s:string)=>/MASTER\s*BALL/.test(normalize(s))?'master':/POKE\s*BALL/.test(normalize(s))?'poke':'';
export function parseCorpusJapanPrice(p:CorpusPrint,v:Copy,raw:unknown,market?:any):Quote|undefined{
 const code=normalize(p.ref.meta.code||p.ref.meta.printedCode||'');
 const printed=p.ref.number.match(/^(\d{1,5})\s*\/\s*(\d{1,5})$/);
 if(p.print.lang!=='ja'||!p.ref.set.startsWith('japanese/')||!printed||!code||!/^[A-Z0-9.]{1,24}$/.test(code)||!validCopies(p).some(c=>c.id===v.id))return;
 const official=Number(printed[2]);
 if(p.ref.meta.total!==undefined&&p.ref.meta.total!==official)return;
 const card:Card={...p.print.card,localId:printed[1],set:{...p.print.card.set,id:code,cardCount:{official,total:official}}};
 const rows=parseJapanListings(raw,card);
 const mapped=market?.set===p.ref.set?byId(market.cards,p.ref.id)?.variants?.[v.id]?.tcgplayer:undefined;
 const sku=Number.isSafeInteger(mapped?.product)&&mapped.product>0?mapped.product:undefined;
 const pattern=ballKind(v.id+' '+v.name);
 const finish=finishKey(v.finish||'');
 const edition=finishKey(v.edition||'');
 const standard=v.role==='standard'||v.id==='standard';
 const ordinary=(!v.errorState||['NONE','NORMAL'].includes(finishKey(v.errorState)))&&(!v.material||['PAPER','CARDSTOCK'].includes(finishKey(v.material)))&&(!v.size||['STANDARD','REGULAR','NORMAL'].includes(finishKey(v.size)))&&!v.stamp;
 const supportedFinish=['NONHOLO','NORMAL','HOLO','HOLOFOIL','REVERSEHOLO','REVERSEHOLOFOIL'].includes(finish);
 if(!supportedFinish&&!sku)return;
 if(!sku&&(!standard&&!pattern&&!(v.role==='parallel'&&(edition||finish.startsWith('REVERSEHOLO')))||!ordinary||edition&&!['FIRSTEDITION','1STEDITION','UNLIMITED'].includes(edition)))return;
 const compatible=rows.filter(row=>{
  if(sku&&row.productId!==sku)return false;
  const suffix=row.name.match(/\s*\((?:Pok[eé]|Master) Ball Pattern\)\s*$/i);
  const kind=suffix?ballKind(suffix[0]):'';
  if(kind!==pattern||!matchesProductTitle(suffix?row.name.slice(0,suffix.index):row.name,p.ref.englishName,p.ref.number))return false;
  const printing=finishKey(row.printing);
  const mappedSubtype=typeof mapped?.subtype==='string'?finishKey(mapped.subtype):'';
  if(sku&&mappedSubtype&&printing===mappedSubtype)return true;
  const first=['FIRSTEDITION','1STEDITION'].includes(edition),unlimited=edition==='UNLIMITED';
  const base=first?'1STEDITION':unlimited?'UNLIMITED':'';
  if(pattern)return !edition&&['HOLOFOIL','REVERSEHOLOFOIL'].includes(printing);
  if(['NONHOLO','NORMAL'].includes(finish))return printing===(base||'NORMAL');
  if(['HOLO','HOLOFOIL'].includes(finish))return printing===base+'HOLOFOIL';
  if(['REVERSEHOLO','REVERSEHOLOFOIL'].includes(finish))return printing===base+'REVERSEHOLOFOIL';
  return false;
 });
 // Even unpriced duplicates are ambiguous: never select the cheapest or
 // silently substitute a normal card for a parallel.
 if(compatible.length!==1)return;
 const row=compatible[0];if(!positive(row.market))return;
 return quoteFor(p,v,{id:'tcgcsv:jp:'+row.productId+':'+v.id,currency:'USD',value:row.market,low:row.low??undefined,high:row.high??undefined,source:'TCGplayer',url:'https://www.tcgplayer.com/product/'+row.productId,date:row.date,language:'ja',label:'TCGplayer · Pokémon Japan vía TCGCSV · '+v.name,variant:v.id,scope:'edition',productId:row.productId});
}
async function japaneseCorpusBackup(p:CorpusPrint,v:Copy,market?:any){
 const code=normalize(p.ref.meta.code||p.ref.meta.printedCode||'');
 if(!/^[A-Z0-9.]{1,24}$/.test(code))return;
 let failed=false;
 try{
  const packed=await json(base()+'data/jp-catalog/'+japanBucket(code)+'.json',true,false);
  const q=parseCorpusJapanPrice(p,v,packed?.schema===1?packed.sets?.[code]:undefined,market);
  if(q)return {quote:q,partial:false};
 }catch{failed=true}
 try{
  const legacy=await json(base()+'data/jp/'+code+'.json',true,false);
  return {quote:parseCorpusJapanPrice(p,v,legacy,market),partial:failed};
 }catch{return {partial:true}}
}
export type CorpusPrices={quotes:Quote[];general?:Quote;partial:boolean};
export async function loadCorpusPrices(family:Family,copy?:Copy):Promise<CorpusPrices>{
 let partial=family.partial;const quotes:Quote[]=[];const national:Quote[]=[];let general:Quote|undefined;
 if(!copy)return {quotes,partial};
 const members=family.members.map(p=>({p,v:equivalentCopy(family.primary,copy,p)})).filter((x):x is {p:CorpusPrint;v:Copy}=>!!x.v);
 const replies=await Promise.allSettled(members.map(async ({p,v})=>{
  const [prices,market]=await Promise.all([json(PRICEHOST+p.ref.set+'.json',true,false),json(CORPUS+'marketplaces/'+p.ref.set+'.json',true)]);
  const q=parseCorpusPrice(p,v,prices,market);return {p,v,q,market};
 }));
 const found=replies.flatMap(x=>x.status==='fulfilled'?[x.value]:[]);if(replies.some(x=>x.status==='rejected'))partial=true;
 // A product mapped to more than one printing language is not a language quote.
 for(const x of found){const q=x.q;if(!q)continue;const same=found.filter(y=>byId(y.market?.cards,y.p.ref.id)?.variants?.[y.v.id]?.tcgplayer?.product===q.price.productId);if(new Set(same.map(y=>y.p.print.lang)).size===1)quotes.push(q);else if(!general)general={...q,price:{...q.price,language:'unknown',reference:'general',label:'Referencia de mercado general'}};}
 // Independent fallback: if CardCorpus prices or marketplace mapping failed,
 // still try the verified Pokémon Japan snapshot for every Japanese member.
 const jpReplies=await Promise.allSettled(members.filter(({p})=>p.print.lang==='ja').map(({p,v})=>japaneseCorpusBackup(p,v,found.find(x=>x.p===p)?.market)));
 for(const r of jpReplies){if(r.status==='rejected'){partial=true;continue}if(r.value?.partial)partial=true;if(r.value?.quote)quotes.push(r.value.quote)}
 // The older TCGCSV catalog is retained as a general fallback by exact SKU,
 // set, printed number and finish. It does not certify language.
 for(const {p,v,q,market} of found){
  if(q||general||p.print.lang==='ja')continue;
  const product=fallbackProduct(p,v,market);if(!product)continue;
  try{
   const bucket=await json(base()+'data/tcgplayer/'+bucketOf(product.sku)+'.json',true);
   general=parseCorpusGeneralPrice(p,v,market,bucket?.rows?.[product.sku])||general;
  }catch{/* No reference if the exact backup record is unavailable */}
 }
 // Reuse previously verified public TCGmatch snapshots only (no scraping here).
 for(const {p,v,market} of found){
  const sku=byId(market?.cards,p.ref.id)?.variants?.[v.id]?.tcgplayer;if(!Number.isSafeInteger(sku?.product))continue;
  try{const raw=await json(base()+'data/match/'+sku.product+'.json',true);const r=parseMatchRecord(raw,sku.product);if(!r||numberKey(p.ref.number)!==numberKey(r.number)||normalize(p.ref.meta.code||'')!==normalize(r.setCode)||!p.print.card.illustrator||normalize(p.print.card.illustrator)!==normalize(r.artist))continue;
   for(const item of r.rows){const lang=marketCode(item.language);if(!lang||!['es','es-mx','en','ja'].includes(lang))continue;
    const member=members.find(x=>x.p.print.lang===lang);if(!member)continue;
    // The public price is by language, not by finish. Never attach to a selected parallel.
    if(validCopies(member.p).length!==1)continue;
    national.push(quoteFor(member.p,member.v,{id:'tcgmatch:'+r.catalogId+':'+lang,currency:'CLP',value:item.market,low:item.low,high:item.high,source:'TCGmatch',url:'https://tcgmatch.cl/producto/catalogo/'+r.catalogId,date:r.fetchedAt,language:lang,label:'Captura histórica de TCGmatch · referencia de carta · impresión '+member.v.name,variant:member.v.id,scope:'card',productId:sku.product}));
   }
  }catch{partial=true}
 }
 // Same-language national price takes priority, but never merge numerical columns across sources.
 const all=[...national,...quotes];const preferred=new Map<string,Quote>();
 for(const q of all){const lang=q.price.language;const prev=preferred.get(lang);if(!prev||prev.price.source!=='TCGmatch'&&q.price.source==='TCGmatch'||prev.price.source===q.price.source&&Date.parse(q.price.date)>Date.parse(prev.price.date))preferred.set(lang,q)}
 return {quotes:[...preferred.values()],general,partial};
}
