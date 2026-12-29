import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {identityBucket,validMarketIdentity,identityMatchesRecord,editionCompatible,normalizedCardName,type MarketIdentity} from '../src/identity.ts';
import {bucketOf,generalQuote,parseGlobalRecord} from '../src/globalPrices.ts';
import {comparisonOptions,getQuotes} from '../src/comparison.ts';
import {productIds} from '../src/images.ts';
import {isAllowedPrice,variants,type Card} from '../src/model.ts';
import {buildIdentities} from '../scripts/sync-identities.mjs';
const read=(p:string)=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const feed=read('../public/data/recent.json'),details=read('../public/data/recent-details.json');
const priceBuckets=Array.from({length:32},(_,i)=>read('../public/data/tcgplayer/'+i+'.json').rows);
const identityRows=Array.from({length:12},(_,i)=>read('../public/data/identity/'+i+'.json').entries);
test('Complete alternative identity index is internally consistent across all 12 shards',()=>{
 let count=0;const seen=new Set<number>();
 for(let b=0;b<12;b++)for(const [id,raw] of Object.entries(identityRows[b])){
  const i=raw as MarketIdentity;assert.equal(identityBucket(id),b);
  const r=parseGlobalRecord(priceBuckets[bucketOf(i.productId)][i.productId],i.productId)!;assert.ok(r&&identityMatchesRecord(i,r),id);
  assert.ok(!seen.has(i.productId),id);seen.add(i.productId);count++;
 }
 assert.equal(count,read('../public/data/identity/coverage.json').matchedCards);assert.ok(count>18000);
});
test('The exact five current home cards each have verified market price with and without TCGdex SKU',()=>{
 assert.equal(feed.cards.length,5);
 for(const brief of feed.cards){
  const card=details.cards[brief.lang+':'+brief.id] as Card;
  const i=validMarketIdentity(identityRows[identityBucket(card.id)][card.id],card,'en')!;
  assert.ok(i,card.id);
  const record=parseGlobalRecord(priceBuckets[bucketOf(i.productId)][i.productId],i.productId)!;
  // All five are tested on every ordinary published finish, not merely one.
  for(const withoutSku of [false,true]){
   const c=withoutSku?{...card,pricing:undefined,variants_detailed:[] as [],marketIdentity:i}:{...card,marketIdentity:i};
   for(const o of comparisonOptions([{card:c,lang:'en',cached:false}])){
    const q=generalQuote(o,[],[record]);assert.ok(q,card.id+' '+o.label);
    const price=q.price;assert.equal(price.productId,i.productId);assert.equal(price.language,'unknown');assert.equal(price.source,'TCGplayer');assert.equal(price.url,'https://www.tcgplayer.com/product/'+i.productId);assert.ok(price.value>0);assert.equal(isAllowedPrice(price),true);assert.equal(price.reference,'general');
    assert.deepEqual(getQuotes(o,[]),[]);
   }
  }
 }
});
test('Missing flags can be restored from a matched product only; distinct special finishes remain unpriced',()=>{
 const brief=feed.cards[0],base=details.cards[brief.lang+':'+brief.id] as Card;
 const i=validMarketIdentity(identityRows[identityBucket(base.id)][base.id],base,'en')!;
 const c={...base,variants:undefined,variants_detailed:undefined,pricing:undefined,marketIdentity:i};
 assert.deepEqual(new Set(variants(c)),new Set(['normal','reverse']));
 assert.ok(productIds(c,'normal').includes(i.productId));
 const special={...c,variants_detailed:[{type:'normal',variantId:'stamped',stamp:['set-logo']}]};
 assert.equal(productIds(special,'detail:stamped').length,0);
 assert.equal(validMarketIdentity({...i,setId:'base1'},base,'en'),undefined);
 assert.equal(validMarketIdentity({...i,official:102},base,'en'),undefined);
 assert.equal(validMarketIdentity({...i,name:'Different'},base,'en'),undefined);
});
test('Catalogue joins require exact number, edition, name, and a unique product',()=>{
 const group={id:1,name:'Alpha',cardCount:{official:10}},card={id:'a-001',name:'Pikachu',localId:'001'};
 const base={id:1,name:'Pikachu - 001/010',number:'001/010',groupId:1,setName:'Alpha',setCode:'XYZ',date:'2026-12-26',values:[{printing:'Normal',market:1}]};
 const set={...group,id:'a'};
 assert.equal(buildIdentities([card],[set],[base]).entries[card.id].productId,1);
 for(const bad of [{...base,number:'002/010'},{...base,number:'001/020'},{...base,name:'Raichu - 001/010'},{...base,name:'Pikachu - 002/010'},{...base,setName:'Beta'}])assert.equal(buildIdentities([card],[set],[bad]).entries[card.id],undefined);
 assert.equal(buildIdentities([card],[set],[base,{...base,id:2}]).entries[card.id],undefined);
 assert.equal(editionCompatible({id:'30th',name:'30th Celebration'},{setCode:'30C',setName:'ME: 30th Celebration Classic Collection'}),false);
 assert.equal(normalizedCardName('Clefable (1)','1/64'),'clefable');
});
