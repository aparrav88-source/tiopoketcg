import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSnapshot} from '../scripts/sync-jp-prices.mjs';
const set={id:'SV2a',cardCount:{official:165,total:210}},group={groupId:23599,abbreviation:'SV2a',categoryId:85};
const card=(productId:number,number:string,categoryId=85,groupId=23599)=>({productId,name:'Synthetic card',categoryId,groupId,extendedData:[{name:'Number',value:number}]});
const pricing=(productId:number,marketPrice:number|null)=>({productId,subTypeName:'Holofoil',marketPrice,lowPrice:1,highPrice:10});
test('Daily data join rejects impostor editions, denominator, and duplicate pricing identifiers',()=>{
 const products={success:true,results:[card(1,'025/165'),card(2,'025/103'),card(3,'025/165',3),card(4,'025/165',85,99),card(5,'025/165'),card(6,'025/165')]};
 const prices={success:true,results:[pricing(1,2),pricing(2,400),pricing(3,300),pricing(4,200),pricing(5,null),pricing(6,1),pricing(6,2)]};
 const result=buildSnapshot({set,group,products,prices,stamp:'2026-12-25T20:05:55+0000'});
 assert.deepEqual(result.cards['25'].map((x:any)=>[x.productId,x.market]),[[1,2],[5,null]]);
 assert.throws(()=>buildSnapshot({set:{...set,id:'M6a'},group,products,prices,stamp:'2026-12-25T20:05:55+0000'}));
});
