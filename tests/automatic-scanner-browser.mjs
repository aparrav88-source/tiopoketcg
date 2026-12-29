// Run after npm run build. The camera can be a Chromium virtual camera
// backed by the actual user-provided reference photo. No real camera required.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const port=Number(process.env.TEST_PORT||4199);
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';const f=resolve('dist',path);if(!f.startsWith(resolve('dist')+'/'))throw Error();const data=await readFile(f);res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream'});res.end(data)}catch{if(!res.headersSent)res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(port,'127.0.0.1',r));
const cameraFile=process.env.CAMERA_Y4M;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox',...(cameraFile?['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+cameraFile]:[])]});
const photo=process.env.TEST_PHOTO||'public/images/mewtwo-test.jpeg',expected=/0?64\/128/;
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,permissions:['camera'],serviceWorkers:'block'});
 // Only local OCR and search index are required for this regression.
 await context.route('https://**/*',route=>route.abort());
 await context.addInitScript(()=>{if(!navigator.mediaDevices)return;const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.__streams=[];navigator.mediaDevices.getUserMedia=async(...a)=>{const s=await get(...a);window.__streams.push(s);return s}});
 const p=await context.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 const home=async()=>{await p.goto('http://127.0.0.1:'+port+'/');await p.getByRole('button',{name:'Escanear carta',exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'Subir foto',exact:true}).count(),1);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))};
 const recognized=async(kind)=>{
  try{await p.waitForFunction(()=>{const q=document.querySelector('#query');return !document.querySelector('.scanner')&&!!q?.value},{},{timeout:120000})}catch(e){console.error(kind,await p.locator('body').innerText());throw e}
  const q=await p.locator('#query').inputValue();console.log(kind,'AUTO OCR:',q);assert.match(q,expected);
 };
 if(!process.env.CAMERA_ONLY){
 await home();
 const chooser=p.waitForEvent('filechooser');await p.getByRole('button',{name:'Subir foto',exact:true}).click();await (await chooser).setFiles(photo);
 await p.getByRole('heading',{name:'Leer fotografía'}).waitFor();
 await recognized('PHOTO');
 }
 if(cameraFile){
  await home();await p.getByRole('button',{name:'Escanear carta',exact:true}).click();
  await p.waitForFunction(()=>{const v=document.querySelector('video');return v?.videoWidth>0&&v.srcObject?.active},{},{timeout:15000});
  console.log('CAMERA ACTIVE',await p.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.srcObject.active]));
  assert.equal(await p.locator('.scan-guide,.scan-overlay').count(),0);assert.equal(await p.getByRole('button',{name:'Capturar',exact:true}).count(),0);
  await recognized('CAMERA');
  await p.waitForFunction(()=>window.__streams?.length>0&&window.__streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')));
  console.log('PASS: camera opened directly, automatic recognition, tracks released');
  // Native capture is optional, not required for auto scanning. It must
  // release the live stream before opening the file chooser and then use
  // the existing photo flow when an image is selected.
  await home();await p.getByRole('button',{name:'Escanear carta',exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('video')?.srcObject?.active,{},{timeout:15000});
  assert.equal(await p.locator('input[capture="environment"]').count(),1);
  const native=p.waitForEvent('filechooser');
  await p.getByRole('button',{name:'Tomar foto',exact:true}).click();
  const picker=await native;
  await p.waitForFunction(()=>window.__streams?.length>0&&window.__streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')));
  await picker.setFiles(photo);
  await p.getByRole('heading',{name:'Leer fotografía'}).waitFor();
  await recognized('NATIVE STILL FALLBACK');
  console.log('PASS: optional native photo uses photo OCR and releases live camera');
 }
 console.log('PASS: separate direct actions, full frame OCR without capture button');
}finally{await browser.close();server.close()}
