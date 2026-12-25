import type {Card,Price} from './model';
export const cardMochiHome='https://cardmochi.com/';
export const cardMochiPlans='https://cardmochi.com/api/';
export type JapaneseVersion={id:string;name:string;label:string;value:number;date:string;confidence:string;approx:boolean};
export function priceChartingLink(card:Card){
 if(card.id.toUpperCase()==='SV6-049')return 'https://www.pricecharting.com/game/pokemon-japanese-mask-of-change/alakazam-49';
 if(card.id.toUpperCase()==='M6A-055')return 'https://www.pricecharting.com/game/pokemon-japanese-30th-celebration/mewtwo-ex-55';
 return 'https://www.pricecharting.com/search-products?type=prices&q='+encodeURIComponent('Pokemon Japanese '+card.set.id+' '+card.localId+' '+card.name);
}
const normalized=(s:string)=>s.trim().toUpperCase().replace(/^0+(?=\d)/,'');
export function matchingVersions(raw:unknown,card:Card):JapaneseVersion[]{
 if(!raw||typeof raw!=='object'||!Array.isArray((raw as {data?:unknown}).data))return [];
 const {data}=raw as {data:unknown[]};
 return data.flatMap(value=>{
  if(!value||typeof value!=='object')return [];
  const r=value as Record<string,any>;
  if(r.game!=='pokemon'||r.kind!=='card'||r.language!=='ja'||typeof r.id!=='string'||typeof r.set!=='string'||r.set.toUpperCase()!==card.set.id.toUpperCase())return [];
  if(typeof r.number!=='string')return [];
  const printed=r.number.toUpperCase().startsWith(card.set.id.toUpperCase()+'-')?r.number.slice(card.set.id.length+1):r.number;
  if(normalized(printed.split('/')[0])!==normalized(card.localId))return [];
  const p=r.price?.jp;
  if(!p||p.currency!=='JPY'||typeof p.value!=='number'||!Number.isFinite(p.value)||p.value<=0||typeof p.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.date))return [];
  return [{id:r.id,name:String(r.name?.en||r.name?.ja||card.name),label:String(r.label?.en||r.label?.ja||r.version||r.id),value:p.value,date:p.date,confidence:['high','medium','low'].includes(p.confidence)?p.confidence:'unknown',approx:p.approx===true}];
 });
}
export async function fetchJapaneseVersions(card:Card,key:string,signal?:AbortSignal):Promise<JapaneseVersion[]>{
 if(!key.trim())throw Error('Ingresa tu clave personal de CardMochi.');
 const query=new URLSearchParams({q:card.id,game:'pokemon',set:card.set.id,limit:'10'});
 const r=await fetch('https://cardmochi.com/api/v1/search/?'+query,{headers:{Authorization:'Bearer '+key.trim()},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)});
 if(r.status===401||r.status===403)throw Error('Clave no válida o sin acceso. Revisa tu cuenta de CardMochi.');
 if(r.status===429)throw Error('Límite de consultas alcanzado. Intenta cuando se renueve tu cuota.');
 if(!r.ok)throw Error('CardMochi no respondió correctamente (HTTP '+r.status+').');
 return matchingVersions(await r.json(),card);
}
const confidenceLabels:Record<string,string>={high:'alta',medium:'media',low:'baja',unknown:'no indicada'};
export function cardMochiPrice(v:JapaneseVersion,variant:string):Price{
 return {id:'cardmochi:'+v.id,currency:'JPY',value:v.value,source:'Prices from CardMochi',url:cardMochiHome,date:v.date,language:'ja',label:'Precio de Japón · '+v.label+' · confianza '+confidenceLabels[v.confidence]+(v.approx?' · aproximado':''),variant};
}
export function manualJapanesePrice(value:number,currency:'USD'|'JPY',date:string,variant:string):Price|undefined{
 if(!Number.isFinite(value)||value<=0||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return undefined;
 return {id:'personal-jp',currency,value,source:'Referencia personal',url:'',date,language:'ja',label:'Valor ingresado por el usuario · no verificado · uso personal',variant};
}
