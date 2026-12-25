import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQuery,parseOCR,normNumber,internationalPrices,addItem,totals,csv,type Card,type CartItem} from '../src/model.ts';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
test('Código moderno y numeración japonesa',()=>{assert.deepEqual(parseQuery('TWM EN 082/167'),{code:'TWM',lang:'en',number:'082',total:'167'});assert.equal(parseQuery('SV6 049/101').number,'049');assert.equal(normNumber('TG01'),'TG1')});
test('OCR normaliza espacios y código',()=>{assert.equal(parseOCR('TWM EN 082 / 167'), 'TWM EN 082/167');assert.equal(parseOCR('30C EN 064/128'),'30C EN 064/128');assert.equal(parseOCR('sin número'),'')});
test('No atribuye precios internacionales a idioma',()=>{const c=data['en:sv06-082'] as Card;const p=internationalPrices(c,'holo');assert.equal(p[0].value,.27);assert.ok(p.every(x=>x.language==='unknown'));assert.equal(internationalPrices(c,'reverse')[0].value,.32);assert.equal(internationalPrices(c,'normal').length,0)});
test('Carrito separa monedas y exporta fuente',()=>{const p=internationalPrices(data['en:30th-064'],'holo')[0];const row:CartItem={key:'abc',name:'Mewtwo ex',cardId:'30th-064',lang:'en',variant:'holo',price:p,quantity:1};const cart=addItem(addItem([],row),row);assert.equal(cart[0].quantity,2);assert.equal(totals(cart).USD,1.06);assert.equal(totals(cart).CLP,0);assert.match(csv(cart),/TCGplayer/);assert.match(csv(cart),/No confirmado/)});
