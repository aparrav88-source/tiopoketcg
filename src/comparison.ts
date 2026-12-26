import {matchQuotes,type MatchRecord} from './market.ts';
import {internationalPrices,variantLabel,variants,normNumber,languages,type Card,type Lang,type Price} from './model.ts';
export type Print={card:Card;lang:Lang;cached:boolean};
export type Member={print:Print;variant:string};
export type Option={id:string;label:string;members:Member[]};
export type Quote=Member&{price:Price};
export const printKey=(p:Print)=>p.lang+':'+p.card.id;
export const memberKey=(m:Member)=>printKey(m.print)+':'+m.variant;
// Only individually verified cross-region correspondences, not number/name guesses.
export const pairs:Record<string,string>={'sv06-082':'SV6-049','30th-064':'M6a-055','sv03.5-025':'SV2a-025','30th-052':'M6a-046'};
export function familyTargets(p:Print):{lang:Lang;id:string}[]{
 const western=p.lang==='ja'?Object.keys(pairs).find(k=>pairs[k]===p.card.id):p.card.id;
 const japanese=p.lang==='ja'?p.card.id:western?pairs[western]:undefined;
 return ([...(western?(['en','es','es-mx'] as const).map(lang=>({lang,id:western})):[]),...(japanese?[{lang:'ja' as const,id:japanese}]:[])]).filter(x=>x.lang!==p.lang||x.id!==p.card.id);
}
export function isFamilyMatch(primary:Print,candidate:Print,id:string){
 const a=primary.card,b=candidate.card;
 if(b.id!==id||!b.set?.id||!b.localId||!familyTargets(primary).some(t=>t.id===id&&t.lang===candidate.lang))return false;
 if((primary.lang==='ja')!==(candidate.lang==='ja')){
  return !!a.illustrator&&a.illustrator===b.illustrator&&(!a.dexId?.length||!b.dexId?.length||a.dexId.some(x=>b.dexId!.includes(x)));
 }
 return a.set.id===b.set.id&&normNumber(a.localId)===normNumber(b.localId)&&a.set.cardCount?.official===b.set.cardCount?.official;
}
const common=new Set(['Normal','Holofoil','Reverse Holo','Primera edición','Poké Ball · Reverse Holo','Master Ball · Reverse Holo']);
export function comparisonOptions(prints:Print[]):Option[]{
 const map=new Map<string,Option>();
 for(const print of prints)for(const variant of variants(print.card)){
  const label=variantLabel(print.card,variant);
  // Ambiguous catalog finishes and special stamped prints never merge by generic name.
  const shared=common.has(label)&&variants(print.card).filter(v=>variantLabel(print.card,v)===label).length===1;
  const id=shared?label:variant.startsWith('detail:')&&print.lang!=='ja'?'western:'+print.card.id+':'+variant+':'+label:memberKey({print,variant});
  const old=map.get(id);
  if(old)old.members.push({print,variant});
  else map.set(id,{id,label,members:[{print,variant}]});
 }
 return [...map.values()].map(o=>[...map.values()].filter(x=>x.label===o.label).length>1?{...o,label:o.label+' · '+languages[o.members[0].print.lang]+' '+o.members[0].print.card.id}:o);
}
export function getQuotes(option:Option|undefined,records:MatchRecord[]=[]):Quote[]{
 if(!option)return [];
 const found=new Map<string,Quote>();
 // TCGmatch is primary for matching classified language. For Japanese market,
 // prefer an exact Japanese SKU over a non-Japanese catalogue's general row.
 const candidates=[...matchQuotes(option,records),...option.members.flatMap(m=>internationalPrices(m.print.card,m.variant).filter(p=>p.language!=='unknown').map(price=>({...m,price})))];
 function rank(q:Quote){
  const p=q.price;
  if(p.source==='TCGmatch')return p.language==='ja'&&q.print.lang!=='ja'&&option!.members.some(m=>m.print.lang==='ja')?1:3;
  return 2;
 }
 for(const q of candidates){
  const p=q.price,key=p.language,previous=found.get(key);
  if(!previous||rank(q)>rank(previous)||rank(q)===rank(previous)&&Date.parse(p.date)>Date.parse(previous.price.date))found.set(key,q);
 }
 return [...found.values()];
}
