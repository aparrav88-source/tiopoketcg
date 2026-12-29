import test from 'node:test';
import assert from 'node:assert/strict';
import {adaptiveOCR,confirmationRect,preferredCameraModes,sharpness,type ScanPass} from '../src/scanCapture.ts';
import {scanEvidence,canAutoSearch,canOpenDirectly} from '../src/recognition.ts';
test('Relative sharpness favors text-like edges over a flat frame; no fixed threshold',()=>{
 const w=32,h=40;
 const frame=(sharp:boolean)=>Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4===3?255:sharp?((Math.floor(i/4)%w)%4<2?35:220):128);
 assert.ok(sharpness(frame(true),w,h)>sharpness(frame(false),w,h));
 assert.equal(sharpness([],0,0),0);
});
test('Camera controls request only supported continuous modes',()=>{
 assert.deepEqual(preferredCameraModes({focusMode:['continuous','manual'],exposureMode:['manual'],whiteBalanceMode:['continuous']}),{focusMode:'continuous',whiteBalanceMode:'continuous'});
 assert.deepEqual(preferredCameraModes({}),{});
});
test('Confirmation follows the detected text line, at any position, and stays within image',()=>{
 const upper=confirmationRect({x0:800,y0:12,x1:950,y1:42},[0,0,1,1],1000,1400)!;
 assert.ok(upper[1]<.02);assert.ok(upper[0]>.5);assert.ok(upper[0]+upper[2]<=1);
 const lower=confirmationRect({x0:50,y0:500,x1:150,y1:520},[.35,.42,.65,.58],650,580)!;
 assert.ok(lower[0]>=0&&lower[1]>.8&&lower[1]+lower[3]<=1);
});
test('Camera OCR begins on entire image, then corroborates the exact line and can finish in two passes',async()=>{
 const calls:ScanPass[]=[];
 const result=await adaptiveOCR(true,true,async pass=>{
  calls.push(pass);
  return {text:'MEG EN 064/128',lines:[{text:'MEG EN 064/128',bbox:{x0:30,y0:100,x1:160,y1:135}}],width:1000,height:1400};
 });
 assert.deepEqual(calls[0].rect,[0,0,1,1]);assert.equal(calls[1].confirm,true);assert.equal(calls.length,2);assert.ok(canOpenDirectly(scanEvidence(result)));
});
test('Two readings of only the number start search without pretending edition is confirmed',async()=>{
 const result=await adaptiveOCR(true,true,async pass=>({text:'064/128',lines:pass.confirm?[]:[{text:'064/128',bbox:{x0:12,y0:100,x1:90,y1:130}}],width:1000,height:1400}));
 assert.ok(canAutoSearch(scanEvidence(result)));assert.equal(canOpenDirectly(scanEvidence(result)),false);
});
test('Weak camera scan still explores all positions; one read is not sufficient',async()=>{
 const calls:ScanPass[]=[];
 const result=await adaptiveOCR(false,true,async pass=>{calls.push(pass);return {text:pass.zone==='middle'?'004/102':'',lines:[],width:1000,height:1000}});
 assert.deepEqual(calls[0].rect,[0,0,1,1]);
 assert.deepEqual(new Set(calls.map(p=>p.zone)),new Set(['whole','left','right','top-left','top-right','middle','footer']));
 assert.equal(canAutoSearch(scanEvidence(result)),false);
});
test('Cancel prevents late results and stops supplemental OCR',async()=>{
 let active=true,calls=0;
 const result=await adaptiveOCR(true,true,async()=>{calls++;active=false;return{text:'025/165',lines:[],width:100,height:100}},()=>active);
 assert.equal(calls,1);assert.deepEqual(result,[]);
});
test('Photo OCR keeps multizone behavior without automatic line crops',async()=>{
 const calls:ScanPass[]=[];
 await adaptiveOCR(true,false,async pass=>{calls.push(pass);return{text:'',lines:[],width:100,height:100}});
 assert.equal(calls.length,7);assert.ok(calls.every(p=>!p.confirm));
});
