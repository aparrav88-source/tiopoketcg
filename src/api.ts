import {parseMatchRecord,type MatchRecord} from './market';
import {productIds} from './images';
import {familyTargets,isFamilyMatch,type Print} from './comparison';
import {aliases,normNumber,parseQuery,parseJapanListings,type Card,type Lang,type Result,type SetInfo} from './model';
import snapshots from './snapshots.json';
import {classicResults, matchesCollector,printedSetMatches} from './printedNumbers';
const API='https://api.tcgdex.net/v2';
export const asset=(path:string)=>import.meta.env.BASE_URL+path;
export const sampleImages:Record<string,string>={'sv06-082':'images/alakazam-test.jpeg','30th-064':'images/mewtwo-test.jpeg'};
const fixtures=snapshots as Record<string,Card>;
export const samples:Result[]=['sv06-082','30th-064'].map(id=>({...fixtures['en:'+id],lang:'en',sample:true}));
export function imageUrl(c:{id:string;image?:string},quality:'low'|'high'='high'){return c.image?c.image+'/'+quality+'.webp':undefined}
export function fallbackImage(id:string){return sampleImages[id]?asset(sampleImages[id]):undefined}
async function get<T>(lang:Lang,path:string):Promise<T>{
 const res=await fetch(API+'/'+lang+'/'+path,{signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error('TCGdex: HTTP '+res.status);return res.json() as Promise<T>
}
const setCache=new Map<Lang,Promise<SetInfo[]>>();
function sets(lang:Lang){if(!setCache.has(lang))setCache.set(lang,get<SetInfo[]>(lang,'sets').catch(e=>{setCache.delete(lang);throw e}));return setCache.get(lang)!}
async function japanPrices(card:Card):Promise<Card>{
 const code=card.set.id.toUpperCase();
 if(!/^[A-Z0-9.]{1,24}$/.test(code))return card;
 try{
  const res=await fetch(asset('data/jp/'+encodeURIComponent(code)+'.json'),{signal:AbortSignal.timeout(6000),cache:'no-store'});
  if(!res.ok)return card;
  const listings=parseJapanListings(await res.json(),card);
  return listings.length?{...card,japanListings:listings}:card;
 }catch{return card}
}
// OCR may misread the printed set badge. Never accept a set code that
// contradicts the confirmed denominator in the Japanese catalogue.
export async function confirmJapaneseScan(query:string,preferJapanese=false):Promise<{query:string;suggested:boolean}>{
 const parsed=parseQuery(query);
 if((!preferJapanese&&parsed.lang!=='ja')||!parsed.number||!parsed.total)return {query,suggested:false};
 const number=parsed.number+'/'+parsed.total;
 try{
  const eligible=(await sets('ja')).filter(s=>s.cardCount?.official===Number(parsed.total));
  if(parsed.code&&eligible.some(s=>s.id.toUpperCase()===parsed.code))return {query:parsed.code+' JP '+number,suggested:false};
  if(eligible.length===1)return {query:eligible[0].id.toUpperCase()+' JP '+number,suggested:true};
 }catch{/* Do not guess when metadata is unavailable. */}
 return {query:number+' JP',suggested:true};
}
export async function detail(lang:Lang,id:string):Promise<{card:Card;cached:boolean}>{
 let card:Card,cached=false;
 try{card=await get<Card>(lang,'cards/'+encodeURIComponent(id))}
 catch(e){if(!fixtures[lang+':'+id])throw e;card=fixtures[lang+':'+id];cached=true}
 if(lang==='ja')card=await japanPrices(card);
 return {card,cached};
}
export async function search(raw:string,language:Lang|'all'):Promise<{results:Result[];partial:boolean}>{
 const q=raw.trim(), parsed=parseQuery(q);if(!q)return {results:samples,partial:false};
 const langs:Lang[]=parsed.lang?[parsed.lang]:language==='all'?['en','es-mx','es','ja']:[language];
 const calls=langs.map(async lang=>{
  const all=await sets(lang);
  const code=parsed.code?.toUpperCase();
  let eligible=all;
  if(code){const mapped=lang==='ja'?code:aliases[code]||code;eligible=all.filter(s=>s.id.toUpperCase()===mapped.toUpperCase()||s.name.toUpperCase()===code)}
  if(parsed.total&&/^\d+$/.test(parsed.total))eligible=eligible.filter(s=>s.cardCount?.official===Number(parsed.total)||printedSetMatches(s.id,parsed.total!));
  if(code&&eligible.length===0)return [];
  let items:Result[]=[];
  if(parsed.number&&(code||parsed.total)&&eligible.length<=12){
   const batches=await Promise.all(eligible.map(s=>get<{cards:Result[]}>(lang,'sets/'+encodeURIComponent(s.id)).then(d=>d.cards.map(c=>({...c,lang,set:s})))));
   items=batches.flat();
  }else{
   const filter=parsed.number?'localId='+encodeURIComponent(normNumber(parsed.number)):'name='+encodeURIComponent(q);
   const cards=await get<Result[]>(lang,'cards?'+filter);
   items=cards.map(c=>({...c,lang,set:all.find(s=>c.id.startsWith(s.id+'-')&&c.id.slice(s.id.length+1)===c.localId)}));
  }
  return items.filter(c=>(!parsed.number||matchesCollector(c,parsed.number,parsed.total))&&(!(code||parsed.total)||eligible.some(s=>s.id===c.set?.id)));
 });
 const replies=await Promise.allSettled(calls);
 const results=replies.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 // Verified printed identities also survive a catalogue response filtered by internal IDs.
 const code=parsed.code?.toUpperCase();
 if(parsed.number&&langs.includes('en')&&(!code||(aliases[code]||code).toLowerCase()==='cel25cc')){
  const verified=classicResults(parsed.number,parsed.total);
  for(const r of verified.reverse())if(!results.some(x=>x.id===r.id&&x.lang===r.lang))results.unshift(r);
 }
 const partial=replies.some(r=>r.status==='rejected');
 if(partial){
  for(const [key,card] of Object.entries(fixtures)){
   const lang=key.split(':')[0] as Lang;
   if(!langs.includes(lang))continue;
   const code=parsed.code?.toUpperCase();
   const setMatch=!code||card.set.id.toUpperCase()===(lang==='ja'?code:aliases[code]||code).toUpperCase();
   const ok=parsed.number?matchesCollector(card,parsed.number,parsed.total)&&setMatch:card.name.toLowerCase().includes(q.toLowerCase());
   if(ok&&!results.some(x=>x.lang===lang&&x.id===card.id))results.push({...card,lang,sample:true});
  }
 }
 return {results,partial};
}
export function related(card:Card,lang:Lang):Result[]{
 if(card.id==='sv06-082'&&lang!=='ja')return [{...fixtures['ja:SV6-049'],lang:'ja'}];
 if(card.id==='SV6-049')return [{...fixtures['en:sv06-082'],lang:'en'}];
 if(card.id==='30th-064'&&lang!=='ja')return [{...fixtures['ja:M6a-055'],lang:'ja'}];
 if(card.id==='M6a-055')return [{...fixtures['en:30th-064'],lang:'en'}];
 return [];
}

// Fetch every verified print in parallel; a missing translation never blocks the others.
export async function printFamily(primary:Print):Promise<Print[]>{
 const list=await Promise.allSettled(familyTargets(primary).map(async target=>{
  const result={...await detail(target.lang,target.id),lang:target.lang};
  return isFamilyMatch(primary,result,target.id)?result:null;
 }));
 return [primary,...list.flatMap(x=>x.status==='fulfilled'&&x.value?[x.value]:[])];
}


// Read only site-owned snapshots. The public-market sync runs on GitHub Actions.
export async function loadMatchFamily(prints:Print[]):Promise<MatchRecord[]>{
 const ids=[...new Set(prints.flatMap(p=>productIds(p.card)))];
 const results=await Promise.all(ids.map(async id=>{
  try{
   const r=await fetch(asset('data/match/'+id+'.json'),{signal:AbortSignal.timeout(4500),cache:'no-store'});
   if(!r.ok)return undefined;
   return parseMatchRecord(await r.json(),id);
  }catch{return undefined}
 }));
 return results.filter((r):r is MatchRecord=>!!r);
}
