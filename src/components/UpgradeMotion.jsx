import { useEffect, useRef, useState } from 'react';
export function Magnetic({ children }) {
  const ref = useRef(null);
  return <span ref={ref} className="magnetic-wrap" onPointerMove={e=>{if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=e.currentTarget.getBoundingClientRect();ref.current.style.transform=`translate(${(e.clientX-r.x-r.width/2)*.12}px,${(e.clientY-r.y-r.height/2)*.16}px)`;}} onPointerLeave={()=>{ref.current.style.transform='';}}>{children}</span>;
}
export function HoldConfirm({ onConfirm, children='Hold to revoke', disabled }) {
  const [holding,setHolding]=useState(false); const timer=useRef(); const fired=useRef(false);
  const cancel=()=>{clearTimeout(timer.current);setHolding(false);};
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  return <button className={`hold-confirm ${holding?'is-holding':''}`} disabled={disabled} onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);fired.current=false;setHolding(true);timer.current=setTimeout(()=>{fired.current=true;cancel();onConfirm();},1000);}} onPointerUp={cancel} onPointerCancel={cancel} onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();setHolding(true);timer.current=setTimeout(()=>{cancel();onConfirm();},1000);}}} onKeyUp={cancel} onBlur={cancel}><span>{children}</span></button>;
}
