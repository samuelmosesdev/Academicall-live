import { featureRequestError } from '../lib/featureRequestError';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { isStaff } from '../lib/roles';
export default function PolicyGate({feature,children}){
 const {profile}=useAuth();const [access,setAccess]=useState(null),[error,setError]=useState(null);
 useEffect(()=>{let alive=true;const load=()=>api('/access/policies').then(d=>{if(alive){setAccess(d.items.find(i=>i.key===feature)?.access||'free');setError(null);}}).catch(e=>{if(alive)setError(e);});load();window.addEventListener('focus',load);return()=>{alive=false;window.removeEventListener('focus',load);};},[feature]);
 if(isStaff(profile))return children;
 if(error)return <div className="upgrade-message" role="alert">{featureRequestError(error).message} <button className="underline" onClick={()=>window.location.reload()}>Try again</button></div>;
 if(access===null)return <div className="upgrade-skeleton h-80" aria-label="Checking feature access"/>;
 if(access==='disabled')return <div className="upgrade-panel"><h1 className="text-2xl">A little pause.</h1><p className="upgrade-muted mt-3">This feature is currently unavailable. Your other learning tools are ready when you are.</p><Link to="/home" className="aurora-button mt-6">Back to home</Link></div>;
 if(access==='premium'&&profile?.plan==='free')return <div className="upgrade-panel"><h1 className="text-2xl">More room to grow.</h1><p className="upgrade-muted mt-3">This action is included with a premium plan.</p><Link to="/redeem" className="aurora-button mt-6">Activate an access card</Link><Link to="/upgrade" className="underline ml-5 text-sm">Explore plans</Link></div>;
 return children;
}
