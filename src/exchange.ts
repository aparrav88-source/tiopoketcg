import type {Currency,CartItem,Price} from './model';
import {isAllowedPrice} from './model.ts';
export type ForeignCurrency='USD'|'EUR'|'JPY';
export type Rate={rate:number;date:string;cached:boolean};
export type Rates=Record<ForeignCurrency,Rate|undefined>;
export const fxSource='Frankfurter';
const endpoint='https://api.frankfurter.dev/v2/rate/';
const storageKey='tiopoketcg-fx-v1';
export const fallbackRates:Rates={
 USD:{rate:1015.06,date:'2026-12-25',cached:true},
 EUR:{rate:1085.13,date:'2026-12-25',cached:true},
 JPY:{rate:6.2679,date:'2026-12-25',cached:true}
};
function validRate(x:unknown):x is Rate{
 if(!x||typeof x!=='object')return false;
 const v=x as Rate;
 return typeof v.rate==='number'&&Number.isFinite(v.rate)&&v.rate>0&&typeof v.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&!Number.isNaN(Date.parse(v.date));
}
export function initialRates():Rates{
 try{
  const stored=JSON.parse(localStorage.getItem(storageKey)||'{}');
  return Object.fromEntries((['USD','EUR','JPY'] as const).map(c=>[c,validRate(stored[c])&&stored[c].date>=fallbackRates[c]!.date?{...stored[c],cached:true}:fallbackRates[c]])) as Rates;
 }catch{return fallbackRates}
}
export async function refreshRates(previous:Rates):Promise<Rates>{
 const next={...previous};
 await Promise.all((['USD','EUR','JPY'] as const).map(async c=>{
  try{
   const res=await fetch(endpoint+c+'/CLP',{signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error('Tipo de cambio HTTP '+res.status);
   const v=await res.json();
   if(v.base!==c||v.quote!=='CLP'||!validRate(v))throw Error('Tipo de cambio inválido');
   if(!next[c]||v.date>=next[c]!.date)next[c]={rate:v.rate,date:v.date,cached:false};
  }catch{/* Retain last verified rate, visibly labeled as cached */}
 }));
 try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{/* Storage is optional */}
 return next;
}
export function toCLP(value:number,currency:Currency,rates:Rates):number|undefined{
 if(!Number.isFinite(value)||value<0)return undefined;
 if(currency==='CLP')return Math.round(value);
 const rate=rates[currency];
 return rate?Math.round(value*rate.rate):undefined;
}
export function cartCLP(cart:CartItem[],rates:Rates){
 return cart.reduce((r,item)=>{
  const unit=toCLP(item.price.value,item.price.currency,rates);
  return unit===undefined?{total:r.total,missing:r.missing+item.quantity}:{total:r.total+unit*item.quantity,missing:r.missing};
 },{total:0,missing:0});
}
export function rateDate(price:Price,rates:Rates){return price.currency==='CLP'?'':rates[price.currency]?.date||''}
export function rateValue(price:Price,rates:Rates){return price.currency==='CLP'?'':rates[price.currency]?.rate??''}
export function exportCLP(cart:CartItem[],rates:Rates,approvedOnly=false){
 const cell=(v:unknown)=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const header=['Carta','ID','Idioma impresión','Variante','Moneda original','Precio unitario original','Cantidad','Subtotal original','Precio unitario CLP','Subtotal CLP','Tipo de cambio CLP','Fecha tipo de cambio','Proveedor cambio','Fuente del precio','Idioma del precio','Fecha precio','URL','Detalle referencia'];
 const locale={en:'Inglés',es:'Español', 'es-mx':'Español (Latinoamérica)',ja:'Japonés'};
 return '\uFEFF'+[header,...cart.map(x=>{
  if(approvedOnly&&!isAllowedPrice(x.price))return [x.name,x.cardId,locale[x.lang],x.variantLabel||x.variant,'','',x.quantity,'','','','','','','','','','','Referencia anterior excluida'];
  const unit=toCLP(x.price.value,x.price.currency,rates);
  return [x.name,x.cardId,locale[x.lang],x.variantLabel||x.variant,x.price.currency,x.price.value,x.quantity,x.price.value*x.quantity,unit,unit===undefined?'':unit*x.quantity,rateValue(x.price,rates),rateDate(x.price,rates),x.price.currency==='CLP'?'':fxSource,(x.price.source==='TCGplayer · TCGdex'?'TCGplayer':x.price.source),x.price.language==='unknown'?'No confirmado':locale[x.price.language],x.price.date,x.price.url,x.price.label];
 })].map(row=>row.map(cell).join(';')).join('\r\n');
}
