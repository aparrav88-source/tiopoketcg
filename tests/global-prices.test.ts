import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {bucketOf,generalQuote,globalMatchesCard,parseGlobalRecord,type GlobalRecord} from '../src/globalPrices.ts';
import {comparisonOptions,getQuotes} from '../src/comparison.ts';
import {productIds} from '../src/images.ts';
import {isAllowedPrice,type Card} from '../src/model.ts';
import {buildGroup} from '../scripts/sync-tcgplayer-catalog.mjs';
import {addedCards,mergeObserved,fiveReleased} from '../scripts/sync-recent.mjs';
const read=(path:string)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const card=(name:string)=>read('fixtures/v019/'+name+'.json') as Card;
const records=(c:Card)=>productIds(c).flatMap(id=>{const r=parseGlobalRecord(read('../public/data/tcgplayer/'+bucketOf(id)+'.json').rows[id],id);return r?[r]:[]});
const options=(c:Card)=>comparisonOptions([{card:c,lang:'en',cached:false}]);
test('Complete published category export, no per-card seed list and all 32 buckets validated',()=>{
 const coverage=read('../public/data/tcgplayer/coverage.json');assert.equal(coverage.complete,true);assert.equal(coverage.groups,coverage.totalGroups);
 let count=0;const ids=new Set<number>();
 for(let b=0;b<32;b++){
  const raw=read('../public/data/tcgplayer/'+b+'.json');assert.equal(raw.schema,1);
  for(const [key,r] of Object.entries(raw.rows)){const id=Number(key);assert.ok(parseGlobalRecord(r,id));assert.equal(bucketOf(id),b);assert.ok(!ids.has(id));ids.add(id);count++}
 }
 assert.equal(count,coverage.products);assert.ok(count>20000);
});
test('Snorlax ex 076/131: real market reference, no language guessing; eligible as general reference',()=>{
 const c=card('snorlax'),opts=options(c),normal=opts.find(o=>o.label==='Holofoil')!;
 const rows=records(c);assert.ok(rows.some(r=>r.id===610431&&globalMatchesCard(r,c)));
 const q=generalQuote(normal,[],rows)!;assert.equal(q.price.productId,610431);assert.equal(q.price.value,rows.find(r=>r.id===610431)!.values.find(v=>v.printing==='Holofoil')!.market);assert.match(q.price.label,/TCGCSV/);
 assert.equal(q.price.language,'unknown');assert.equal(isAllowedPrice(q.price),true);assert.equal(q.price.reference,'general');assert.deepEqual(getQuotes(normal,[]),[]);
 const extras=opts.filter(o=>o!==normal);assert.equal(extras.length,2);for(const o of extras)assert.equal(generalQuote(o,[],rows),undefined);
});
test('Other editions and cards not mentioned by the user work without local market seeds',()=>{
 for(const name of ['me06-001','sv08.5-001','sv05-001']){
  const c=card(name),rows=records(c);assert.ok(rows.some(r=>globalMatchesCard(r,c)),name);
  const o=options(c).find(o=>o.label==='Normal')!;
  // Remove the live TCGdex prices to prove the complete static export alone works.
  const withoutPrices={...c,pricing:undefined,variants_detailed:c.variants_detailed?.map(d=>({...d,pricing:undefined}))};
  const plain=options(withoutPrices).find(o=>o.label==='Normal')!;
  assert.ok(generalQuote(o,[],rows)?.price.value,name);
  assert.ok(generalQuote(plain,[],rows)?.price.value,name+' from cached complete export');
 }
});
test('Reject wrong edition, product, denominator and mismatched subtype',()=>{
 const c=card('snorlax'),r=records(c)[0],o=options(c).find(o=>o.label==='Holofoil')!;
 for(const v of [{...r,id:r.id+1},{...r,setCode:'CEL'},{...r,number:'076/102'},{...r,number:'075/131'}])assert.equal(globalMatchesCard(v,c),false);
 const modified={...c,pricing:undefined,variants_detailed:c.variants_detailed?.map(d=>({...d,pricing:undefined}))};
 assert.equal(generalQuote(options(modified).find(o=>o.label==='Holofoil'),[],[{...r,values:[{printing:'Normal',market:1000}]}]),undefined);
 const local={schema:1 as const,productId:r.id,catalogId:99999,number:'76/131',setCode:'PRE',artist:c.illustrator!,sourceUpdated:null,fetchedAt:r.date,printings:['Holofoil'],rows:[],general:{market:975}};
 assert.equal(generalQuote(o,[local],records(c))?.price.source,'TCGmatch');
});
test('Export joins card numbers and pricing only within the same valid group',()=>{
 const group={categoryId:3,groupId:1,name:'Sample collection',abbreviation:'XX'};
 const products={success:true,results:[{categoryId:3,groupId:1,productId:10,name:'Card',extendedData:[{name:'Number',value:'001/100'}]},{categoryId:3,groupId:1,productId:11,name:'Pack'},{categoryId:3,groupId:9,productId:12,name:'Other edition',extendedData:[{name:'Number',value:'001/100'}]}]};
 const prices={success:true,results:[10,11,12].map(productId=>({productId,subTypeName:'Normal',marketPrice:3}))};
 assert.deepEqual(buildGroup({group,products,prices,stamp:'2026-12-25T20:00:00Z'}).rows.map(r=>r.id),[10]);
});
test('Recent cards: initial release, new observed IDs and five-item cap',()=>{
 const d=read('../public/data/recent.json');assert.equal(d.cards.length,5);assert.equal(d.mode,'released');
 const previous=['sv-001'],fresh=[{id:'sv-001',localId:'001',name:'Old'},{id:'sv-002',localId:'002',name:'New'}];
 const additions=addedCards(previous,fresh,'en');assert.deepEqual(additions.map(x=>x.id),['sv-002']);
 const merged=mergeObserved(additions,d.cards,'2026-12-26T12:00:00Z');assert.equal(merged.length,5);assert.equal(merged[0].id,'sv-002');assert.ok(merged[0].observedAt);assert.equal(merged[1].observedAt,undefined);
 assert.equal(fiveReleased([{lang:'en',set:{id:'sv',name:'Sample',releaseDate:'2027-01-01',cards:fresh}}],'2026-12-25').length,0);
});
test('Japanese compact export preserves exact set code and marked prices',()=>{
 const seen=new Set<string>();let priced=0;
 for(let b=0;b<16;b++){
  const file=read('../public/data/jp-catalog/'+b+'.json');
  assert.equal(file.schema,1);
  for(const [code,r] of Object.entries(file.sets) as [string,any][]){
   assert.equal(r.setCode,code);assert.equal([...code].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0)%16,b);
   assert.ok(!seen.has(code));seen.add(code);
   for(const v of Object.values(r.cards) as any[][])if(v.some(x=>typeof x.market==='number'&&x.market>0))priced++;
  }
 }
 assert.ok(seen.size>=100);assert.ok(priced>10000);
});
