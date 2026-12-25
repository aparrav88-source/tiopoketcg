import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {manualMatchPrice,tcgMatchLink} from '../src/japanese.ts';
import {internationalPrices,isAllowedPrice,allowedCart,type Card,type CartItem} from '../src/model.ts';
import {cartCLP,exportCLP,fallbackRates} from '../src/exchange.ts';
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
 assert.equal(p.currency,'CLP'); assert.equal(p.language,'en');assert.equal(isAllowedPrice(p),true);
});
test('Legacy cart kept without unapproved values in cart or CSV',()=>{
 const price=manualMatchPrice(card,'en','holo',200,'2026-12-25',true)!;
 const old:CartItem={key:'legacy',name:'Alakazam',cardId:card.id,lang:'en',variant:'holo',price:{...price,source:'Cardmarket · TCGdex',value:999,currency:'EUR'},quantity:2};
 const next:CartItem={...old,key:'new',price,quantity:1};
 assert.equal(isAllowedPrice(old.price),false);
 assert.deepEqual(cartCLP(allowedCart([old,next]),fallbackRates),{total:200,missing:0});
 const csv=exportCLP([old,next],fallbackRates,true);
 assert.doesNotMatch(csv,/Cardmarket|999|EUR/);assert.match(csv,/Referencia anterior excluida/);assert.match(csv,/TCGmatch/);
});
