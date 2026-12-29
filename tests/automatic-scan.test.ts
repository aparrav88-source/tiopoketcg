import test from 'node:test';
import assert from 'node:assert/strict';
import {scanEvidence,scanZones,canAutoSearch,canOpenDirectly} from '../src/recognition.ts';
test('OCR always starts with the entire frame and covers upper, middle, lower and both sides',()=>{
 for(const hint of [true,false]){
  const zones=scanZones(hint);
  assert.deepEqual(zones[0].rect,[0,0,1,1]);assert.equal(zones[0].zone,'whole');
  for(const [x,y] of [[.05,.05],[.95,.05],[.5,.5],[.05,.95],[.95,.95]])assert.ok(zones.slice(1).some(({rect:[a,b,w,h]})=>x>=a&&x<=a+w&&y>=b&&y<=b+h));
 }
});
test('Collector number and edition anywhere in image can be joined by repeated evidence',()=>{
 const e=scanEvidence([{zone:'whole',text:'MEG EN\nPikachu\n045/198'},{zone:'top-left',text:'MEG EN'},{zone:'middle',text:'045/198'}]);
 assert.equal(e.query,'MEG EN 045/198');assert.ok(canOpenDirectly(e));assert.equal(e.observations,2);
});
test('Japanese code and numbers read in any position, with zero padding normalized',()=>{
 const e=scanEvidence([{zone:'top-right',text:'046/103 M6a'},{zone:'middle',text:'M6a 46/103'}]);assert.equal(e.query,'M6A JP 046/103');assert.ok(canOpenDirectly(e));
});
test('One unverified read does not launch, duplicates in one OCR pass do not corroborate',()=>{
 const e=scanEvidence([{zone:'whole',text:'025/165 025/165'}]);assert.equal(e.observations,1);assert.equal(canAutoSearch(e),false);
 const duplicate=scanEvidence([{zone:'whole',text:'SV2a 025/165'},{zone:'middle',text:'SV2a 025/165'}]);assert.ok(canAutoSearch(duplicate));
});
test('Ambiguous numbers or conflicts cannot auto-open a detail',()=>{
 const e=scanEvidence([{zone:'whole',text:'004/102 025/165'},{zone:'middle',text:'004/102 025/165'}]);assert.equal(e.confidence,'low');assert.equal(canAutoSearch(e),false);
 const conflict=scanEvidence([{zone:'left',text:'MEG EN 045/198'},{zone:'whole',text:'MEG EN 045/198'},{zone:'top-left',text:'TWM EN 045/198'},{zone:'middle',text:'TWM EN 045/198'}]);assert.equal(canOpenDirectly(conflict),false);
 const bare=scanEvidence([{zone:'right',text:'004/102'},{zone:'whole',text:'4/102'}]);assert.ok(canAutoSearch(bare));assert.equal(canOpenDirectly(bare),false);
});
