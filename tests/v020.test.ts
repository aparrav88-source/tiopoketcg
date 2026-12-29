import test from 'node:test';
import assert from 'node:assert/strict';
import {numberKey,matchesRef,parseCorpusPrice,equivalentCopy,type CorpusPrint,type Copy,type CorpusRef} from '../src/corpus.ts';
import {scanEvidence,scanZones} from '../src/recognition.ts';
const ref={set:'japanese/pokemon-card-151',id:'025',name:'ピカチュウ',englishName:'Pikachu',number:'025/165',picture:'',rarity:'C',date:'2023-06-16',language:'ja',meta:{name:'ポケモンカード151',code:'SV2a'}} satisfies CorpusRef;
const v={id:'poke-ball',name:'Poké Ball',finish:'poke_ball',role:'parallel'} satisfies Copy;
const p={ref,raw:{variants:[v,{id:'master-ball',name:'Master Ball',finish:'master_ball',role:'parallel'}]},print:{lang:'ja',cached:false,card:{id:'cc:japanese/pokemon-card-151/025',localId:'025',name:'ピカチュウ',set:{id:ref.set,name:ref.meta.name}}}} as unknown as CorpusPrint;
test('Exact collector numbers and Japanese codes, zero padding, name',()=>{
 assert.equal(numberKey('025/165'),'25/165');assert.ok(matchesRef(ref,'SV2A JP 25/165'));assert.ok(matchesRef(ref,'Pikachu'));assert.ok(matchesRef(ref,'ピカチュウ'));assert.ok(!matchesRef(ref,'SV2A 25/198'));assert.ok(!matchesRef(ref,'SV2A EN 25/165'));
});
test('Exact price, product linkage and date required; no related finish',()=>{
 const price={set:ref.set,tcgplayer:{currency:'USD',day:'2026-12-28'},cards:{25:{'poke-ball':{tcgplayer:{market:4,low:2,high:8}}}}};
 const market={set:ref.set,cards:{'025':{variants:{'poke-ball':{tcgplayer:{product:12345}}}}}};
 assert.equal(parseCorpusPrice(p,v,price,market)?.price.value,4);
 assert.equal(parseCorpusPrice(p,v,{...price,set:'japanese/other'},market),undefined);
 assert.equal(parseCorpusPrice(p,v,price,{...market,cards:{}}),undefined);
 assert.equal(parseCorpusPrice(p,{...v,id:'master-ball'},price,market),undefined);
 assert.equal(parseCorpusPrice(p,v,{...price,tcgplayer:{currency:'USD',day:'invalid'}},market),undefined);
 const other={...p,raw:{variants:[{id:'master-ball',name:'Master Ball',finish:'master_ball',role:'parallel'}]}} as unknown as CorpusPrint;
 assert.equal(equivalentCopy(p,v,other),undefined);
});
test('OCR searches both corners, confirms modern code twice and flags secret rare',()=>{
 const j=scanEvidence([{text:'G SV2a 025/165',zone:'left'},{text:'SV2a 025 / 165',zone:'footer'}]);
 assert.equal(j.query,'SV2A JP 025/165');assert.equal(j.confidence,'high');
 const modern=scanEvidence([{text:'H TWM EN 205/167',zone:'left'},{text:'TWM EN 205/167',zone:'whole'}]);
 assert.equal(modern.query,'TWM EN 205/167');assert.equal(modern.secret,true);
 assert.equal(scanEvidence([{text:'025/165',zone:'right'}]).confidence,'medium');
 assert.ok(scanZones(true).some(x=>x.zone==='right'));assert.ok(scanZones(false).some(x=>x.zone==='left'));
});
test('Explicit language counterpart: unique standard print can omit the anniversary stamp metadata, not a special parallel',()=>{
 const stamped={id:'holo-stamp',name:'Standard',role:'standard',finish:'holo',stamp:'25th_anniversary_stamp'};
 const unrecorded={id:'holo',name:'Standard',role:'standard',finish:'holo'};
 const primary={...p,raw:{variants:[stamped]}} as unknown as CorpusPrint;
 const other={...p,raw:{variants:[unrecorded]}} as unknown as CorpusPrint;
 assert.equal(equivalentCopy(primary,stamped,other)?.id,'holo');
 const different={...p,raw:{variants:[{...unrecorded,stamp:'league_stamp'}]}} as unknown as CorpusPrint;
 assert.equal(equivalentCopy(primary,stamped,different),undefined);
});
