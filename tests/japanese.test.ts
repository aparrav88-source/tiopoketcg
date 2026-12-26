import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {manualMatchPrice,tcgMatchLink} from '../src/japanese.ts';
import {internationalPrices,isAllowedPrice,allowedCart,type Card,type CartItem} from '../src/model.ts';
import {cartCLP,exportCLP,fallbackRates,toCLP} from '../src/exchange.ts';
const data=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
const card:Card=data['en:sv06-082'];
test('Only TCGplayer contributes international prices; no fake Japanese price',()=>{
 assert.equal(internationalPrices(card,'holo')[0].source,'TCGplayer');
 assert.ok(internationalPrices(card,'holo').every(p=>p.source==='TCGplayer'));
 assert.equal(internationalPrices(data['ja:SV6-049'],'holo').length,0);
 assert.equal(internationalPrices(data['ja:M6a-055'],'holo').length,0);
});
test('TCGmatch links validated per edition and manual reference requires confirmation',()=>{
 assert.match(tcgMatchLink(card,'en').url,/696dd34be23665682487953c/);
 assert.equal(tcgMatchLink(data['en:30th-064'],'es').exact,true);
 assert.equal(tcgMatchLink(data['ja:SV6-049'],'ja').exact,false);
 assert.equal(manualMatchPrice(card,'en','holo',200,'2026-12-25',false),undefined);
 assert.equal(manualMatchPrice(card,'en','holo',-10,'2026-12-25',true),undefined);
 const p=manualMatchPrice(card,'en','holo',200,'2026-12-25',true)!;
 assert.equal(p.currency,'CLP'); assert.equal(p.language,'en');assert.equal(isAllowedPrice(p),false);
});
test('Legacy cart kept without unapproved values in cart or CSV',()=>{
 const price=manualMatchPrice(card,'en','holo',200,'2026-12-25',true)!;
 const old:CartItem={key:'legacy',name:'Alakazam',cardId:card.id,lang:'en',variant:'holo',price:{...price,source:'Cardmarket · TCGdex',value:999,currency:'EUR'},quantity:2};
 const next:CartItem={...old,key:'new',price:{...price,source:'TCGmatch'},quantity:1};
 assert.equal(isAllowedPrice(old.price),false);
 assert.deepEqual(cartCLP(allowedCart([old,next]),fallbackRates),{total:200,missing:0});
 const csv=exportCLP([old,next],fallbackRates,true);
 assert.doesNotMatch(csv,/Cardmarket|999|EUR/);assert.match(csv,/Referencia anterior excluida/);assert.match(csv,/TCGmatch/);
});

import {parseJapanListings,variants,variantLabel,parseOCR,listingId} from '../src/model.ts';
const readSet=(code:string)=>JSON.parse(readFileSync(new URL('../public/data/jp/'+code+'.json',import.meta.url),'utf8'));
test('Verified TCGplayer Pokémon Japan snapshot: Poké Ball and Master Ball are distinct',()=>{
 const c:Card={...data['ja:SV2a-025']};
 c.japanListings=parseJapanListings(readSet('SV2A'),c);
 const choices=variants(c);
 assert.equal(choices.length,3);
 const poke=choices.find(x=>variantLabel(c,x)==='Poké Ball · Reverse Holo')!;
 const master=choices.find(x=>variantLabel(c,x)==='Master Ball · Reverse Holo')!;
 const normal=choices.find(x=>variantLabel(c,x)==='Normal')!;
 assert.equal(internationalPrices(c,poke)[0].value,2.53);
 assert.equal(internationalPrices(c,poke)[0].language,'ja');
 assert.equal(internationalPrices(c,poke)[0].url,'https://www.tcgplayer.com/product/566573');
 assert.equal(toCLP(internationalPrices(c,poke)[0].value,'USD',fallbackRates),2568);
 assert.equal(internationalPrices(c,master)[0].value,216.93);
 assert.equal(internationalPrices(c,normal)[0].value,.20);
 assert.deepEqual(internationalPrices(c,''),[]);
});
test('M6a 046/103: actual TCGplayer Holofoil, not catalogue normal',()=>{
 const c:Card={...data['ja:M6a-046']};c.japanListings=parseJapanListings(readSet('M6A'),c);
 assert.equal(variants(c).length,1);assert.equal(variantLabel(c,variants(c)[0]),'Holofoil');
 const p=internationalPrices(c,variants(c)[0])[0];
 assert.equal(p.value,1.05);assert.equal(p.url,'https://www.tcgplayer.com/product/716848');
 assert.equal(toCLP(p.value,'USD',fallbackRates),1066);
});
test('Reject wrong edition, denominator, malformed prices; no value for unmatched variants',()=>{
 const c:Card={...data['ja:SV2a-025']};
 assert.deepEqual(parseJapanListings(readSet('M6A'),c),[]);
 assert.deepEqual(parseJapanListings({...readSet('SV2A'),official:103},c),[]);
 const snapshot=readSet('SV2A');snapshot.cards['25'][1].market='2.53';
 const list=parseJapanListings(snapshot,c);c.japanListings=list;
 assert.deepEqual(internationalPrices(c,listingId(list[1])),[]);
 assert.equal(parseOCR('G SV2a 025/165 C'), 'SV2A JP 025/165');
 assert.equal(parseOCR('J M6a 046/103'), 'M6A JP 046/103');
});
