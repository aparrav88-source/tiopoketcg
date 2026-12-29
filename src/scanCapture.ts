import {scanEvidence,scanNumberKey,canAutoSearch,canOpenDirectly,scanZones,type Reading,type Zone} from './recognition.ts';
// Camera selection and OCR geometry. No absolute focus threshold: phone
// sensors and lighting differ. Prefer relative sharpness among nearby frames.
export type Rect=[number,number,number,number];
export type Box={x0:number;y0:number;x1:number;y1:number};
export function sharpness(rgba:ArrayLike<number>,width:number,height:number){
 if(width<3||height<3||rgba.length<width*height*4)return 0;
 const gray=new Float32Array(width*height);
 for(let i=0;i<gray.length;i++)gray[i]=.299*rgba[4*i]+.587*rgba[4*i+1]+.114*rgba[4*i+2];
 let edges=0,weight=0,exposed=0;
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x,v=gray[i];
  // Prefer the center, but include the entire image; no fixed scan frame.
  const w=1+Math.max(0,1-Math.abs(x-width/2)/(width/2))*Math.max(0,1-Math.abs(y-height/2)/(height/2));
  const lap=4*v-gray[i-1]-gray[i+1]-gray[i-width]-gray[i+width];
  edges+=w*Math.min(180,Math.abs(lap));weight+=w;
  if(v>12&&v<245)exposed+=w;
 }
 return weight?edges/weight*(.35+.65*exposed/weight):0;
}
// Map the OCR-reported line back to the original image, allowing nearby set
// code and spacing. It can be anywhere in the frame.
export function confirmationRect(box:Box,pass:Rect,w:number,h:number):Rect|undefined{
 if(![box.x0,box.y0,box.x1,box.y1,w,h].every(Number.isFinite)||w<=0||h<=0||box.x1<=box.x0||box.y1<=box.y0)return;
 const [x,y,cw,ch]=pass,lw=box.x1-box.x0,lh=box.y1-box.y0;
 const padX=Math.max(lw*.8,lh*4),padY=Math.max(lh*.35,4);
 const left=Math.max(0,x+(box.x0-padX)/w*cw),top=Math.max(0,y+(box.y0-padY)/h*ch);
 const right=Math.min(1,x+(box.x1+padX)/w*cw),bottom=Math.min(1,y+(box.y1+padY)/h*ch);
 if(right-left<.005||bottom-top<.005)return;
 return [left,top,right-left,bottom-top];
}
// Only request modes the active camera explicitly reports. Unsupported
// browsers (including some iOS versions) must remain fully functional.
export function preferredCameraModes(capabilities:Record<string,unknown>){
 const modes:Record<string,string>={};
 for(const key of ['focusMode','exposureMode','whiteBalanceMode']){
  const options=capabilities[key];
  if(Array.isArray(options)&&options.includes('continuous'))modes[key]='continuous';
 }
 return modes;
}

export type ScanLine={text:string;bbox:Box;words?:{text:string;bbox:Box}[]};
export type ScanPass={zone:Zone;rect:Rect;confirm:boolean};
export type ScanRead={text:string;lines:ScanLine[];width:number;height:number};
// Dependency-injected image reader: same camera recognition plan in the app
// and in the real OCR regression test, rather than a simulated text result.
export async function adaptiveOCR(modernHint:boolean,camera:boolean,read:(pass:ScanPass)=>Promise<ScanRead|undefined>,active:()=>boolean=()=>true){
 const zones=scanZones(modernHint),ordered=camera?[zones[0],zones[6],...zones.slice(1,6)]:zones;
 const readings:Reading[]=[];
 for(const {zone,rect} of ordered){
  if(!active())break;
  const data=await read({zone,rect,confirm:false});
  if(!data||!active())break;
  readings.push({text:data.text,zone});
  let e=scanEvidence(readings);
  if(canOpenDirectly(e)||(camera&&canAutoSearch(e)))break;
  if(camera&&e.number&&e.confidence!=='low'){
   const line=data.lines.find(l=>{const n=scanEvidence([{text:l.text,zone}]).number;return n&&scanNumberKey(n)===scanNumberKey(e.number!)});
   const word=line?.words?.find(w=>{const n=scanEvidence([{text:w.text,zone}]).number;return n&&scanNumberKey(n)===scanNumberKey(e.number!)});
   // A word box avoids including unrelated neighboring lines. If the
   // number spans several words or is split by OCR, use the full line.
   const target=line&&confirmationRect(word?.bbox||line.bbox,rect,data.width,data.height);
   if(target&&active()){
    const second=await read({zone,rect:target,confirm:true});
    if(!second||!active())break;
    readings.push({text:second.text,zone});
    e=scanEvidence(readings);
    if(canAutoSearch(e))break;
   }
  }
 }
 return readings;
}
