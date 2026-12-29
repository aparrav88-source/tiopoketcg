import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 p.on('pageerror',e=>console.log('pageerror',e.message));await p.goto(process.env.TEST_URL||'http://localhost:4194/');
 await p.getByRole('button',{name:'Escanear carta'}).click();
 await p.locator('input[type=file]').setInputFiles(process.argv[2]||'public/images/mewtwo-test.jpeg');
 await p.waitForFunction(()=>{const status=document.querySelector('.scanner [role=status]');return status?.textContent.includes('Verifica el código')||status?.textContent.includes('No se reconoció')||!!document.querySelector('.scanner [role=alert]')},{},{timeout:120000});
 const q=await p.locator('#detected').inputValue();console.log('OCR REAL:',q,await p.locator('.scanner [role=status],.scanner [role=alert]').allTextContents());assert.ok(q);
}finally{await b.close()}
