import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matchingVersions,cardMochiPrice,manualJapanesePrice,priceChartingLink,fetchJapaneseVersions} from '../src/japanese.ts';
import {toCLP,fallbackRates,cartCLP,exportCLP} from '../src/exchange.ts';
import type {Card,CartItem} from '../src/model.ts';
const all=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
const card:Card=all['ja:SV6-049'];
// Synthetic response, not a publicly supplied price.
const match={id:'SV6-049',game:'pokemon',kind:'card',language:'ja',set:'SV6',number:'049/101',name:{ja:'フーディン',en:'Alakazam'},label:{en:'Regular'},version:'regular',price:{jp:{value:100,currency:'JPY',date:'2026-12-25',confidence:'medium',approx:false}}};
test('Japan price: matches edition, number, language and exact version',()=>{
 const v=matchingVersions({data:[match,{...match,set:'SV6a'},{...match,number:'050'},{...match,language:'en'},{...match,price:{jp:null}},{...match,kind:'sealed'}]},card);
 assert.equal(v.length,1);assert.equal(v[0].value,100);assert.equal(cardMochiPrice(v[0],'holo').language,'ja');
 assert.equal(toCLP(100,'JPY',fallbackRates),627);
 assert.match(priceChartingLink(card),/pokemon-japanese-mask-of-change\/alakazam-49/);
});
test('Personal reference separate from actual data, JPY cart and CSV',()=>{
 assert.equal(manualJapanesePrice(-1,'USD','2026-12-25','holo'),undefined);
 const price=manualJapanesePrice(100,'JPY','2026-12-25','holo')!;
 assert.equal(price.source,'Referencia personal');
 const item:CartItem={key:'jp',name:'Alakazam',cardId:card.id,lang:'ja',variant:'holo',price,quantity:2};
 assert.equal(cartCLP([item],fallbackRates).total,1254);assert.match(exportCLP([item],fallbackRates),/6.2679/);
});
test('Authentication and rate limits are explicit',async()=>{
 const orig=globalThis.fetch;
 try{globalThis.fetch=async()=>new Response('',{status:401});await assert.rejects(fetchJapaneseVersions(card,'test-key'),/Clave no válida/);
 globalThis.fetch=async()=>new Response('',{status:429});await assert.rejects(fetchJapaneseVersions(card,'test-key'),/Límite de consultas/);
 globalThis.fetch=async()=>new Response(JSON.stringify({data:[match]}),{status:200});assert.equal((await fetchJapaneseVersions(card,'test-key')).length,1)
 }finally{globalThis.fetch=orig}
});
