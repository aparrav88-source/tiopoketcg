import test from 'node:test';
import assert from 'node:assert/strict';
import {toCLP,cartCLP,exportCLP,fallbackRates,refreshRates} from '../src/exchange.ts';
import type {CartItem} from '../src/model.ts';
const p:CartItem={key:'fx',name:'Mewtwo ex',cardId:'30th-064',lang:'en',variant:'holo',price:{id:'tcg',currency:'USD',value:.53,source:'TCGplayer',url:'https://www.tcgplayer.com/',date:'2026-12-25',language:'unknown',label:'Referencia',variant:'holo'},quantity:3};
test('USD and EUR converted using verified reference rates, CLP stays intact',()=>{
 assert.equal(toCLP(.53,'USD',fallbackRates),538);
 assert.equal(toCLP(.67,'EUR',fallbackRates),727);
 assert.equal(toCLP(3000,'CLP',fallbackRates),3000);
 assert.equal(toCLP(.53,'USD',{USD:undefined,EUR:undefined}),undefined);
});
test('Cart sums rounded unit values, counts missing FX and retains original amounts',()=>{
 assert.deepEqual(cartCLP([p],fallbackRates),{total:1614,missing:0});
 assert.deepEqual(cartCLP([p],{USD:undefined,EUR:undefined}),{total:0,missing:3});
 assert.equal(p.price.value,.53);
 assert.match(exportCLP([p],fallbackRates),/"538";"1614";"1015.06";"2026-12-25";"Frankfurter"/);
});
test('FX provider refresh validates currency, keeps fallback on error',async()=>{
 const old=globalThis.fetch;
 globalThis.fetch=async input=>String(input).includes('/USD/')?new Response(JSON.stringify({date:'2026-12-25',base:'USD',quote:'CLP',rate:1020}),{status:200}):new Response('',{status:503});
 try{const rates=await refreshRates(fallbackRates);assert.equal(rates.USD?.rate,1020);assert.equal(rates.USD?.cached,false);assert.equal(rates.EUR?.cached,true);assert.equal(rates.EUR?.rate,1085.13)}finally{globalThis.fetch=old}
});
