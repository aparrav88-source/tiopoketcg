import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,exactMatch,queryOfficial} from '../worker/index.mjs';
const query={code:'SSP',number:'057/191',name:'Pikachu ex',set:'Surging Sparks'};
const card={id:'123456',name:'Pikachu ex',type:'card',game:{id:'pokemon'},set:{name:'Surging Sparks',code:'SSP'},code:'SSP 057'};
test('TCGmatch endpoint verifies exact edition, code and number, rejects duplicates',()=>{
 assert.deepEqual(exactMatch([card],query),card);assert.equal(exactMatch([card,{...card,id:'123457'}],query),undefined);assert.equal(exactMatch([{...card,code:'SSP 058'}],query),undefined);assert.equal(exactMatch([{...card,code:'SSP 057/999'}],query),undefined);assert.equal(validate('https://worker.example/?code=SSP&number=057%2F191&name=Pikachu+ex&set=Surging+Sparks')?.number,query.number);
});
test('Official API integration contract (mock only), no language invented',async()=>{
 let n=0;
 const result=await queryOfficial(query,'test-secret',async(url,opts)=>{
  assert.equal(opts.headers.Authorization,'Bearer test-secret');n++;
  return new Response(JSON.stringify(n===1?{data:[card]}:{data:{card_id:'123456',currency:'CLP',market:1800,low:1000,high:3000}}),{status:200});
 });
 assert.equal(n,2);assert.equal(result.market,1800);assert.equal(result.currency,'CLP');assert.equal(result.language,undefined);
});
test('Empty API price stays empty; quota vs throttle separated',async()=>{
 let n=0;assert.equal((await queryOfficial(query,'key',async()=>new Response(JSON.stringify(++n===1?{data:[card]}:{data:{card_id:'123456',currency:'CLP',market:null}})))).status,'empty');
 assert.equal((await queryOfficial(query,'key',async()=>new Response(JSON.stringify({error:{code:'quota_exceeded'}}),{status:429}))).status,'quota');
 assert.equal((await queryOfficial(query,'key',async()=>new Response(JSON.stringify({error:{code:'rate_limited'}}),{status:429}))).status,'busy');
});
