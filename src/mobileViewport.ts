/**
 * Keep the app shell in the visible mobile viewport (including keyboard changes).
 * Viewport metadata + touch-action are the primary zoom controls. Cancel the
 * non-standard WebKit gesture events as well, where the browser allows this.
 */
export function installMobileViewport():()=>void{
 const mobile=window.matchMedia('(max-width: 720px), (pointer: coarse)');
 const visual=window.visualViewport;
 let frame=0;
 const update=()=>{
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   if(!mobile.matches){document.documentElement.style.removeProperty('--app-viewport-height');return}
   // Do not resize the app in response to accessibility overrides of zoom.
   if(visual&&Math.abs(visual.scale-1)>.02)return;
   const height=visual?.height||window.innerHeight;
   if(height>0)document.documentElement.style.setProperty('--app-viewport-height',height+'px');
  });
 };
 const guard=()=>mobile.matches||!!document.querySelector('dialog.card-lightbox[open]');
 const cancelGesture=(event:Event)=>{if(guard()&&event.cancelable)event.preventDefault()};
 const cancelPinch=(event:TouchEvent)=>{if(guard()&&event.touches.length>1&&event.cancelable)event.preventDefault()};
 const cancelWheel=(event:WheelEvent)=>{if(guard()&&event.ctrlKey&&event.cancelable)event.preventDefault()};
 const gestureEvents=['gesturestart','gesturechange','gestureend','dblclick'];
 for(const event of gestureEvents)document.addEventListener(event,cancelGesture,{passive:false,capture:true});
 document.addEventListener('touchstart',cancelPinch,{passive:false,capture:true});
 document.addEventListener('touchmove',cancelPinch,{passive:false,capture:true});
 document.addEventListener('wheel',cancelWheel,{passive:false,capture:true});
 window.addEventListener('resize',update);visual?.addEventListener('resize',update);mobile.addEventListener('change',update);
 update();
 return()=>{
  cancelAnimationFrame(frame);document.documentElement.style.removeProperty('--app-viewport-height');
  for(const event of gestureEvents)document.removeEventListener(event,cancelGesture,true);
  document.removeEventListener('touchstart',cancelPinch,true);document.removeEventListener('touchmove',cancelPinch,true);document.removeEventListener('wheel',cancelWheel,true);
  window.removeEventListener('resize',update);visual?.removeEventListener('resize',update);mobile.removeEventListener('change',update);
 };
}
