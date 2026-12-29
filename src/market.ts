import {type Card,type Price,type Lang,variantLabel,variants,normNumber,aliases,canonicalType,canonicalSubtype,variantNames} from './model.ts';
import {productIds} from './images.ts';
import {printedNumbers,matchesCollector} from './printedNumbers.ts';
import type {Member,Option,Print,Quote} from './comparison.ts';

export type MatchRow={language:string;market:number;low?:number;high?:number};
export type MatchRecord={schema:1;productId:number;catalogId:number;number:string;setCode:string;artist:string;sourceUpdated:string|null;fetchedAt:string;printings:string[];rows:MatchRow[];general?:{market:number;low?:number;high?:number}};
const providerCodes:Record<string,string>={english:'en',spanish:'es',japanese:'ja',korean:'ko',french:'fr',german:'de',italian:'it',portuguese:'pt',chinese:'zh','simplified chinese':'zh-Hans','traditional chinese':'zh-Hant','chinese simplified':'zh-Hans','chinese traditional':'zh-Hant',thai:'th',indonesian:'id',russian:'ru',polish:'pl',dutch:'nl',vietnamese:'vi',malay:'ms',filipino:'fil',arabic:'ar','latin american spanish':'es-mx','spanish latin america':'es-mx'};
const forbidden=/^(?:unknown|other|none|undefined|unspecified|unconfirmed|all|any|not specified|sin confirmar|unspecified language)$/i;
const display=new Intl.DisplayNames(['es'],{type:'language',fallback:'none'});
export function marketCode(raw:string):string|undefined{
 if(typeof raw!=='string')return;
 const key=raw.trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');
 if(!key||forbidden.test(key))return;
 if(providerCodes[key])return providerCodes[key];
 // A valid provider language tag or a readable public language label; never an unconfirmed language.
 const tag=raw.trim().replace(/_/g,'-');
 if(/^[a-z]{2,3}(?:-[a-z]{2,8})?$/i.test(tag))try{const label=display.of(tag);if(label)return Intl.getCanonicalLocales(tag)[0]}catch{}
 if(/^[a-z][a-z ]{1,39}$/.test(key))return 'provider:'+key;
}
export function marketLanguageLabel(code:string):string{
 if(code==='unknown')return 'Sin desglose por idioma';
 if(code==='es')return 'Español';
 if(code==='es-mx'||code==='es-MX')return 'Español (Latinoamérica)';
 if(code==='zh-Hans')return 'Chino simplificado';if(code==='zh-Hant')return 'Chino tradicional';
 if(code.startsWith('provider:')){const label=code.slice(9);return label.charAt(0).toUpperCase()+label.slice(1)}
 try{const name=display.of(code);return name?name.charAt(0).toUpperCase()+name.slice(1):code}catch{return code}
}
export const isCatalogLang=(code:string):code is Lang=>['en','es','es-mx','ja'].includes(code);
const positive=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0;
const date=(x:unknown):x is string=>typeof x==='string'&&Number.isFinite(Date.parse(x));
export function parseMatchRecord(raw:unknown,expectedProduct:number):MatchRecord|undefined{
 if(!raw||typeof raw!=='object')return;
 const r=raw as MatchRecord;
 if(r.schema!==1||r.productId!==expectedProduct||!positive(r.catalogId)||typeof r.number!=='string'||!/^\w+[.-]?\w*\/\w+[.-]?\w*$/.test(r.number)||typeof r.setCode!=='string'||!r.setCode||typeof r.artist!=='string'||!r.artist||!date(r.fetchedAt)||r.sourceUpdated!==null&&!date(r.sourceUpdated)||!Array.isArray(r.printings)||!Array.isArray(r.rows))return;
 const rows:MatchRow[]=[];const seen=new Set<string>(),duplicates=new Set<string>();
 for(const row of r.rows){
  const code=marketCode(row?.language);if(!code||!positive(row.market))continue;
  if(seen.has(code)){duplicates.add(code);continue}seen.add(code);
  rows.push({language:row.language,market:row.market,low:positive(row.low)?row.low:undefined,high:positive(row.high)?row.high:undefined});
 }
 const g=r.general;const general=g&&positive(g.market)?{market:g.market,low:positive(g.low)?g.low:undefined,high:positive(g.high)?g.high:undefined}:undefined;
 return {...r,general,printings:r.printings.filter(x=>typeof x==='string'),rows:rows.filter(x=>!duplicates.has(marketCode(x.language)!))};
}
const labelPrinting=(v:string)=>({'normal':'Normal','holofoil':'Holofoil','foil':'Holofoil','reverse holofoil':'Reverse Holo','reverse holo':'Reverse Holo','1st edition':'Primera edición','first edition':'Primera edición'} as Record<string,string>)[v.trim().toLowerCase()];
export function recordMatchesCard(r:MatchRecord,card:Card){
 const [n,total]=r.number.split('/');
 const printed=printedNumbers[card.id];
 if(printed&&(r.productId!==printed.productId||r.catalogId!==printed.catalogId||r.setCode!==printed.setCode))return false;
 const mappedSet=aliases[r.setCode.toUpperCase()];
 if(mappedSet&&mappedSet!==card.set.id)return false;
 return productIds(card).includes(r.productId)&&matchesCollector(card,n,total)&&(!card.illustrator||card.illustrator.trim().normalize('NFC')===r.artist);
}
export function supportsVariant(r:MatchRecord,m:Member){
 const c=m.print.card;
 if(!recordMatchesCard(r,c)||!productIds(c,m.variant).includes(r.productId))return false;
 const d=c.variants_detailed?.find(x=>'detail:'+x.variantId===m.variant);
 // The Base Set product is the unlimited Holofoil SKU, not the shadowless
 // or first-edition prints. Other unverified fine-grained subtypes stay blank.
 const label=d?.subtype&&canonicalSubtype(d.subtype)==='unlimited'&&!d.stamp?.length&&!d.foil?variantNames[canonicalType(d.type)]:variantLabel(c,m.variant);
 return r.printings.some(p=>labelPrinting(p)===label);
}
export function matchQuotes(option:Option|undefined,records:MatchRecord[]):Quote[]{
 if(!option)return [];
 const out:Quote[]=[];
 for(const r of records){
  const members=option.members.filter(m=>supportsVariant(r,m));
  if(!members.length)continue;
  for(const row of r.rows){
   const language=marketCode(row.language);if(!language)continue;
   const m=members.find(m=>m.print.lang===language)||members[0];
   const distinct=variants(m.print.card).filter(v=>productIds(m.print.card,v).includes(r.productId));
   // The public source provides by-language card totals, not a by-finish table.
   // A single known finish can be used as a reference; multiple finishes are explicitly marked.
   const scope=r.printings.length===1&&distinct.length===1&&members.some(x=>x.print.lang===language)&&!m.print.card.variants_detailed?.some(d=>d.subtype)?'edition':'card';
   const price:Price={id:'tcgmatch:'+r.catalogId+':'+language,currency:'CLP',value:row.market,low:row.low,high:row.high,source:'TCGmatch',url:'https://tcgmatch.cl/producto/catalogo/'+r.catalogId,date:r.fetchedAt,language,label:scope==='card'?'Precio de mercado publicado por TCGmatch · referencia de carta, acabado no desglosado':'Precio de mercado por idioma publicado por TCGmatch · único acabado identificado',variant:m.variant,scope,productId:r.productId};
   out.push({...m,price});
  }
 }
 return out;
}
// Keep all languages actually listed by market sources, plus the three preferred rows.
export function marketLanguages(prints:Print[],records:MatchRecord[],quotes:Quote[]){
 const all=new Set(['es','en','ja']);
 for(const r of records)if(prints.some(p=>recordMatchesCard(r,p.card)))for(const row of r.rows){const l=marketCode(row.language);if(l)all.add(l)}
 for(const q of quotes)if(q.price.language!=='unknown')all.add(q.price.language);
 return [...all];
}
