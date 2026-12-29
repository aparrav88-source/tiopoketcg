import {printedVariant,type MarketIdentity} from './identity.ts';
export type Lang='en'|'es'|'es-mx'|'ja';
export const languages:Record<Lang,string>={en:'Inglés',es:'Español (Europa)','es-mx':'Español (Latinoamérica)',ja:'Japonés'};
export type Currency='CLP'|'USD'|'EUR'|'JPY';
export type Brief={id:string;name:string;localId:string;image?:string;collectorNumber?:string};
export type SetInfo={id:string;name:string;cardCount?:{official:number;total:number}};
export type TCGPrice={marketPrice?:number;lowPrice?:number;highPrice?:number;productId?:number};
export type Pricing={tcgplayer?:({unit:string;updated:string}&Record<string,unknown>)|null;cardmarket?:({unit:string;updated:string;idProduct:number}&Record<string,unknown>)|null};
export type JapaneseListing={productId:number;name:string;printing:string;market:number|null;low:number|null;high:number|null;date:string};
export type Card=Brief&{marketIdentity?:MarketIdentity;identityUnavailable?:boolean;japanListings?:JapaneseListing[];set:SetInfo;illustrator?:string;rarity?:string;variants?:Record<string,boolean>;variants_detailed?:{type:string;subtype?:string;size?:string;foil?:string;stamp?:string[];variantId:string;pricing?:Pricing;thirdParty?:{tcgplayer?:number}}[];pricing?:Pricing;dexId?:number[]};
export type Result=Brief&{lang:Lang;set?:SetInfo;sample?:boolean;corpus?:import("./corpus").CorpusRef};
export type Price={id:string;currency:Currency;value:number;source:string;url:string;date:string;language:string;label:string;variant:string;low?:number;high?:number;scope?:'card'|'edition';productId?:number;reference?:'general'};
export type CartItem={key:string;name:string;cardId:string;image?:string;lang:string;catalogLang?:Lang;variant:string;variantLabel?:string;price:Price;quantity:number};
export const aliases:Record<string,string>={TWM:'sv06',CEL:'cel25',CCC:'cel25cc',BS:'base1',DLR:'me06','30C':'30th',PAL:'sv02',SVI:'sv01',OBF:'sv03',MEW:'sv03.5',PAR:'sv04',PAF:'sv04.5',TEF:'sv05',SFA:'sv06.5',SCR:'sv07',SSP:'sv08',PRE:'sv08.5',JTG:'sv09',DRI:'sv10',BLK:'sv10.5b',WHT:'sv10.5w',SVP:'svp'};
export const normNumber=(v:string)=>v.toUpperCase().replace(/^(\D*)0+(?=\d)/,'$1');
export function parseQuery(raw:string){
 const s=raw.toUpperCase().trim().replace(/\s*\/\s*/g,'/');
 const n=s.match(/\b([A-Z]{0,3}\d{1,4})\/([A-Z]{0,3}\d{1,4})\b/);
 const token=s.match(/(?:^|\s)([A-Z0-9.]{2,8})\s+(?:(EN|ES|JP|JA)\s*)?([A-Z]{0,3}\d{1,4})(?:\/|$)/);
 const lang= /\b(?:JP|JA)\b/.test(s)?'ja':/\bES\b/.test(s)?'es-mx':/\bEN\b/.test(s)?'en':undefined;
 const code=token?.[1]; return {number:n?.[1]||token?.[3]||(/^[A-Z]{0,3}\d{1,4}$/.test(s)?s:undefined),total:n?.[2],code,lang:lang as Lang|undefined};
}
export function parseOCR(raw:string){
 const text=raw.toUpperCase().replace(/\s*\/\s*/g,'/').replace(/\b3OC\b/g,'30C');
 const matches=[...text.matchAll(/\b([A-Z]{0,2}\d{1,4})\/([A-Z]{0,2}\d{1,4})\b/g)];
 const n=matches.at(-1);
 if(!n) return '';
 const prefix=text.slice(Math.max(0,n.index!-35),n.index!);
 const known=Object.keys(aliases).find(k=>new RegExp('(?:^|[^A-Z0-9])'+k+'(?:\\s*(?:EN|ES))?(?:[^A-Z0-9]|$)').test(prefix));
 const jp=/(?:^|[^A-Z0-9])((?:SV|S|M)\d{1,2}[A-Z]?)[\s\]):-]*$/.exec(prefix)?.[1];
 if(jp&&!known)return [jp,'JP',n[0]].join(' ');
 const lang=/(?:EN|ES)\s*$/.exec(prefix)?.[0].trim()||'';
 return [known,lang,n[0]].filter(Boolean).join(' ');
}
export const formatMoney=(v:number,c:Currency)=>new Intl.NumberFormat('es-CL',{style:'currency',currency:c,maximumFractionDigits:c==='CLP'||c==='JPY'?0:2}).format(v);
export const listingId=(v:JapaneseListing)=>'tcg-jp:'+v.productId+':'+v.printing.toLowerCase();
export function japaneseListingLabel(v:JapaneseListing){
 const name=v.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/master\s*ball/.test(name))return 'Master Ball · Reverse Holo';
 if(/poke\s*ball/.test(name))return 'Poké Ball · Reverse Holo';
 const suffix=v.name.match(/\d+\s*\/\s*\d+\s+(.+)$/)?.[1]?.trim();
 const printing=({normal:'Normal',holofoil:'Holofoil','reverse holofoil':'Reverse Holo',foil:'Holofoil'} as Record<string,string>)[v.printing.toLowerCase()]||v.printing;
 return suffix?suffix.replace(/^\(|\)$/g,'')+' · '+printing:printing;
}
export function parseJapanListings(raw:unknown,card:Card):JapaneseListing[]{
 if(!raw||typeof raw!=='object')return [];
 const r=raw as Record<string,unknown>,official=card.set.cardCount?.official;
 if(r.schema!==1||r.setCode!==card.set.id.toUpperCase()||r.official!==official||!Number.isInteger(r.groupId)||typeof r.sourceUpdated!=='string'||Number.isNaN(Date.parse(r.sourceUpdated))||!r.cards||typeof r.cards!=='object'||!/^\d+$/.test(card.localId))return [];
 const rows=(r.cards as Record<string,unknown>)[String(Number(card.localId))];
 if(!Array.isArray(rows))return [];
 const positive=(x:unknown):number|null=>typeof x==='number'&&Number.isFinite(x)&&x>0?x:null;
 return rows.flatMap(x=>{
  if(!x||!Number.isSafeInteger(x.productId)||x.productId<1||typeof x.name!=='string'||typeof x.printing!=='string'||!x.printing.trim())return [];
  return [{productId:x.productId,name:x.name,printing:x.printing,market:positive(x.market),low:positive(x.low),high:positive(x.high),date:r.sourceUpdated as string}];
 });
}
// Provider translations describe the same physical subtype; not additional variants.
const normalized=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ');
const firstEditionStamp=(v:string)=>['1st edition','first edition','1ra edicion','primera edicion','1a edicion'].includes(normalized(v));
export const canonicalSubtype=(v:string)=>({unlimited:'unlimited',ilimitado:'unlimited',ilimitada:'unlimited',shadowless:'shadowless','sin sombra':'shadowless','1999 2000 copyright':'copyright1999-2000','copyright 1999 2000':'copyright1999-2000'} as Record<string,string>)[normalized(v)]||normalized(v);
export function variants(card:Card){
 if(card.japanListings?.length)return card.japanListings.map(listingId);
 let base=Object.entries(card.variants||{}).filter(([,x])=>x).map(([k])=>k);
 const details=card.variants_detailed||[];
 // Some catalogue cards omit the broad finish flags even when the exact
 // provider product has printed finishes. Recover only standard finishes.
 if(!base.length){
  const plain=details.filter(d=>!d.foil&&!d.stamp?.length&&!d.subtype&&d.size?.toLowerCase()!=='jumbo').map(d=>canonicalType(d.type)).filter(t=>['normal','holo','reverse','firstEdition','wPromo'].includes(t));
  base=[...new Set(plain)];
  if(!base.length&&!details.length){
   const tcg=card.pricing?.tcgplayer;
   const direct=tcg?Object.entries(tcg).filter(([k,v])=>typeof v==='object'&&v&&Number.isSafeInteger((v as TCGPrice).productId)).map(([k])=>printedVariant(k)):[]; 
   base=[...new Set([...direct,...(card.marketIdentity?.printings.map(printedVariant)||[])].filter(Boolean))];
  }
 }
 const subtyped=new Set(details.filter(d=>d.subtype).map(d=>canonicalType(d.type)));
 const differentiated=details.filter(d=>subtyped.has(canonicalType(d.type)));
 if(differentiated.length){
  // The broad holo/first-edition flags overlap the enumerated physical subtypes.
  base=base.filter(v=>!subtyped.has(v)&&!(v==='firstEdition'&&differentiated.some(d=>d.stamp?.some(firstEditionStamp))));
 }
 const extra=details.filter(d=>subtyped.has(canonicalType(d.type))||d.foil||d.size?.toLowerCase()==='jumbo'||d.stamp?.length&&(base.length>1||details.some(o=>o.variantId!==d.variantId&&canonicalType(o.type)===canonicalType(d.type)))).map(d=>'detail:'+d.variantId);
 const result=[...new Set([...base,...extra])];return result.length?result:['unknown'];
}
export const canonicalType=(x:string)=>({'básico':'normal','basico':'normal','reversa':'reverse','reverso':'reverse','holográfica':'holo','holofoil':'holo',firstedition:'firstEdition',wpromo:'wPromo'} as Record<string,string>)[x.toLowerCase()]||x.toLowerCase();
export function variantLabel(card:Card,v:string){
 const listing=card.japanListings?.find(x=>listingId(x)===v);
 if(listing){const label=japaneseListingLabel(listing);return card.japanListings!.filter(x=>japaneseListingLabel(x)===label).length>1?label+' · '+listing.productId:label;}
 const d=card.variants_detailed?.find(x=>'detail:'+x.variantId===v);
 if(!d)return variantNames[v]||v;
 const first=d.stamp?.some(firstEditionStamp);
 const subtype=d.subtype?canonicalSubtype(d.subtype):undefined;
 const subtypeLabel=({'unlimited':'Ilimitada','shadowless':'Sin sombra','copyright1999-2000':'Copyright 1999-2000'} as Record<string,string>)[subtype||'']||d.subtype;
 const stamps=d.stamp?.map(x=>firstEditionStamp(x)?'Primera edición':/^(set logo|logo de expansion|logo de set|logo de la expansion)$/i.test(normalized(x))?'Sello de edición':x).join(', ');
 return [variantNames[canonicalType(d.type)]||d.type,d.foil?.toLowerCase()==='pokeball'?'Poké Ball':d.foil?.toLowerCase()==='masterball'?'Master Ball':d.foil?.toLowerCase(),first?undefined:subtypeLabel,stamps,d.size?.toLowerCase()==='jumbo'?'Jumbo':undefined].filter(Boolean).join(' · ');
}
export const variantNames:Record<string,string>={normal:'Normal',holo:'Holofoil',reverse:'Reverse Holo',firstEdition:'Primera edición',wPromo:'Promo',unknown:'Sin confirmar'};
export function internationalPrices(card:Card,variant:string):Price[]{
 if(card.japanListings?.length){
  const listing=card.japanListings.find(x=>listingId(x)===variant);
  if(!listing||listing.market===null)return [];
  return [{id:listingId(listing),currency:'USD',value:listing.market,source:'TCGplayer',url:'https://www.tcgplayer.com/product/'+listing.productId,date:listing.date,language:'ja',label:'Precio de mercado · '+japaneseListingLabel(listing)+' · catálogo Pokémon Japan · respaldo diario TCGCSV',variant,productId:listing.productId,low:listing.low??undefined,high:listing.high??undefined}];
 }
 const out:Price[]=[]; const special=card.variants_detailed?.find(x=>'detail:'+x.variantId===variant);const p=special?special.pricing:card.pricing; if(!p) return out;
 const t=p.tcgplayer; const key=({normal:'normal',holo:'holofoil',reverse:'reverse-holofoil',firstEdition:'1st-edition',wPromo:'w-promo'} as Record<string,string>)[canonicalType(special?.type||variant)];
 const item=t&&key?t[key] as TCGPrice|undefined:undefined;
 if(t&&t.unit==='USD'&&typeof t.updated==='string'&&Number.isFinite(Date.parse(t.updated))&&item&&typeof item.productId==='number'&&Number.isSafeInteger(item.productId)&&item.productId>0&&typeof item.marketPrice==='number'&&Number.isFinite(item.marketPrice)&&item.marketPrice>0)out.push({id:'tcg-'+key,currency:'USD',value:item.marketPrice,source:'TCGplayer',url:item.productId?'https://www.tcgplayer.com/product/'+item.productId:'https://www.tcgplayer.com/',date:t.updated,language:'unknown',label:'Precio de mercado · idioma no confirmado · datos vía TCGdex',variant,productId:item.productId,low:item.lowPrice,high:item.highPrice});
 return out;
}
export function addItem(cart:CartItem[],item:CartItem){return cart.some(x=>x.key===item.key)?cart.map(x=>x.key===item.key?{...x,quantity:x.quantity+1}:x):[...cart,item]}
export function totals(cart:CartItem[]){return cart.reduce((r,x)=>({...r,[x.price.currency]:r[x.price.currency]+x.price.value*x.quantity}),{CLP:0,USD:0,EUR:0,JPY:0})}
export function csv(cart:CartItem[]){const cell=(v:unknown)=>'"'+String(v??'').replace(/"/g,'""')+'"';return '\uFEFF'+[['Carta','ID','Idioma carta','Variante','Moneda','Precio','Cantidad','Subtotal','Fuente','Idioma precio','Fecha','URL'],...cart.map(x=>[x.name,x.cardId,(languages[x.lang as Lang]||x.lang),x.variantLabel||variantNames[x.variant]||x.variant,x.price.currency,x.price.value,x.quantity,x.price.value*x.quantity,x.price.source,x.price.language==='unknown'?(x.price.reference==='general'?'Sin desglose por idioma':'No confirmado'):(languages[x.price.language as Lang]||x.price.language),x.price.date,x.price.url])].map(row=>row.map(cell).join(';')).join('\r\n')}

export function isAllowedPrice(p:Price){
 const international=(p.source==='TCGplayer'||p.source==='TCGplayer · TCGdex')&&p.currency==='USD',local=p.source==='TCGmatch'&&p.currency==='CLP';
 if(!Number.isFinite(p.value)||p.value<=0||(!international&&!local)||typeof p.language!=='string'||!p.language.trim())return false;
 if(p.language!=='unknown')return p.reference!=='general';
 // Only general references explicitly verified by a quote adapter are eligible.
 // Older unknown-language cart entries remain excluded.
 if(p.reference!=='general'||!Number.isFinite(Date.parse(p.date)))return false;
 try{
  const url=new URL(p.url);
  if(url.protocol!=='https:'||url.username||url.password)return false;
  if(international)return url.hostname==='www.tcgplayer.com'&&Number.isSafeInteger(p.productId)&&p.productId!>0&&new RegExp('^/product/'+p.productId+'(?:/|$)').test(url.pathname);
  return (url.hostname==='tcgmatch.cl'||url.hostname==='www.tcgmatch.cl')&&/^\/producto\/catalogo\/\d+\/?$/.test(url.pathname);
 }catch{return false}
}
export function allowedCart(cart:CartItem[]){return cart.filter(i=>isAllowedPrice(i.price))}
