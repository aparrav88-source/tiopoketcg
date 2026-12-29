import {useEffect,useRef,useState} from 'react';
import {Camera,ImagePlus,X} from 'lucide-react';
import {asset} from './api';
import {scanEvidence,scanZones,scanNumberKey,canAutoSearch,canOpenDirectly,type Reading} from './recognition';
export type ScanMode='camera'|'photo';
type Props={mode:ScanMode;file?:File;onResult:(query:string,direct:boolean)=>void;onClose:()=>void};
type OCRWorker=Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>>;
const wait=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
function canvasFrom(img:CanvasImageSource,w:number,h:number,limit=1800){
 const c=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(w,h));
 c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);return c;
}
function fingerprint(video:HTMLVideoElement){
 const c=document.createElement('canvas');c.width=32;c.height=24;
 const ctx=c.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(video,0,0,32,24);const px=ctx.getImageData(0,0,32,24).data;
 return Array.from({length:768},(_,i)=>(px[i*4]+px[i*4+1]+px[i*4+2])/3);
}
const stable=(a:number[],b:number[])=>a.reduce((sum,n,i)=>sum+Math.abs(n-b[i]),0)/a.length<12;
export default function Scanner({mode,file,onResult,onClose}:Props){
 const video=useRef<HTMLVideoElement>(null),result=useRef(onResult);
 result.current=onResult;
 const [running,setRunning]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState(''),[preview,setPreview]=useState(''),[manual,setManual]=useState(''),[retry,setRetry]=useState(0);
 const delivered=useRef(false),manualEdited=useRef(false);
 function submit(value:string,direct=false){if(delivered.current||!value.trim())return;delivered.current=true;result.current(value.trim(),direct)}
 useEffect(()=>{
  let disposed=false,worker:OCRWorker|undefined,stream:MediaStream|undefined,objectURL:string|undefined,oldReadings:Reading[]=[];
  delivered.current=false;manualEdited.current=false;setRunning(false);setBusy(false);setError('');setManual('');setPreview('');setProgress(mode==='camera'?'Abriendo cámara…':'Leyendo fotografía…');
  const alive=()=>!disposed&&!delivered.current;
  const stopCamera=()=>{stream?.getTracks().forEach(t=>t.stop());if(video.current){video.current.pause();video.current.srcObject=null}};
  async function getWorker(){
   if(worker)return worker;
   const {createWorker}=await import('tesseract.js');
   if(!alive())return;
   const w=await createWorker('eng',1,{workerPath:new URL(asset('ocr/worker.min.js'),location.href).href,corePath:new URL(asset('ocr/tesseract-core-lstm.wasm.js'),location.href).href,langPath:new URL(asset('ocr/'),location.href).href,logger:m=>{if(alive()&&m.status==='recognizing text')setProgress('Analizando la carta completa… '+Math.round(m.progress*100)+'%')}});
   if(!alive()){await w.terminate();return}
   worker=w;return w;
  }
  async function readFrame(frame:HTMLCanvasElement){
   const w=await getWorker();if(!w||!alive())return [];
   const {PSM}=await import('tesseract.js');
   const probe=canvasFrom(frame,frame.width,frame.height,126),pixels=probe.getContext('2d')!.getImageData(0,0,probe.width,probe.height).data;
   let gray=0,yellow=0;
   for(let y=2;y<probe.height-2;y++)for(const x of [2,3,probe.width-3,probe.width-2].filter(x=>x>=0&&x<probe.width)){
    const i=(y*probe.width+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(Math.max(r,g,b)-Math.min(r,g,b)<28&&r>75)gray++;if(r>140&&g>110&&b<g*.7)yellow++;
   }
   const readings:Reading[]=[];
   for(const {zone,rect:[x,y,cw,ch]} of scanZones(gray>=yellow)){
    if(!alive())break;
    const c=document.createElement('canvas'),sw=frame.width*cw,sh=frame.height*ch,scale=Math.min(2.5,1600/Math.max(sw,sh));
    c.width=Math.max(1,Math.round(sw*scale));c.height=Math.max(1,Math.round(sh*scale));
    const ctx=c.getContext('2d')!;ctx.filter='grayscale(1) contrast(1.25)';ctx.drawImage(frame,x*frame.width,y*frame.height,sw,sh,0,0,c.width,c.height);
    await w.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
    if(!alive())break;
    const {data}=await w.recognize(c);
    if(!alive())break;
    readings.push({text:data.text,zone});
    // Full frame is always read first. An exact repeated code and number
    // can finish early; number-only evidence evaluates the supplemental tiles.
    if(canOpenDirectly(scanEvidence(readings)))break;
   }
   return readings;
  }
  async function evaluate(frame:HTMLCanvasElement){
   if(!alive())return;
   setBusy(true);setProgress('Analizando la carta completa…');
   try{
    const readings=await readFrame(frame);if(!alive()||manualEdited.current)return;
    const current=scanEvidence(readings),previous=scanEvidence(oldReadings);
    // Never pool frames belonging to visibly different collector numbers.
    const same=current.number&&previous.number&&scanNumberKey(current.number)===scanNumberKey(previous.number)&&(!current.code||!previous.code||current.code===previous.code);
    const evidence=mode==='camera'&&same?scanEvidence([...oldReadings,...readings]):current;
    oldReadings=readings;
    if(canAutoSearch(evidence)){
     setManual(evidence.query);setProgress('Carta detectada: '+evidence.query+'. Buscando coincidencias…');
     stopCamera();submit(evidence.query,canOpenDirectly(evidence));return;
    }
    if(evidence.query){setManual(evidence.query);setProgress(mode==='camera'?'Lectura provisional: '+evidence.query+'. Mantén la carta quieta; se comprobará automáticamente.':'Lectura por confirmar: '+evidence.query+'. Revisa el código o nombre y pulsa Buscar.')}
    else setProgress(mode==='camera'?'Buscando texto de la carta… Acércala y evita reflejos.':'No se reconoció un número. Puedes ingresar el nombre o código manualmente.');
   }finally{if(alive())setBusy(false)}
  }
  async function camera(){
   if(!navigator.mediaDevices?.getUserMedia)throw Error('La cámara requiere una conexión HTTPS. Puedes usar Subir foto.');
   // Avoid imposing a landscape frame which can crop a portrait card before OCR.
   const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1920}},audio:false});
   if(!alive()){s.getTracks().forEach(t=>t.stop());return}
   stream=s;const v=video.current;if(!v)throw Error('No se pudo inicializar la vista de cámara.');
   v.srcObject=s;await v.play();if(!alive())return;
   setRunning(true);setProgress('Acerca la carta y mantenla quieta. La detección es automática.');
   // One OCR worker and one frame at a time. Wait for a stable view before
   // reading, and briefly pause before attempting the next frame.
   while(alive()){
    if(document.hidden||manualEdited.current||v.readyState<2||!v.videoWidth){await wait(400);continue}
    const a=fingerprint(v);await wait(300);if(!alive())break;
    if(document.hidden||v.readyState<2||!stable(a,fingerprint(v))){await wait(400);continue}
    await evaluate(canvasFrom(v,v.videoWidth,v.videoHeight));
    if(alive())await wait(1300);
   }
  }
  async function photo(){
   if(!file)return;
   if(!file.type.startsWith('image/'))throw Error('Selecciona una imagen válida.');
   if(file.size>20*1024*1024)throw Error('Tamaño máximo: 20 MB.');
   objectURL=URL.createObjectURL(file);setPreview(objectURL);
   const img=new Image();img.src=objectURL;await img.decode();
   if(alive())await evaluate(canvasFrom(img,img.naturalWidth,img.naturalHeight));
  }
  void (mode==='camera'?camera():photo()).catch(e=>{
   if(alive()){stopCamera();setRunning(false);setBusy(false);setProgress('');setError(e instanceof Error?(e.name==='NotAllowedError'?'Permiso de cámara denegado. Puedes usar Subir foto o la búsqueda manual.':e.message):'No se pudo completar la lectura.')}
  }).finally(()=>{if(worker){void worker.terminate().catch(()=>{});worker=undefined}});
  return()=>{disposed=true;stopCamera();if(objectURL)URL.revokeObjectURL(objectURL);if(worker){const w=worker;worker=undefined;void w.terminate().catch(()=>{})}};
 },[mode,file,retry]);
 return <section className="panel scanner"><div className="section-head"><div><h2>{mode==='camera'?'Escanear carta':'Leer fotografía'}</h2><p>{mode==='camera'?'Acerca la carta completa, evita reflejos y mantenla quieta.':'Se analiza la fotografía completa, sin recortes obligatorios.'}</p></div><button className="icon-btn" aria-label="Cerrar escáner" onClick={onClose}><X/></button></div>
 <div className="camera-frame"><video ref={video} muted playsInline autoPlay style={{display:mode==='camera'&&running?'block':'none'}}/>{mode==='photo'&&preview?<img src={preview} alt="Fotografía seleccionada"/>:!running?<div className="camera-empty">{mode==='camera'?<Camera size={32}/>:<ImagePlus size={32}/>}<span>{mode==='camera'?'Cámara':'Fotografía'}</span></div>:null}</div>
 {progress&&<p role="status" className="notice">{progress}</p>}{error&&<p className="error" role="alert">{error}</p>}
 {error&&mode==='camera'&&<button className="secondary" onClick={()=>setRetry(x=>x+1)}>Reintentar cámara</button>}
 <form className="scan-manual" onSubmit={e=>{e.preventDefault();submit(manual,false)}}><label htmlFor="detected">Código detectado o búsqueda manual</label><div className="search-input"><input id="detected" placeholder="TWM EN 082/167" value={manual} onChange={e=>{manualEdited.current=true;setManual(e.target.value);setProgress('Búsqueda manual. Introduce el nombre o código y pulsa Buscar.')}}/><button className="primary" disabled={!manual.trim()}>Buscar</button></div></form>
 <p className="micro">Lectura automática en tu dispositivo. Las fotografías no se envían al catálogo.</p></section>
}
