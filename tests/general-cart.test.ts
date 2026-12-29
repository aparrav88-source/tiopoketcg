import test from 'node:test';
import assert from 'node:assert/strict';
import {isAllowedPrice,allowedCart,addItem,type Price,type CartItem} from '../src/model.ts';
import {cartCLP,exportCLP,type Rates} from '../src/exchange.ts';
const price:Price={id:'tcgcsv:710756:holo',currency:'USD',value:.96,source:'TCGplayer',url:'https://www.tcgplayer.com/product/710756',productId:710756,date:'2026-12-28T20:05:28.000Z',language:'unknown',reference:'general',label:'Referencia general · TCGCSV · impresión Standard',variant:'holo',scope:'edition'};
const item:CartItem={key:'mep090-general',name:'Mega Darkrai ex',cardId:'cc:english/me-black-star-promos/090',lang:'unknown',catalogLang:'en',variant:'holo',price,quantity:1};
const rates:Rates={USD:{rate:1015.47,date:'2026-12-28',cached:false},EUR:undefined,JPY:undefined};
test('General market is eligible for the card cart, CLP totals and CSV while retaining unknown language',()=>{
 assert.ok(isAllowedPrice(price));const cart=addItem([item],item);assert.equal(cart[0].quantity,2);assert.equal(allowedCart(cart).length,1);assert.equal(cartCLP(allowedCart(cart),rates).total,1950);assert.equal(cart[0].price.language,'unknown');
 const csv=exportCLP(cart,rates,true);assert.ok(csv.includes('Sin desglose por idioma'));assert.ok(csv.includes('TCGplayer'));assert.ok(csv.includes('1950'));assert.ok(!csv.includes('Referencia anterior excluida'));
});
test('Unverified generalized prices, invalid references, wrong currency and disallowed providers stay excluded',()=>{
 for(const p of [{...price,reference:undefined},{...price,value:0},{...price,date:'invalid'},{...price,url:'https://www.tcgplayer.com/product/710757'},{...price,source:'TCGlite'},{...price,currency:'CLP' as const},{...price,language:'en'}])assert.equal(isAllowedPrice(p),false);
 const local:Price={...price,source:'TCGmatch',currency:'CLP',value:1000,url:'https://tcgmatch.cl/producto/catalogo/12345',productId:undefined,scope:'card'};
 assert.ok(isAllowedPrice(local));assert.equal(isAllowedPrice({...local,url:'https://example.com/producto/catalogo/12345'}),false);
});
