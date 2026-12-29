import {useEffect,useRef,useState} from 'react';
import {Camera,ImagePlus,X} from 'lucide-react';
import {asset} from './api';
import {scanEvidence,scanNumberKey,canAutoSearch,canOpenDirectly,type Reading} from './recognition';
import {sharpness,adaptiveOCR,preferredCameraModes,type Rect} from './scanCapture';
export type ScanMode='camera'|'photo';
type Props={mode:ScanMode;file?:File;onResult:(query:string,direct:boolean)=>void;onClose:()=>void;onPhoto:(file:File)=>void};
type OCRWorker=Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>>;
type StillCamera={takePhoto():Promise<Blob>};
type StillConstructor=new(track:MediaStreamTrack)=>StillCamera;
const wait=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
function canvasFrom(img:CanvasImageSource,w:number,h:number,limit=2200){
 const c=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(w,h));
 c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext('2d')!;ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height);return c;
}
function quality(frame:HTMLCanvasElement){
 const sample=canvasFrom(frame,frame.width,frame.height,256);
 const ctx=sample.getContext('2d',{willReadFrequently:true})!;
 return sharpness(ctx.getImageData(0,0,sample.width,sample.height).data,sample.width,sample.height);
}
function crop(frame:HTMLCanvasElement,rect:Rect,limit=1600,scaleLimit=2.5,contrast=1.25){
 const [x,y,cw,ch]=rect,c=document.createElement('canvas'),sw=frame.width*cw,sh=frame.height*ch,scale=Math.min(scaleLimit,limit/Math.max(sw,sh));
 c.width=Math.max(1,Math.round(sw*scale));c.height=Math.max(1,Math.round(sh*scale));
 const ctx=c.getContext('2d')!;ctx.filter='grayscale(1) contrast('+contrast+')';ctx.imageSmoothingQuality='high';
 ctx.drawImage(frame,x*frame.width,y*frame.height,sw,sh,0,0,c.width,c.height);return c;
}
async function blobFrame(blob:Blob){
 const url=URL.createObjectURL(blob);
 try{const img=new Image();img.src=url;await img.decode();return canvasFrom(img,img.naturalWidth,img.naturalHeight)}
 finally{URL.revokeObjectURL(url)}
}
async function stillPhoto(track:MediaStreamTrack){
 const IC=(globalThis as typeof globalThis&{ImageCapture?:StillConstructor}).ImageCapture;
 if(!IC)return;
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  // Take one automatic high-resolution still where supported. Never block
  // the video fallback waiting indefinitely for an unsupported implementation.
  const blob=await Promise.race([new IC(track).takePhoto(),new Promise<undefined>(r=>{timer=setTimeout(()=>r(undefined),2500)})]);
  if(blob)return await blobFrame(blob);
 }catch{/* No still-photo support or the hardware rejected the request. */}
 finally{if(timer)clearTimeout(timer)}
}
export default function Scanner({mode,file,onResult,onClose,onPhoto}:Props){
 const video=useRef<HTMLVideoElement>(null),nativeInput=useRef<HTMLInputElement>(null),result=useRef(onResult);
 const pauseCamera=useRef<()=>void>(()=>{});
 result.current=onResult;
 const [running,setRunning]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState(''),[preview,setPreview]=useState(''),[manual,setManual]=useState(''),[retry,setRetry]=useState(0),[paused,setPaused]=useState(false);
 const delivered=useRef(false),manualEdited=useRef(false);
 function submit(value:string,direct=false){if(delivered.current||!value.trim())return;delivered.current=true;result.current(value.trim(),direct)}
 function nativePhoto(){pauseCamera.current();setPaused(true);setProgress('Toma una fotografía completa de la carta. Si cancelas, puedes reanudar el escáner.');nativeInput.current?.click()}
 useEffect(()=>{
  let disposed=false,suspended=false,worker:OCRWorker|undefined,workerPromise:Promise<OCRWorker|undefined>|undefined,stream:MediaStream|undefined,objectURL:string|undefined,oldReadings:Reading[]=[];
  delivered.current=false;manualEdited.current=false;setRunning(false);setPaused(false);setError('');setManual('');setPreview('');setProgress(mode==='camera'?'Abriendo cámara…':'Leyendo fotografía…');
  const alive=()=>!disposed&&!suspended&&!delivered.current;
  const stopCamera=()=>{stream?.getTracks().forEach(t=>t.stop());if(video.current){video.current.pause();video.current.srcObject=null}};
  const stopWorker=()=>{if(worker){const w=worker;worker=undefined;void w.terminate().catch(()=>{})}};
  pauseCamera.current=()=>{suspended=true;stopCamera();stopWorker();setRunning(false)};
  async function getWorker(){
   if(worker)return worker;
   if(!workerPromise)workerPromise=(async()=>{
    const {createWorker}=await import('tesseract.js');
    if(!alive())return;
    const w=await createWorker('eng',1,{workerPath:new URL(asset('ocr/worker.min.js'),location.href).href,corePath:new URL(asset('ocr/tesseract-core-lstm.wasm.js'),location.href).href,langPath:new URL(asset('ocr/'),location.href).href});
    if(!alive()){await w.terminate();return}
    worker=w;return w;
   })();
   return workerPromise;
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
   const cameraMode=mode==='camera';
   let passIndex=0;
   return adaptiveOCR(gray>=yellow,cameraMode,async({rect,confirm})=>{
    if(!alive()||manualEdited.current)return;
    setProgress(passIndex++===0?'Leyendo la imagen completa…':'Verificando número y edición…');
    const c=crop(frame,rect,confirm?1400:1600,confirm?4:cameraMode?3:2.5,confirm?1.45:1.25);
    await w.setParameters({tessedit_pageseg_mode:confirm?PSM.SINGLE_LINE:PSM.SPARSE_TEXT});
    if(!alive()||manualEdited.current)return;
    const {data}=await w.recognize(c,{},cameraMode&&!confirm?{text:true,blocks:true}:{text:true});
    return {text:data.text,lines:(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)),width:c.width,height:c.height};
   },()=>alive()&&!manualEdited.current);
  }

  async function evaluate(frame:HTMLCanvasElement){
   if(!alive())return;
   const readings=await readFrame(frame);if(!alive()||manualEdited.current)return;
   const current=scanEvidence(readings),previous=scanEvidence(oldReadings);
   const same=current.number&&previous.number&&scanNumberKey(current.number)===scanNumberKey(previous.number)&&(!current.code||!previous.code||current.code===previous.code);
   const evidence=mode==='camera'&&same?scanEvidence([...oldReadings,...readings]):current;
   oldReadings=readings;
   if(canAutoSearch(evidence)){
    setManual(evidence.query);setProgress('Carta detectada: '+evidence.query+'. Buscando coincidencias…');
    stopCamera();submit(evidence.query,canOpenDirectly(evidence));return;
   }
   if(evidence.query){setManual(evidence.query);setProgress(mode==='camera'?'Lectura provisional: '+evidence.query+'. Se comprobará automáticamente.':'Lectura por confirmar: '+evidence.query+'. Revisa el código o nombre y pulsa Buscar.')}
   else setProgress(mode==='camera'?'Acerca la carta completa y evita reflejos. Tomaremos otra imagen.':'No se reconoció un número. Puedes ingresar el nombre o código manualmente.');
  }
  async function bestFrame(v:HTMLVideoElement){
   let best:HTMLCanvasElement|undefined,bestScore=-1;
   // A brief burst instead of an indefinite wait for a perfectly steady
   // phone. Select one sharp frame, avoiding parallel OCR and large queues.
   for(let i=0;i<4&&alive()&&!manualEdited.current;i++){
    if(v.readyState>=2&&v.videoWidth&&!document.hidden){
     const frame=canvasFrom(v,v.videoWidth,v.videoHeight),score=quality(frame);
     if(score>bestScore){if(best)best.width=1;best=frame;bestScore=score}else frame.width=1
    }
    if(i<3)await wait(160);
   }
   return best;
  }
  async function camera(){
   if(!navigator.mediaDevices?.getUserMedia)throw Error('La cámara requiere una conexión HTTPS. Puedes usar Subir foto.');
   const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:2560}},audio:false});
   if(!alive()){s.getTracks().forEach(t=>t.stop());return}
   stream=s;const v=video.current;if(!v)throw Error('No se pudo inicializar la vista de cámara.');
   const track=s.getVideoTracks()[0];
   v.srcObject=s;await v.play();if(!alive())return;
   setRunning(true);setProgress('Enfocando la carta…');
   // Warm up OCR while the camera settles; one worker only.
   void getWorker().catch(()=>{});
   try{
    const modes=preferredCameraModes((track.getCapabilities?.()||{}) as unknown as Record<string,unknown>);
    if(Object.keys(modes).length)await track.applyConstraints({...track.getConstraints(),advanced:[modes as MediaTrackConstraintSet]});
   }catch{/* Optional autofocus/exposure controls may be unavailable. */}
   await wait(650);
   let first=true;
   while(alive()){
    if(document.hidden||manualEdited.current||v.readyState<2||!v.videoWidth){await wait(300);continue}
    setProgress('Enfocando y eligiendo una imagen nítida…');
    const best=await bestFrame(v);if(!alive()||manualEdited.current)break;
    const still=first?await stillPhoto(track):undefined;first=false;
    if(!alive()||manualEdited.current)break;
    // Use the native still first when available; video selection provides
    // the portable fallback. Further attempts use newly selected frames.
    const frame=still||best;
    if(still&&best)best.width=1;
    if(frame)try{await evaluate(frame)}finally{frame.width=1}
    if(alive())await wait(400);
   }
  }
  async function photo(){
   if(!file)return;
   if(file.type&&!file.type.startsWith('image/'))throw Error('Selecciona una imagen válida.');
   if(file.size>20*1024*1024)throw Error('Tamaño máximo: 20 MB.');
   objectURL=URL.createObjectURL(file);setPreview(objectURL);
   const img=new Image();img.src=objectURL;await img.decode();
   if(alive())await evaluate(canvasFrom(img,img.naturalWidth,img.naturalHeight,1800));
  }
  void (mode==='camera'?camera():photo()).catch(e=>{
   if(alive()){stopCamera();setRunning(false);setProgress('');setError(e instanceof Error?(e.name==='NotAllowedError'?'Permiso de cámara denegado. Puedes tomar o subir una fotografía.':e.message):'No se pudo completar la lectura.')}
  }).finally(stopWorker);
  return()=>{disposed=true;stopCamera();if(objectURL)URL.revokeObjectURL(objectURL);stopWorker();pauseCamera.current=()=>{}};
 },[mode,file,retry]);
 return <section className="panel scanner"><div className="section-head"><div><h2>{mode==='camera'?'Escanear carta':'Leer fotografía'}</h2><p>{mode==='camera'?'Acerca la carta completa y evita reflejos.':'Se analiza la fotografía completa, sin recortes obligatorios.'}</p></div><button className="icon-btn" aria-label="Cerrar escáner" onClick={onClose}><X/></button></div>
 <div className="camera-frame"><video ref={video} muted playsInline autoPlay style={{display:mode==='camera'&&running?'block':'none'}}/>{mode==='photo'&&preview?<img src={preview} alt="Fotografía seleccionada"/>:!running?<div className="camera-empty">{mode==='camera'?<Camera size={32}/>:<ImagePlus size={32}/>}<span>{paused?'Cámara en pausa':mode==='camera'?'Cámara':'Fotografía'}</span></div>:null}</div>
 {progress&&<p role="status" className="notice">{progress}</p>}{error&&<p className="error" role="alert">{error}</p>}
 {mode==='camera'&&<div className="scan-fallback"><input hidden ref={nativeInput} type="file" accept="image/*" capture="environment" aria-label="Tomar fotografía alternativa" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)onPhoto(f)}}/><button className="secondary" onClick={nativePhoto}>Tomar foto</button>{(error||paused)&&<button className="secondary" onClick={()=>setRetry(x=>x+1)}>Reanudar escáner</button>}<p className="micro">Opcional si la detección automática tarda.</p></div>}
 <form className="scan-manual" onSubmit={e=>{e.preventDefault();submit(manual,false)}}><label htmlFor="detected">Código detectado o búsqueda manual</label><div className="search-input"><input id="detected" placeholder="TWM EN 082/167" value={manual} onChange={e=>{manualEdited.current=true;setManual(e.target.value);setProgress('Búsqueda manual. Introduce el nombre o código y pulsa Buscar.')}}/><button className="primary" disabled={!manual.trim()}>Buscar</button></div></form>
 <p className="micro">Lectura automática en tu dispositivo. Las fotografías no se envían al catálogo.</p></section>
}
