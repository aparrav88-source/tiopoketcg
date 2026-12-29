import {useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';

type Props={src:string;name:string;onClose:()=>void};
const duration=180;
/** Native modal semantics: background is inert, focus is contained and
 * Escape works. The image is the actual already-validated detail image. */
export default function CardLightbox({src,name,onClose}:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const closeButton=useRef<HTMLButtonElement>(null);
 const timer=useRef<number>(0);
 const [closing,setClosing]=useState(false);
 const [imageError,setImageError]=useState(false);
 const requested=useRef(false);
 useLayoutEffect(()=>{
  const element=dialog.current;
  if(!element)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  element.showModal();
  closeButton.current?.focus({preventScroll:true});
  return()=>{
   window.clearTimeout(timer.current);
   if(element.open)element.close();
   if(previous?.isConnected)previous.focus({preventScroll:true});
  };
 },[]);
 function close(){
  if(requested.current)return;
  requested.current=true;setClosing(true);
  timer.current=window.setTimeout(()=>{
   dialog.current?.close();
   onClose();
  },window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration);
 }
 return createPortal(<dialog ref={dialog} className="card-lightbox" data-closing={closing?'true':'false'} aria-label={'Vista completa de '+name}
  onCancel={event=>{event.preventDefault();close()}} onClick={close}>
  <div className="lightbox-toolbar">
   <h2>{name}</h2>
   <button ref={closeButton} className="lightbox-close" type="button" aria-label="Cerrar vista completa" onClick={event=>{event.stopPropagation();close()}}><X size={26}/></button>
  </div>
  <div className="lightbox-stage">
   {imageError?<p className="lightbox-error">No se pudo cargar la imagen. Cierra la vista y vuelve a intentar.</p>:
    <img src={src} alt={name} className="lightbox-image" draggable={false} onClick={event=>event.stopPropagation()} onError={()=>setImageError(true)}/>}
  </div>
 </dialog>,document.body);
}
