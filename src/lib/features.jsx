import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_BASE } from './api';
import { useAuth } from '../context/AuthContext';
const CACHE_KEY='ac.features.off';
const readCache=()=>{try{const value=JSON.parse(localStorage.getItem(CACHE_KEY)||'[]');return Array.isArray(value)?value:[];}catch{return [];}};
const FeaturesContext=createContext({isOn:()=>true,isUserFeatureOn:()=>true,reload:async()=>{}});
export function FeaturesProvider({children}){
 const {profile,user}=useAuth();
 const [off,setOff]=useState(readCache),[userOff,setUserOff]=useState(readCache);
 const reload=useCallback(async()=>{
  try{
   const token=localStorage.getItem('academicall_token');const headers=token?{Authorization:`Bearer ${token}`}:{ };
   const response=await fetch(`${API_BASE}/features`,{cache:'no-store',headers});
   if(!response.ok)throw new Error(`Feature settings request failed (${response.status})`);
   const data=await response.json();const next=Array.isArray(data.off)?data.off:[];
   setOff(next);localStorage.setItem(CACHE_KEY,JSON.stringify(next));
   let globallyOff=Array.isArray(data.userOff)?data.userOff:next;
   // Older APIs exempt staff in /features. Read their actual switchboard so
   // disabled user features still disappear from admin content navigation.
   if(profile?.role==='admin'&&!Array.isArray(data.userOff)){
    const admin=await fetch(`${API_BASE}/admin/features`,{cache:'no-store',headers});
    if(admin.ok){const catalog=await admin.json();globallyOff=(catalog.features||[]).filter(f=>f.mode==='off'||f.enabled===false).map(f=>f.key);}
   }
   setUserOff(globallyOff);
  }catch(error){console.error('Could not load feature settings; using the last known settings.',error);}
 },[profile?.role,user?.uid]);
 useEffect(()=>{reload();window.addEventListener('focus',reload);window.addEventListener('ac:signed-in',reload);window.addEventListener('ac:features-updated',reload);const interval=setInterval(reload,5*60000);return()=>{window.removeEventListener('focus',reload);window.removeEventListener('ac:signed-in',reload);window.removeEventListener('ac:features-updated',reload);clearInterval(interval);};},[reload]);
 const value=useMemo(()=>{const disabled=new Set(off),globallyDisabled=new Set(userOff);return {isOn:key=>!key||!disabled.has(key),isUserFeatureOn:key=>!key||!globallyDisabled.has(key),reload};},[off,userOff,reload]);
 return <FeaturesContext.Provider value={value}>{children}</FeaturesContext.Provider>;
}
export const useFeatures=()=>useContext(FeaturesContext);
