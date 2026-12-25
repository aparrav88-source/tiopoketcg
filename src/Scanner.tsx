import {useEffect,useRef,useState} from 'react';
import {Camera,ImagePlus,X,ScanLine} from 'lucide-react';
import {asset,confirmJapaneseScan} from './api';
import {parseOCR} from './model';
export default function Scanner({onResult,onClose}:{onResult:(query:string)=>void;onClose:()=>void}){
 const video=useRef<HTMLVideoElement>(null), stream=useRef<MediaStream|null>(null), input=useRef<HTMLInputElement>(null), active=useRef(true);
 const [running,setRunning]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState(''),[preview,setPreview]=useState(''),[manual,setManual]=useState(''),[scanJapanese,setScanJapanese]=useState(false);
 useEffect(()=>{active.current=true;return()=>{active.current=false;stream.current?.getTracks().forEach(t=>t.stop())}},[]);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
 async function start(){setError('');try{if(!navigator.mediaDevices?.getUserMedia)throw Error('La cámara requiere HTTPS o localhost.');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});if(!active.current){s.getTracks().forEach(t=>t.stop());return}stream.current=s;if(video.current){video.current.srcObject=s;await video.current.play()}setRunning(true)}catch(e){setError(e instanceof Error?e.message:'No se pudo acceder a la cámara. Usa una fotografía.')}}
 async function recognize(img:CanvasImageSource,w:number,h:number){
  if(busy)return;setBusy(true);setError('');setManual('');setProgress('Preparando lector local…');
  let worker:Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>>|undefined;
  try{
   const {createWorker,PSM}=await import('tesseract.js');
   worker=await createWorker('eng',1,{workerPath:new URL(asset('ocr/worker.min.js'),location.href).href,corePath:new URL(asset('ocr/tesseract-core-lstm.wasm.js'),location.href).href,langPath:new URL(asset('ocr/'),location.href).href,logger:m=>{if(active.current)setProgress(m.status==='recognizing text'?'Leyendo código · '+Math.round(m.progress*100)+'%':'Preparando OCR…')}});
   // Start with the collector-number strip; broader crops handle cards far
   // from the frame edges. Compare candidates instead of accepting the first.
   const attempts=[
    [0.145,0.937,0.34,0.047],[0.08,0.905,0.48,0.083],[0.12,0.928,0.38,0.06],
    [0,0.88,0.57,0.115],[0,0.69,0.48,0.31],[0,0.68,0.68,0.32],[0,0.72,1,0.28],[0,0,1,1]
   ];
   let found='',raw='';
   const votes=new Map<string,{weight:number;codes:Map<string,number>}>();
   for(const [index,[x,y,cw,ch]] of attempts.entries()){
    if(!active.current)break;
    const canvas=document.createElement('canvas'),scale=Math.min(3,Math.max(1,1600/(w*cw)));canvas.width=Math.round(w*cw*scale);canvas.height=Math.round(h*ch*scale);
    const ctx=canvas.getContext('2d')!;ctx.filter='grayscale(1) contrast(1.35)';ctx.drawImage(img,x*w,y*h,w*cw,h*ch,0,0,canvas.width,canvas.height);
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
    const {data}=await worker.recognize(canvas);raw+=data.text+'\n';const candidate=parseOCR(data.text);
    const number=candidate.match(/([A-Z]{0,2}\d{1,4})\/([A-Z]{0,2}\d{1,4})$/)?.[0];
    if(!number)continue;
    const weight=index<4?2:1, v=votes.get(number)||{weight:0,codes:new Map<string,number>()};
    v.weight+=weight;
    if(candidate!==number)v.codes.set(candidate,(v.codes.get(candidate)||0)+weight);
    votes.set(number,v);
    if(index<4&&v.weight>=4&&[...v.codes.values()].some(n=>n>=4))break;
   }
   const ranked=[...votes].sort((a,b)=>b[1].weight-a[1].weight);
   if(ranked.length){
    const [number,v]=ranked[0];
    const best=[...v.codes].sort((a,b)=>b[1]-a[1])[0];
    // Require corroboration of a printed set code; otherwise return only
    // the recognized number, which the user confirms on the next screen.
    found=best&&best[1]>=3?best[0]:number;
   }
   if(active.current){
    const checked=found?await confirmJapaneseScan(found,scanJapanese):{query:'',suggested:false};
    if(!active.current)return;
    setManual(checked.query);setProgress(checked.query?(checked.suggested?'Número detectado. Verifica el código sugerido por el catálogo antes de buscar.':'Código detectado. Confírmalo antes de buscar.'):'No se reconoció el número. Introdúcelo manualmente.');
    if(!found)console.info('OCR no concluyente',raw);
   }
  }catch(e){if(active.current)setError('No se pudo completar OCR: '+(e instanceof Error?e.message:String(e)))}
  finally{await worker?.terminate();if(active.current)setBusy(false)}
 }
 function photo(file?:File){if(!file)return; if(!file.type.startsWith('image/')){setError('Selecciona una imagen válida.');return}if(file.size>20*1024*1024){setError('Tamaño máximo: 20 MB.');return}const url=URL.createObjectURL(file);setPreview(url);const img=new Image();img.onload=()=>void recognize(img,img.naturalWidth,img.naturalHeight);img.onerror=()=>setError('Formato no compatible. Prueba JPG o PNG.');img.src=url}
 return <section className="panel scanner"><div className="section-head"><div><h2>Escanear carta</h2><p>Centra la carta completa y evita reflejos.</p></div><button className="icon-btn" aria-label="Cerrar escáner" onClick={onClose}><X/></button></div><div className="camera-frame">
 <video ref={video} muted playsInline style={{display:running?'block':'none'}}/>{!running&&preview?<img src={preview} alt="Fotografía seleccionada"/>:!running?<div className="camera-empty"><ScanLine size={46}/><span>Tu carta aquí</span></div>:null}{running&&<div className="scan-overlay"><div className="scan-guide"/><span>Coloca el código dentro de la zona inferior</span></div>}</div>
 <label className="checkbox-label"><input type="checkbox" checked={scanJapanese} onChange={e=>setScanJapanese(e.target.checked)} disabled={busy}/> La carta está en japonés</label>
 <div className="button-row">{!running?<button className="primary" onClick={start} disabled={busy}><Camera size={18}/> Abrir cámara</button>:<button className="primary" disabled={busy} onClick={()=>{const v=video.current;if(v?.videoWidth)void recognize(v,v.videoWidth,v.videoHeight)}}><ScanLine size={18}/> Capturar</button>}<button className="secondary" onClick={()=>input.current?.click()} disabled={busy}><ImagePlus size={18}/> Subir foto</button><input ref={input} type="file" accept="image/*" hidden onChange={e=>{photo(e.target.files?.[0]);e.target.value=''}}/></div>
 <div className="button-row"><button className="text-button" disabled={busy} onClick={async()=>{const im=new Image();im.onload=()=>void recognize(im,im.naturalWidth,im.naturalHeight);im.src=asset('images/alakazam-test.jpeg')}}>Probar Alakazam</button><button className="text-button" disabled={busy} onClick={()=>{const im=new Image();im.onload=()=>void recognize(im,im.naturalWidth,im.naturalHeight);im.src=asset('images/mewtwo-test.jpeg')}}>Probar Mewtwo ex</button></div>
 {progress&&<p role="status" className="notice">{progress}</p>}{error&&<p className="error" role="alert">{error}</p>}
 <form onSubmit={e=>{e.preventDefault();if(manual.trim())onResult(manual)}}><label htmlFor="detected">Código detectado o manual</label><div className="search-input"><input id="detected" placeholder="TWM EN 082/167" value={manual} onChange={e=>setManual(e.target.value)}/><button className="primary" disabled={busy||!manual.trim()}>Buscar</button></div></form><p className="micro">La lectura se realiza en tu dispositivo. No se envía la fotografía al catálogo.</p></section>
}
