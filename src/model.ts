export type Lang='en'|'es'|'es-mx'|'ja';
export const languages:Record<Lang,string>={en:'Inglés',es:'Español (Europa)','es-mx':'Español (Latinoamérica)',ja:'Japonés'};
export type Currency='CLP'|'USD'|'EUR'|'JPY';
export type Brief={id:string;name:string;localId:string;image?:string};
export type SetInfo={id:string;name:string;cardCount?:{official:number;total:number}};
export type TCGPrice={marketPrice?:number;lowPrice?:number;highPrice?:number;productId?:number};
export type Pricing={tcgplayer?:({unit:string;updated:string}&Record<string,unknown>)|null;cardmarket?:({unit:string;updated:string;idProduct:number}&Record<string,unknown>)|null};
export type Card=Brief&{set:SetInfo;illustrator?:string;rarity?:string;variants?:Record<string,boolean>;variants_detailed?:{type:string;foil?:string;stamp?:string[];variantId:string;pricing?:Pricing}[];pricing?:Pricing;dexId?:number[]};
export type Result=Brief&{lang:Lang;set?:SetInfo;sample?:boolean};
export type Price={id:string;currency:Currency;value:number;source:string;url:string;date:string;language:Lang|'unknown';label:string;variant:string;low?:number;high?:number};
export type CartItem={key:string;name:string;cardId:string;image?:string;lang:Lang;variant:string;variantLabel?:string;price:Price;quantity:number};
export const aliases:Record<string,string>={TWM:'sv06','30C':'30th',PAL:'sv02',SVI:'sv01',OBF:'sv03',MEW:'sv03.5',PAR:'sv04',PAF:'sv04.5',TEF:'sv05',SFA:'sv06.5',SCR:'sv07',SSP:'sv08',PRE:'sv08.5',JTG:'sv09',DRI:'sv10',BLK:'sv10.5b',WHT:'sv10.5w',SVP:'svp'};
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
 const lang=/(?:EN|ES)\s*$/.exec(prefix)?.[0].trim()||'';
 return [known,lang,n[0]].filter(Boolean).join(' ');
}
export const formatMoney=(v:number,c:Currency)=>new Intl.NumberFormat('es-CL',{style:'currency',currency:c,maximumFractionDigits:c==='CLP'||c==='JPY'?0:2}).format(v);
export function variants(card:Card){const base=Object.entries(card.variants||{}).filter(([,x])=>x).map(([k])=>k);const extra=(card.variants_detailed||[]).filter(x=>x.foil||x.stamp?.length&&base.length>1).map(x=>'detail:'+x.variantId);return [...base,...extra].length?[...base,...extra]:['unknown']}
export function variantLabel(card:Card,v:string){const d=card.variants_detailed?.find(x=>'detail:'+x.variantId===v);return d?[variantNames[d.type]||d.type,d.foil,d.stamp?.join(', ')].filter(Boolean).join(' · '):variantNames[v]||v}
export const variantNames:Record<string,string>={normal:'Normal',holo:'Holofoil',reverse:'Reverse Holo',firstEdition:'Primera edición',wPromo:'Promo',unknown:'Sin confirmar'};
export function internationalPrices(card:Card,variant:string):Price[]{
 const out:Price[]=[]; const special=card.variants_detailed?.find(x=>'detail:'+x.variantId===variant);const p=special?special.pricing:card.pricing; if(!p) return out;
 const t=p.tcgplayer; const key=({normal:'normal',holo:'holofoil',reverse:'reverse-holofoil',firstEdition:'1st-edition',wPromo:'w-promo'} as Record<string,string>)[special?.type||variant];
 const item=t&&key?t[key] as TCGPrice|undefined:undefined;
 if(t&&item&&typeof item.marketPrice==='number'&&Number.isFinite(item.marketPrice)&&item.marketPrice>0)out.push({id:'tcg-'+key,currency:'USD',value:item.marketPrice,source:'TCGplayer · TCGdex',url:item.productId?'https://www.tcgplayer.com/product/'+item.productId:'https://www.tcgplayer.com/',date:t.updated,language:'unknown',label:'Precio de mercado · idioma no confirmado',variant,low:item.lowPrice,high:item.highPrice});
 const cm=p.cardmarket; const available=variants(card); const single=available.length===1||!!special?.pricing?.cardmarket;
 // Cardmarket aggregate is not variant-specific when there are multiple variants.
 if(cm&&single&&(variant===available[0]||!!special?.pricing?.cardmarket)&&typeof cm.avg==='number'&&cm.avg>0)out.push({id:'cm',currency:'EUR',value:cm.avg,source:'Cardmarket · TCGdex',url:'https://www.cardmarket.com/en/Pokemon/Products/Search?searchString='+encodeURIComponent(card.name+' '+card.localId),date:cm.updated,language:'unknown',label:'Promedio publicado · idioma no confirmado',variant,low:typeof cm.low==='number'?cm.low:undefined});
 return out;
}
export function addItem(cart:CartItem[],item:CartItem){return cart.some(x=>x.key===item.key)?cart.map(x=>x.key===item.key?{...x,quantity:x.quantity+1}:x):[...cart,item]}
export function totals(cart:CartItem[]){return cart.reduce((r,x)=>({...r,[x.price.currency]:r[x.price.currency]+x.price.value*x.quantity}),{CLP:0,USD:0,EUR:0,JPY:0})}
export function csv(cart:CartItem[]){const cell=(v:unknown)=>'"'+String(v??'').replace(/"/g,'""')+'"';return '\uFEFF'+[['Carta','ID','Idioma carta','Variante','Moneda','Precio','Cantidad','Subtotal','Fuente','Idioma precio','Fecha','URL'],...cart.map(x=>[x.name,x.cardId,languages[x.lang],x.variantLabel||variantNames[x.variant]||x.variant,x.price.currency,x.price.value,x.quantity,x.price.value*x.quantity,x.price.source,x.price.language==='unknown'?'No confirmado':languages[x.price.language],x.price.date,x.price.url])].map(row=>row.map(cell).join(';')).join('\r\n')}
