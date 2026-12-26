import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {collectorCode,matchesCollector,printedNumbers,printedSetMatches,classicResults} from '../src/printedNumbers.ts';
import {productIds} from '../src/images.ts';
import {parseQuery,type Card} from '../src/model.ts';
const cards=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8')) as Record<string,Card>;
test('All 25 Classic Collection reprints use verified printed numbers; normal set denominator never substituted',()=>{
 assert.equal(Object.keys(printedNumbers).length,25);
 for(const [id,entry] of Object.entries(printedNumbers)){
  const card=cards['en:'+id];assert.equal(card.id,id);
  assert.equal(collectorCode(card),entry.number);
  const [n,d]=entry.number.split('/');
  assert.equal(matchesCollector(card,n,d),true);
  assert.equal(matchesCollector(card,entry.localId,'25'),false);
  assert.deepEqual(productIds(card,'holo'),[entry.productId]);
 }
 assert.deepEqual(classicResults('004','102').map(c=>c.id),['cel25cc-CC002']);
 assert.equal(printedSetMatches('cel25cc','102'),true);
 assert.equal(parseQuery('CCC 4/102').code,'CCC');
 assert.equal(collectorCode(cards['en:base1-4']),'4/102');
});
test('Verified Classic Collection product IDs override two erroneous base Celebrations IDs',()=>{
 assert.deepEqual(productIds(cards['en:cel25cc-CC020'],'holo'),[250337]);
 assert.deepEqual(productIds(cards['en:cel25cc-CC021'],'holo'),[250338]);
 assert.deepEqual(productIds(cards['en:cel25cc-CC020'],'normal'),[]);
});
