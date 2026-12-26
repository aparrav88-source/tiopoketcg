import {aliases,normNumber,type Card,type Lang} from './model.ts';
import type {GlobalRecord} from './globalPrices.ts';
/** Only independently matched catalogue identities; no fuzzy matching. */
export type MarketIdentity={cardId:string;setId:string;localId:string;official?:number;name:string;productId:number;groupId:number;number:string;printings:string[]};
export const identityBucket=(id:string)=>[...id].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0)%12;
export const normalizeIdentity=(v:string)=>v.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/♀/g,' female ').replace(/♂/g,' male ').replace(/&/g,' and ').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const normalizedEdition=(v:string)=>normalizeIdentity(v.replace(/^(?:(?:sv|swsh|me|sm|xy|bw)\s*\d*(?:\.\d+)?)\s*[:–-]\s*/i,''));
export const printedVariant=(v:string)=>({'normal':'normal','holofoil':'holo','foil':'holo','reverse holofoil':'reverse','reverse holo':'reverse','1st edition':'firstEdition','1st edition holofoil':'firstEdition','first edition':'firstEdition','first edition holofoil':'firstEdition','w promo':'wPromo'} as Record<string,string>)[normalizeIdentity(v)];
// Names may include only known catalogue rarity descriptors, not physical
// modifications like prerelease, jumbo, stamp, staff or alternate product.
export const normalizedCardName=(v:string,number?:string)=>{
 let name=v.replace(/\s*\((?:secret|full art|ultra rare|double rare|illustration rare|special illustration rare|hyper rare|rare|holo rare|rare holo|holo common|holo uncommon|common|uncommon|alternate art|alt art|rainbow rare)\)\s*$/i,'');
 if(number){
  const suffix=/(?:\s+-\s+([A-Z]*\d+(?:\/[A-Z]*\d+)?)|\s*\(([A-Z]*\d+(?:\/[A-Z]*\d+)?)\))$/i.exec(name);
  if(suffix){const a=(suffix[1]||suffix[2]).split('/'),b=number.split('/');if(numericIdentity(a[0],b[0])&&(!a[1]||!!b[1]&&numericIdentity(a[1],b[1])))name=name.slice(0,suffix.index)}
 }
 return normalizeIdentity(name.replace(/δ/g,' Delta Species '));
};
// Known series-level catalogue naming differences, verified from both edition
// inventories. Each alias is tied to a collection ID, never a card name alone.
const setSynonyms:Record<string,string[]>={
 basep:['WoTC Promo'],ecard1:['Expedition'],bog:['Best of Promos'],np:['Nintendo Promos'],
 dpp:['Diamond and Pearl Promos'],hgssp:['HGSS Promos'],bwp:['Black and White Promos'],xyp:['XY Promos'],
 smp:['SM Promos'],swshp:['SWSH: Sword & Shield Promo Cards'],mep:['ME: Mega Evolution Promo'],
 xy1:['XY Base Set'],sm1:['SM Base Set'],swsh1:['SWSH01: Sword & Shield Base Set'],
 ru1:['Rumble'],rc:['Legendary Treasures: Radiant Collection'],sve:['SVE: Scarlet & Violet Energies'],
 mee:['MEE: Mega Evolution Energies'],'30th-c':['ME: 30th Celebration Classic Collection'],
 '2021swsh':["McDonald's 25th Anniversary Promos"],
 'tk-ex-latio':['EX Trainer Kit 1: Latias & Latios'],'tk-ex-latia':['EX Trainer Kit 1: Latias & Latios'],
 'tk-ex-p':['EX Trainer Kit 2: Plusle & Minun'],'tk-ex-m':['EX Trainer Kit 2: Plusle & Minun'],
 'tk-dp-m':['DP Trainer Kit: Manaphy & Lucario'],'tk-dp-l':['DP Trainer Kit: Manaphy & Lucario'],
 'tk-hs-r':['HGSS Trainer Kit: Gyarados & Raichu'],'tk-hs-g':['HGSS Trainer Kit: Gyarados & Raichu'],
 'tk-bw-e':['BW Trainer Kit: Excadrill & Zoroark'],'tk-bw-z':['BW Trainer Kit: Excadrill & Zoroark'],
 'tk-xy-sy':['XY Trainer Kit: Sylveon & Noivern'],'tk-xy-n':['XY Trainer Kit: Sylveon & Noivern'],
 'tk-xy-w':['XY Trainer Kit: Bisharp & Wigglytuff'],'tk-xy-b':['XY Trainer Kit: Bisharp & Wigglytuff'],
 'tk-xy-latia':['XY Trainer Kit: Latias & Latios'],'tk-xy-latio':['XY Trainer Kit: Latias & Latios'],
 'tk-xy-p':['XY Trainer Kit: Pikachu Libre & Suicune'],'tk-xy-su':['XY Trainer Kit: Pikachu Libre & Suicune'],
 'tk-sm-l':['SM Trainer Kit: Lycanroc & Alolan Raichu'],'tk-sm-r':['SM Trainer Kit: Lycanroc & Alolan Raichu']
};
export function editionCompatible(set:{id:string;name:string},r:Pick<GlobalRecord,'setCode'|'setName'>){
 const actual=normalizedEdition(r.setName);
 if(r.setCode.toUpperCase()==='30C')return (actual.includes('classic collection')?'30th-c':'30th')===set.id;
 const alias=aliases[r.setCode.toUpperCase()];
 if(alias)return alias===set.id;
 const possible=[set.name,...(setSynonyms[set.id]||[])];
 if(/^ex\d+$/.test(set.id))possible.push('EX '+set.name);
 const mc=/^McDonald's Collection (\d{4})$/i.exec(set.name);if(mc)possible.push("McDonald's Promos "+mc[1]);
 return possible.some(x=>normalizedEdition(x)===actual);
}
export function numericIdentity(a:string,b:string){return normNumber(a.trim())===normNumber(b.trim())}
export function validMarketIdentity(raw:unknown,card:Card,lang:Lang):MarketIdentity|undefined{
 if(!raw||typeof raw!=='object'||lang==='ja')return;
 const r=raw as MarketIdentity;
 if(r.cardId!==card.id||r.setId!==card.set.id||typeof r.localId!=='string'||!numericIdentity(r.localId,card.localId)||r.official!==card.set.cardCount?.official||typeof r.name!=='string'||lang==='en'&&normalizedCardName(r.name)!==normalizedCardName(card.name)||!Number.isSafeInteger(r.productId)||r.productId<1||!Number.isSafeInteger(r.groupId)||typeof r.number!=='string'||!Array.isArray(r.printings)||!r.printings.every(x=>typeof x==='string'))return;
 return r;
}
export function identityMatchesRecord(i:MarketIdentity,r:GlobalRecord){return i.productId===r.id&&i.groupId===r.groupId&&i.number===r.number&&normalizedCardName(i.name)===normalizedCardName(r.name,r.number)}
