import {printedVariant} from './identity.ts';
import {canonicalType,listingId,type Card,type Lang,type TCGPrice} from './model.ts';
import {printedNumbers} from './printedNumbers.ts';
import type {Member} from './comparison.ts';
type ImageCard=Pick<Card,'id'|'name'|'image'>&Partial<Card>;
export type Candidate={url:string;note:string;local?:boolean};
const cdn=(id:number,width:number)=>'https://tcgplayer-cdn.tcgplayer.com/product/'+id+'_'+width+'w.jpg';
const keys:Record<string,string>={normal:'normal',holo:'holofoil',reverse:'reverse-holofoil',firstEdition:'1st-edition',wPromo:'w-promo'};
export function productIds(card:ImageCard,variant?:string){
 const verified=printedNumbers[card.id];
 if(verified)return !variant||variant==='holo'?[verified.productId]:[];
 const listing=card.japanListings?.find(x=>listingId(x)===variant);
 if(listing)return [listing.productId];
 if(card.japanListings?.length)return variant?[]:[...new Set(card.japanListings.map(x=>x.productId))];
 const special=card.variants_detailed?.find(x=>'detail:'+x.variantId===variant);
 const pricing=(special?special.pricing:card.pricing)?.tcgplayer;
 const entries=variant?(keys[canonicalType(special?.type||variant)]?[pricing?.[keys[canonicalType(special?.type||variant)]]]:[]):Object.values(pricing||{});
 const list=card.variants_detailed||[];
 const plain=list.filter(d=>canonicalType(d.type)===variant&&!d.foil&&!d.stamp?.length&&d.size?.toLowerCase()!=='jumbo'&&!d.subtype);
 const detailed=list.filter(d=>variant?special?d.variantId===special.variantId:plain.length?plain.includes(d):canonicalType(d.type)===variant&&!d.foil&&d.size?.toLowerCase()!=='jumbo'&&!d.subtype&&list.filter(x=>canonicalType(x.type)===variant).length===1:true).map(d=>d.thirdParty?.tcgplayer);
 const ids=[...new Set([...entries.map(x=>(x as TCGPrice|undefined)?.productId),...detailed].filter((id):id is number=>typeof id==='number'&&Number.isSafeInteger(id)&&id>0))];
 // Use the cross-catalog match only when the requested standard finish lacks
 // its own product ID. Never inherit an ordinary SKU for a special print.
 const identity=card.marketIdentity;
 if(identity&&(!variant||!special&&!ids.length&&identity.printings.some(p=>printedVariant(p)===variant)))ids.push(identity.productId);
 return [...new Set(ids)];
}
export function imageCandidates(card:ImageCard,lang:Lang,variant?:string,small=false,local?:string,alternatives:Member[]=[],savedProduct?:number):Candidate[]{
 const out:Candidate[]=[];
 function append(c:ImageCard,l:Lang,v?:string,related=false,localUrl?:string,product?:number){
  const prefix=(related?'Impresión relacionada · ':'')+({en:'Inglés',es:'Español (Europa)','es-mx':'Español (Latinoamérica)',ja:'Japonés'}[l])+' · '+c.id+' · ';
  const listing=c.japanListings?.find(x=>listingId(x)===v);
  const catalog=()=>{if(c.image&&c.image.startsWith('https://img.cardcorpus.com/')){out.push({url:c.image.replace(/\/s1\/(?:240|480|960)\//,'/s1/'+(small?'240':'960')+'/'),note:prefix+'Imagen CardCorpus'});return;}if(c.image)for(const quality of small?['low','high']:['high','low'])out.push({url:c.image+'/'+quality+'.webp',note:prefix+'Imagen TCGdex · el acabado puede variar'});};
  const products=()=>{for(const id of product?[product]:productIds(c,v))for(const width of small?[200,400]:[400,200])out.push({url:cdn(id,width),note:prefix+'Imagen TCGplayer · '+(listing?'producto de la variante; acabado puede variar':'idioma o acabado pueden variar')});};
  if(c.image?.startsWith("https://img.cardcorpus.com/")){catalog();products()}else if(listing||product){products();catalog()}else{catalog();products()}
  if(localUrl&&l==='en')out.push({url:localUrl,note:prefix+'Fotografía de referencia · el acabado puede variar',local:true});
 }
 append(card,lang,variant,false,local,savedProduct);
 for(const x of alternatives)if(x.print.lang!==lang||x.print.card.id!==card.id)append(x.print.card,x.print.lang,x.variant,true);
 return out.filter((x,i)=>out.findIndex(y=>y.url===x.url)===i);
}
