import { useFeatures } from "../lib/features";
import { useRef, useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { activeBottomDestination, bottomNavigation } from "../lib/userNavigation";

export default function MobileBottomNav() {
  const { isOn } = useFeatures();
  const { profile } = useAuth();
  const { pathname } = useLocation();
  const active = activeBottomDestination(profile, pathname,isOn);
  const items = [...bottomNavigation(profile,isOn), { to: "/more", label: "More", icon: LayoutGrid }];
  const [shortcuts,setShortcuts]=useState(false);
  const hold=useRef();
  const held=useRef(false);
  useEffect(()=>()=>clearTimeout(hold.current),[]);
  return <>{shortcuts&&<div className="mobile-shortcuts" role="dialog" aria-label="Quick shortcuts"><button onClick={()=>setShortcuts(false)} className="float-right p-2">Close ×</button><strong>Jump back in</strong>{isOn("utme")&&<Link to="/utme" onClick={()=>setShortcuts(false)}>Start UTME practice</Link>}<Link to="/notifications" onClick={()=>setShortcuts(false)}>Read your updates</Link><Link to="/settings" onClick={()=>setShortcuts(false)}>Account & preferences</Link></div>}<nav style={{gridTemplateColumns:`repeat(${items.length},minmax(0,1fr))`}} className="mobile-bottom-nav" aria-label="Mobile navigation" data-mobile-navigation="bottom-v1">
    <span aria-hidden="true" className="mobile-nav-glide" style={{width:`calc((100% - 10px)/${items.length})`,transform:`translateX(${Math.max(0,items.findIndex(i=>i.to===active))*100}%)`}}/>
    {items.map(({ to, label, icon: Icon }) => <Link onPointerDown={()=>{held.current=false;hold.current=setTimeout(()=>{held.current=true;setShortcuts(true);},550);}} onPointerUp={()=>clearTimeout(hold.current)} onPointerCancel={()=>clearTimeout(hold.current)} onPointerLeave={()=>clearTimeout(hold.current)} onClick={e=>{if(held.current){e.preventDefault();held.current=false;}}} onContextMenu={e=>{e.preventDefault();setShortcuts(true);}} key={to} to={to} aria-current={active === to ? "page" : false} className={active === to ? "is-active" : ""}>
      <Icon size={21} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
    </Link>)}
  </nav></>;
}
