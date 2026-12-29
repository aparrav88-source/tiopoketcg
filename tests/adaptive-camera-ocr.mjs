// Actual Tesseract OCR through the adaptive plan using a local photo.
// Image preprocessing uses Pillow in Node, so this test does not claim to
// exercise a physical camera, browser camera permissions, or canvas rendering.
import {createWorker,PSM} from 'tesseract.js';
import {performance} from 'node:perf_hooks';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {adaptiveOCR} from '../src/scanCapture.ts';
import {scanEvidence,canAutoSearch,canOpenDirectly} from '../src/recognition.ts';
const dir=mkdtempSync(join(tmpdir(),'tiopoketcg-ocr-'));
const photo=resolve(process.env.TEST_PHOTO||'public/images/mewtwo-test.jpeg');
const expected=process.env.TEST_NUMBER||'64/128';
const python=`
from PIL import Image,ImageEnhance,ImageOps,ImageFilter
import sys,json
src,dst,raw,confirm,camera,variant=sys.argv[1:]
im=ImageOps.exif_transpose(Image.open(src)).convert('RGB')
if variant=='camera':
 im.thumbnail((1000,1400),Image.Resampling.LANCZOS)
 # Reduced resolution, mild optical blur and surrounding background.
 im=im.filter(ImageFilter.GaussianBlur(.45))
 canvas=Image.new('RGB',(im.width+140,im.height+160),(90,92,90))
 canvas.paste(im,(70,80));im=canvas
im.thumbnail((2200,2200) if camera=='true' else (1800,1800),Image.Resampling.LANCZOS)
x,y,cw,ch=json.loads(raw);w,h=im.size
im=im.crop((round(x*w),round(y*h),round((x+cw)*w),round((y+ch)*h)))
w,h=im.size
scale=min(4 if confirm=='true' else (3 if camera=='true' else 2.5),(1400 if confirm=='true' else 1600)/max(w,h))
im=im.resize((max(1,round(w*scale)),max(1,round(h*scale))),Image.Resampling.BICUBIC)
im=ImageEnhance.Contrast(ImageOps.grayscale(im)).enhance(1.45 if confirm=='true' else 1.25)
im.save(dst); print(im.width,im.height)
`;
const worker=await createWorker('eng',1,{langPath:resolve('public/ocr'),cacheMethod:'none',gzip:true});
try{
 await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
 const run=async(camera,variant)=>{
  let passes=0;const start=performance.now();
  const read=async pass=>{
   const png=join(dir,'pass.png');
   const p=spawnSync('python',['-c',python,photo,png,JSON.stringify(pass.rect),String(pass.confirm),String(camera),variant],{encoding:'utf8'});
   if(p.status!==0)throw Error(p.stderr);
   const [width,height]=p.stdout.trim().split(' ').map(Number);
   await worker.setParameters({tessedit_pageseg_mode:pass.confirm?PSM.SINGLE_LINE:PSM.SPARSE_TEXT});
   const {data}=await worker.recognize(png,{},camera&&!pass.confirm?{text:true,blocks:true}:{text:true});
   passes++;const e=scanEvidence([{text:data.text,zone:pass.zone}]);console.log('PASS',variant,pass.zone,pass.confirm?'confirmation':'broad',e.query||'—');
   return {text:data.text,lines:(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(x=>x.lines)),width,height};
  };
  // Compare the previous photo-style seven-pass logic (camera false) and
  // adaptive camera logic on the same image, rather than inventing timing.
  const evidence=scanEvidence(await adaptiveOCR(true,camera,read));
  console.log(JSON.stringify({variant,camera,passes,seconds:Math.round((performance.now()-start)/100)/10,query:evidence.query,observations:evidence.observations,automatic:canAutoSearch(evidence),direct:canOpenDirectly(evidence)}));
  assert.ok(canAutoSearch(evidence));assert.equal(evidence.number.split('/').map(x=>String(Number(x))).join('/'),expected);
 };
 if(!process.env.TEST_CAMERA_ONLY)await run(false,'original');
 await run(true,'original');
 await run(true,'camera');
}finally{await worker.terminate();rmSync(dir,{recursive:true,force:true})}
