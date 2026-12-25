// Optional regression test: supply the two user-owned reference photos as arguments.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files=process.argv.slice(2);
if(files.length!==2){console.log('Usage: node tests/ocr-jp-browser.mjs <SV2a photo> <M6a photo>');process.exit(0)}
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(let i=0;i<2;i++){
  const p=await b.newPage({viewport:{width:390,height:844}});
  const snap=JSON.parse(readFileSync(new URL('../src/snapshots.json',import.meta.url),'utf8'));
  const catalog=[snap['ja:SV2a-025'].set,snap['ja:M6a-046'].set,{id:'S2',name:'Rebel Clash JP',cardCount:{official:96,total:116}}];
  await p.route('https://api.tcgdex.net/v2/ja/sets',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(catalog)}));
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:4176/');
  await p.getByRole('button',{name:'Escanear carta'}).click();
  await p.getByRole('checkbox',{name:'La carta está en japonés'}).check();
  await p.locator('input[type=file]').setInputFiles(files[i]);
  await p.waitForFunction(()=>{const el=document.querySelector('#detected');return el&&el.value.length>0},{},{timeout:60000});
  const code=await p.locator('#detected').inputValue();
  console.log('OCR',i+1,code);
  assert.equal(code,i===0?'SV2A JP 025/165':'M6A JP 046/103');
  await p.close();
 }
}finally{await b.close()}
