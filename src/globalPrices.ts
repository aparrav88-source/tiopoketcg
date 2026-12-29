import {editionCompatible,identityMatchesRecord} from './identity.ts';
import {productIds} from './images.ts';
import {canonicalType,canonicalSubtype,internationalPrices,normNumber,variants,type Card} from './model.ts';
import {collectorCode} from './printedNumbers.ts';
import {supportsVariant,type MatchRecord} from './market.ts';
import type {Option,Quote} from './comparison.ts';
export type GlobalPrinting={printing:string;market:number;low?:number;high?:number};
export type GlobalRecord={id:number;name:string;number:string;groupId:number;setName:string;setCode:string;date:string;values:GlobalPrinting[]};
export const bucketOf=(id:number)=>id%32;
const positive=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function parseGlobalRecord(raw:unknown,id:number):GlobalRecord|undefined{
 if(!raw||typeof raw!=='object')return;
 const r=raw as GlobalRecord;
 if(r.id!==id||!Number.isSafeInteger(id)||id<1||typeof r.name!=='string'||typeof r.number!=='string'||!Number.isSafeInteger(r.groupId)||typeof r.setName!=='string'||typeof r.setCode!=='string'||typeof r.date!=='string'||!Number.isFinite(Date.parse(r.date))||!Array.isArray(r.values))return;
 const counts=new Map<string,number>();
 for(const v of r.values)if(typeof v?.printing==='string'){const k=normal(v.printing);counts.set(k,(counts.get(k)||0)+1)}
 const values=r.values.filter(v=>v&&typeof v.printing==='string'&&counts.get(normal(v.printing))===1&&positive(v.market)).map(v=>({...v,low:positive(v.low)?v.low:undefined,high:positive(v.high)?v.high:undefined}));
 if(!values.length)return;
 return {...r,values};
}
export function globalMatchesCard(r:GlobalRecord,card:Card){
 if(!productIds(card).includes(r.id))return false;
 const [n,d]=collectorCode(card).split('/'),[rn,rd]=r.number.split('/');
 if(!rn||normNumber(n)!==normNumber(rn)||d&&rd&&normNumber(d)!==normNumber(rd))return false;
 if(card.marketIdentity&&identityMatchesRecord(card.marketIdentity,r))return true;
 return editionCompatible(card.set,r);
}
function printingFor(card:Card,variant:string,r:GlobalRecord){
 if(!globalMatchesCard(r,card)||!productIds(card,variant).includes(r.id))return;
 const d=card.variants_detailed?.find(x=>'detail:'+x.variantId===variant);
 const base=canonicalType(d?.type||variant),sub=d?.subtype?canonicalSubtype(d.subtype):'';
 let allowed:string[]=[];
 if(sub==='unlimited')allowed=['unlimited holofoil','holofoil','unlimited'];
 else if(sub||d?.stamp?.length||d?.foil||d?.size?.toLowerCase()==='jumbo'){
  // Exact dedicated product IDs may describe stamped or jumbo cards; never
  // transfer a shared SKU price to an unverified physical finish.
  if(variants(card).filter(v=>productIds(card,v).includes(r.id)).length!==1||sub)return;
  allowed=base==='holo'?['holofoil','foil']:base==='reverse'?['reverse holofoil','reverse holo']:base==='normal'?['normal']:[];
 }else allowed=({holo:['holofoil','foil'],reverse:['reverse holofoil','reverse holo'],normal:['normal'],firstEdition:['1st edition','1st edition holofoil','first edition','first edition holofoil'],'wPromo':['w promo']} as Record<string,string[]>)[base]||[];
 const found=r.values.filter(v=>allowed.includes(normal(v.printing)));
 return found.length===1?found[0]:undefined;
}
/** A general quote has no verified printing language. The renderer shows
 * it as a general reference row in the same table, and allows it as an explicit general cart reference. */
export function generalQuote(option:Option|undefined,match:MatchRecord[],global:GlobalRecord[]):Quote|undefined{
 if(!option)return;
 const choices:Quote[]=[];
 for(const m of option.members){
  const card=m.print.card;
  for(const r of match)if(r.general&&supportsVariant(r,m)){
   const p=r.general;
   choices.push({...m,price:{id:'match-general:'+r.catalogId,currency:'CLP',value:p.market,low:p.low,high:p.high,source:'TCGmatch',url:'https://tcgmatch.cl/producto/catalogo/'+r.catalogId,date:r.fetchedAt,language:'unknown',label:'Referencia general de mercado local',variant:m.variant,scope:'card',productId:r.productId}});
  }
  if(m.print.lang!=='ja')for(const r of global){
   const p=printingFor(card,m.variant,r);if(!p)continue;
   choices.push({...m,price:{id:'tcgplayer-global:'+r.id+':'+p.printing,currency:'USD',value:p.market,low:p.low,high:p.high,source:'TCGplayer',url:'https://www.tcgplayer.com/product/'+r.id,date:r.date,language:'unknown',label:'Referencia general internacional · datos vía TCGCSV',variant:m.variant,scope:'edition',productId:r.id}});
  }
  for(const p of internationalPrices(card,m.variant)){
   if(p.language!=='unknown'||!p.productId||!productIds(card,m.variant).includes(p.productId)||!positive(p.value)||!Number.isFinite(Date.parse(p.date)))continue;
   const d=card.variants_detailed?.find(x=>'detail:'+x.variantId===m.variant);
   if(d&&(d.stamp?.length||d.foil||d.size?.toLowerCase()==='jumbo'||d.subtype&&canonicalSubtype(d.subtype)!=='unlimited')&&variants(card).filter(v=>productIds(card,v).includes(p.productId!)).length!==1)continue;
   choices.push({...m,price:{...p,label:'Referencia general internacional · datos vía TCGdex'}});
  }
 }
 // Exact product+finish only. When different SKUs remain possible, do not
 // arbitrarily pick one by price. A local reference wins over an international one.
 for(const source of ['TCGmatch','TCGplayer']){
  const list=choices.filter(q=>q.price.source===source);
  if(!list.length)continue;
  // Prefer the selected member when different translations have distinct
  // product IDs. Do not choose between ambiguous products within one print.
  for(const member of option.members){
   const own=list.filter(q=>q.print===member.print&&q.variant===member.variant);
   if(!own.length||new Set(own.map(q=>q.price.productId)).size!==1)continue;
   own.sort((a,b)=>Date.parse(b.price.date)-Date.parse(a.price.date));
   return {...own[0],price:{...own[0].price,reference:'general'}};
  }
 }
}
