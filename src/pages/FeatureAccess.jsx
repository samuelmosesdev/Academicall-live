import FeatureLoadError from '../components/FeatureLoadError';
import { useFeatures } from '../lib/features';
import { POLICY_PARENT_FEATURES } from '../lib/featureAvailability';
import { useEffect, useState } from 'react';
import { SlidersHorizontal, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
export default function FeatureAccess(){
 const {isUserFeatureOn}=useFeatures();
 const [loadError,setLoadError]=useState(null);
 const [items,setItems]=useState(null),[message,setMessage]=useState(''),[busy,setBusy]=useState('');
 const load=()=>{setLoadError(null);api('/access/policies').then(d=>setItems(d.items)).catch(setLoadError);};
 useEffect(load,[]);
 async function save(key,access){setBusy(key);try{await api(`/admin/access/policies/${key}`,{method:'PUT',body:{access}});setItems(rows=>rows.map(r=>r.key===key?{...r,access}:r));setMessage('Access policy saved. New requests use this setting immediately.');}catch(e){setMessage(e.message);}finally{setBusy('');}}
 if(loadError)return <FeatureLoadError error={loadError} onRetry={load}/>;
 return <div className="upgrade-page"><div className="upgrade-heading"><div><span className="upgrade-overline">PLATFORM / FEATURE ACCESS</span><h1>Choose what’s open.</h1><p>A considered balance between free discovery and premium access.</p></div><SlidersHorizontal size={28}/></div><div className="upgrade-panel mb-6 flex gap-4"><ShieldCheck className="shrink-0 text-violet"/><p className="upgrade-muted">These policies apply to individual actions and are checked by the API. Staff keep access to manage content. Missing policies use free defaults; database failures never grant paid access.</p></div>{message&&<p className="upgrade-message" role="status">{message}</p>}{!items?<div className="upgrade-skeleton h-96"/>:[...new Set(items.filter(i=>isUserFeatureOn(POLICY_PARENT_FEATURES[i.key])).map(i=>i.group))].map(group=><section key={group} className="upgrade-panel mb-5"><span className="upgrade-overline">{group}</span>{items.filter(i=>i.group===group&&isUserFeatureOn(POLICY_PARENT_FEATURES[i.key])).map(i=><div className="upgrade-row" key={i.key}><div><strong className="text-sm font-medium">{i.label}</strong><p><code>{i.key}</code></p></div><label className="upgrade-field"><span className="sr-only">Access for {i.label}</span><select aria-label={`Access for ${i.label}`} disabled={busy===i.key} value={i.access} onChange={e=>save(i.key,e.target.value)}><option value="free">Free for everyone</option><option value="premium">Premium plan</option><option value="disabled">Unavailable</option></select></label></div>)}</section>)}</div>;
}
