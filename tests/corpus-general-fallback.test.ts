import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matchesProductTitle,parseCorpusGeneralPrice,type CorpusPrint,type Copy} from '../src/corpus.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/market-promos-2026-12-28.json',import.meta.url),'utf8'));
const set='english/me-black-star-promos';
const v:Copy={id:'holo',name:'Standard',role:'standard',finish:'holo'};
function item(card:any){
 const ref={set,id:card.number,name:card.name,englishName:card.name,number:card.number,picture:'',rarity:'Promo',date:'2026-12-04',language:'en',meta:{name:'ME Black Star Promos',code:'MEP'}};
 return {ref,raw:{variants:[v]},print:{lang:'en',cached:false,card:{id:'cc:'+set+'/'+card.number,localId:card.number,name:card.name,set:{id:set,name:'ME Black Star Promos'}}}} as unknown as CorpusPrint;
}
test('TCGplayer numbering suffix is allowed only when exactly matching the card',()=>{
 assert.ok(matchesProductTitle('Mega Darkrai ex - 090','Mega Darkrai ex','090'));
 assert.ok(matchesProductTitle('Pikachu - 025/165','Pikachu','025/165'));
 assert.ok(matchesProductTitle('Pikachu - 25','Pikachu','025/165'));
 assert.ok(!matchesProductTitle('Mega Darkrai ex - 091','Mega Darkrai ex','090'));
 assert.ok(!matchesProductTitle('Mega Darkrai ex - 090 (Promo Pack)','Mega Darkrai ex','090'));
 assert.ok(!matchesProductTitle('Pikachu - 025/198','Pikachu','025/165'));
});
test('All three real home promos: exact product and general market restored, no language inferred',()=>{
 for(const x of fixture.cards){
  const p=item(x),market={set,cards:{[x.number]:x.mapping}};
  const quote=parseCorpusGeneralPrice(p,v,market,x.record);
  assert.equal(quote?.price.value,x.record.values[0].market);
  assert.equal(quote?.price.productId,x.record.id);
  assert.equal(quote?.price.language,'unknown');assert.equal(quote?.price.reference,'general');
  assert.equal(quote?.price.source,'TCGplayer');
 }
});
test('Wrong edition, number, product, multiple copies, finish, or market set denied',()=>{
 const x=fixture.cards[1],p=item(x),market={set,cards:{[x.number]:x.mapping}};
 assert.equal(parseCorpusGeneralPrice(p,v,market,{...x.record,name:'Mega Darkrai ex - 091'}),undefined);
 assert.equal(parseCorpusGeneralPrice(p,v,market,{...x.record,setCode:'ME05'}),undefined);
 assert.equal(parseCorpusGeneralPrice(p,v,market,{...x.record,number:'091'}),undefined);
 assert.equal(parseCorpusGeneralPrice(p,v,market,{...x.record,id:710754}),undefined);
 assert.equal(parseCorpusGeneralPrice(p,v,{...market,set:'english/other'},x.record),undefined);
 assert.equal(parseCorpusGeneralPrice(p,v,market,{...x.record,values:[{printing:'Normal',market:1}]}),undefined);
 assert.equal(parseCorpusGeneralPrice({...p,raw:{...p.raw,variants:[v,{...v,id:'reverse',finish:'reverse_holo'}]}},v,market,x.record),undefined);
});
