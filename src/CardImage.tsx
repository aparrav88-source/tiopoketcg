import {useEffect,useState} from 'react';
import {ImageOff} from 'lucide-react';
import CardLightbox from './CardLightbox';
import {detail,fallbackImage} from './api';
import {imageCandidates,type Candidate} from './images';
import type {Card,Lang} from './model';
import type {Member} from './comparison';
const checked=new Map<string,Promise<boolean>>();
function available(c:Candidate):Promise<boolean>{
 const old=checked.get(c.url);if(old)return old;
 const task=new Promise<boolean>(resolve=>{
  const img=new Image();let done=false;
  const finish=(ok:boolean)=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(ok);if(!ok)checked.delete(c.url)};
  const timer=window.setTimeout(()=>finish(false),4500);
  img.onload=()=>finish(img.naturalWidth>=60&&img.naturalHeight>=70&&(c.local||img.naturalWidth/img.naturalHeight>.48&&img.naturalWidth/img.naturalHeight<.85));
  img.onerror=()=>finish(false);img.src=c.url;
 });
 checked.set(c.url,task);return task;
}
export default function CardImage({card,lang,variant,alternatives=[],small=false,showNote=false,fetchDetail=false,savedProduct,preview=false}:{card:Pick<Card,'id'|'name'|'image'>&Partial<Card>;lang:Lang;variant?:string;alternatives?:Member[];small?:boolean;showNote?:boolean;fetchDetail?:boolean;savedProduct?:number;preview?:boolean}){
 const [candidate,setCandidate]=useState<Candidate>(),[pending,setPending]=useState(true),[full,setFull]=useState(false);
 const altKey=alternatives.map(a=>a.print.lang+':'+a.print.card.id+':'+a.variant).join('|');
 useEffect(()=>{
  let active=true;setCandidate(undefined);setPending(true);setFull(false);
  async function load(){
   async function tryList(list:Candidate[]){for(const c of list){if(!active)return false;if(await available(c)){if(active)setCandidate(c);return true}}return false}
   let found=await tryList(imageCandidates(card,lang,variant,small,fallbackImage(card.id),alternatives,savedProduct));
   if(!found&&fetchDetail&&active)try{const d=await detail(lang,card.id);if(active)found=await tryList(imageCandidates(d.card,lang,variant,small,fallbackImage(card.id)))}catch{}
   if(active)setPending(false);
  }
  void load();return()=>{active=false};
 },[card.id,card.image,lang,variant,small,altKey,fetchDetail,savedProduct]);
 const picture=candidate?<img className={candidate.local&&card.id==='sv06-082'?'photo-crop':undefined} src={candidate.url} alt={card.name} draggable={false} onError={()=>{setCandidate(undefined);setPending(false);setFull(false)}}/>:null;
 return <><div className={'card-image '+(small?'small':'')}>{candidate?(preview?<button type="button" className="card-preview-trigger" aria-label={'Ver carta completa: '+card.name} onClick={()=>setFull(true)}>{picture}</button>:picture):<div className="image-empty"><ImageOff/><span>{pending?'Buscando imagen…':'Sin imagen verificada'}</span></div>}</div>{preview&&candidate&&<button type="button" className="card-preview-link" onClick={()=>setFull(true)}>Ver carta completa</button>}{showNote&&<span className="image-source">{candidate?.note||(pending?'Comprobando imágenes disponibles':'No se encontró una imagen válida')}</span>}{preview&&full&&candidate&&<CardLightbox src={candidate.url} name={card.name} onClose={()=>setFull(false)}/>}</>
}
