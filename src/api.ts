import {aliases,normNumber,parseQuery,type Card,type Lang,type Result,type SetInfo,type Price} from './model';
import snapshots from './snapshots.json';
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
export async function detail(lang:Lang,id:string):Promise<{card:Card;cached:boolean}>{
 try{return {card:await get<Card>(lang,'cards/'+encodeURIComponent(id)),cached:false}}
 catch(e){if(fixtures[lang+':'+id])return {card:fixtures[lang+':'+id],cached:true};throw e}
}
export async function search(raw:string,language:Lang|'all'):Promise<{results:Result[];partial:boolean}>{
 const q=raw.trim(), parsed=parseQuery(q);if(!q)return {results:samples,partial:false};
 const langs:Lang[]=parsed.lang?[parsed.lang]:language==='all'?['en','es-mx','es','ja']:[language];
 const calls=langs.map(async lang=>{
  const all=await sets(lang);
  const code=parsed.code?.toUpperCase();
  let eligible=all;
  if(code){const mapped=lang==='ja'?code:aliases[code]||code;eligible=all.filter(s=>s.id.toUpperCase()===mapped.toUpperCase()||s.name.toUpperCase()===code)}
  if(parsed.total&&/^\d+$/.test(parsed.total))eligible=eligible.filter(s=>s.cardCount?.official===Number(parsed.total));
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
  return items.filter(c=>(!parsed.number||normNumber(c.localId)===normNumber(parsed.number))&&(!(code||parsed.total)||eligible.some(s=>s.id===c.set?.id)));
 });
 const replies=await Promise.allSettled(calls);
 const results=replies.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 const partial=replies.some(r=>r.status==='rejected');
 if(partial){
  for(const [key,card] of Object.entries(fixtures)){
   const lang=key.split(':')[0] as Lang;
   if(!langs.includes(lang))continue;
   const code=parsed.code?.toUpperCase();
   const setMatch=!code||card.set.id.toUpperCase()===(lang==='ja'?code:aliases[code]||code).toUpperCase();
   const ok=parsed.number?normNumber(card.localId)===normNumber(parsed.number)&&(!parsed.total||Number(parsed.total)===card.set.cardCount?.official)&&setMatch:card.name.toLowerCase().includes(q.toLowerCase());
   if(ok&&!results.some(x=>x.lang===lang&&x.id===card.id))results.push({...card,lang,sample:true});
  }
 }
 return {results,partial};
}
export const localPrices:Record<string,Price[]>={
 'sv06-082':[
  {id:'cc-es',currency:'CLP',value:690,source:'Singles Collector Center',url:'https://singles.collectorcenter.cl/products/stcg-card-bf4f068d-97c7-4a96-82bb-b93215728268',date:'2026-12-25',language:'es',label:'Oferta publicada · español (región no especificada) · NM',variant:'reverse'},
  {id:'ps-en',currency:'CLP',value:1000,source:'Pokestop',url:'https://pokestop.cl/productos/alakazam-holo-ingles-082-167/',date:'2026-12-25',language:'en',label:'Oferta publicada · agotada',variant:'holo'}],
 '30th-064':[
  {id:'sh-en',currency:'CLP',value:3000,source:'Shogun TCG',url:'https://shoguntcg.cl/producto/mewtwo-ex-064-128-30th-celebration/',date:'2026-12-25',language:'en',label:'Oferta publicada · NM',variant:'holo'},
  {id:'sh-es',currency:'CLP',value:2000,source:'Shogun TCG',url:'https://shoguntcg.cl/producto/mewtwo-ex-064-128-30th-celebration/',date:'2026-12-25',language:'es',label:'Oferta publicada · español (región no especificada) · agotada',variant:'holo'}]
};
export function related(card:Card,lang:Lang):Result[]{
 if(card.id==='sv06-082'&&lang!=='ja')return [{...fixtures['ja:SV6-049'],lang:'ja'}];
 if(card.id==='SV6-049')return [{...fixtures['en:sv06-082'],lang:'en'}];
 if(card.id==='30th-064'&&lang!=='ja')return [{...fixtures['ja:M6a-055'],lang:'ja'}];
 if(card.id==='M6a-055')return [{...fixtures['en:30th-064'],lang:'en'}];
 return [];
}
