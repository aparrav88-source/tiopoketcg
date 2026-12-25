import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const page=await b.newPage({viewport:{width:390,height:844}});
page.on('pageerror',e=>console.error('PAGE ERROR',e.message));
await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173/');
await page.getByRole('heading',{name:/Descubre el valor/}).waitFor();
await page.screenshot({path:'../home-mobile.png',fullPage:true});
await page.getByRole('button',{name:/Mewtwo ex.*30th Celebration/}).click();
await page.getByRole('heading',{name:'Mewtwo ex',exact:true}).waitFor({timeout:20000});
await page.getByRole('checkbox').check();
await page.getByRole('button',{name:'Agregar',exact:true}).first().click();
await page.getByRole('heading',{name:'Mi carrito'}).waitFor();
await page.getByRole('button',{name:'Aumentar cantidad'}).click();
await page.reload();
await page.getByRole('button',{name:'Carrito',exact:false}).first().click();
await page.getByRole('heading',{name:'Mi carrito'}).waitFor();
if(!await page.getByText('2 cartas · Valorización estimada').count())throw Error('No se persistió carrito');
await page.screenshot({path:'../cart-mobile.png',fullPage:true});
const download=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar CSV'}).click();console.log('CSV:',(await download).suggestedFilename());
await page.getByRole('button',{name:'Inicio',exact:true}).last().click();
await page.getByRole('button',{name:/Escanear carta/}).click();
for(const name of ['Alakazam','Mewtwo ex']){
 await page.getByRole('button',{name:'Probar '+name}).click();
 await page.waitForFunction(()=>document.querySelector('.scanner .notice')?.textContent?.includes('Preparando')||document.querySelector('.scanner .notice')?.textContent?.includes('Leyendo'),{},{timeout:10000});
 await page.waitForFunction(()=>/Código detectado|No se reconoció|No se pudo completar/.test(document.querySelector('.scanner .notice,.scanner .error')?.textContent||'')&&!Array.from(document.querySelectorAll('.scanner button')).some(b=>b.textContent.includes('Probar')&&b.disabled),{},{timeout:120000});
 const value=await page.locator('#detected').inputValue();console.log('OCR',name,value,await page.locator('.scanner .notice,.scanner .error').allTextContents());if(!value.includes(name==='Alakazam'?'082/167':'064/128'))throw Error('OCR no reconoció la numeración esperada');
}
await b.close();
