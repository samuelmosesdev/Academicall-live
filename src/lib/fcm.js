import { getToken, onMessage, deleteToken } from 'firebase/messaging';
import { messagingReady, firebaseConfig, isConfigured } from '../firebase/config';
import { api } from './api';
const VAPID_KEY=import.meta.env.VITE_FIREBASE_VAPID_KEY;
let currentToken=null;
export const pushAvailable=()=>isConfigured&&!!VAPID_KEY&&typeof Notification!=='undefined'&&'serviceWorker' in navigator;
/** Only an explicit settings-button action can request browser permission. */
export async function registerFcmToken(uid,{requestPermission=false}={}){
 if(!uid||!pushAvailable())return null;
 if(Notification.permission!=='granted'){
   if(!requestPermission)return null;
   if(await Notification.requestPermission()!=='granted')return null;
 }
 const messaging=await messagingReady;if(!messaging)return null;
 const config=encodeURIComponent(JSON.stringify(firebaseConfig));
 const registration=await navigator.serviceWorker.register(`/firebase-messaging-sw.js?config=${config}`);
 const token=await getToken(messaging,{vapidKey:VAPID_KEY,serviceWorkerRegistration:registration});
 if(!token)return null;
 const result=await api('/me/devices',{method:'POST',body:{token,platform:'web'}});
 if(result.pushReady===false)throw new Error('Notifications are awaiting server configuration. Your preference is saved.');
 currentToken=token;return token;
}
export async function unregisterFcmToken(){
 const messaging=await messagingReady;
 if(currentToken)await api('/me/devices',{method:'DELETE',body:{token:currentToken}});
 if(messaging)await deleteToken(messaging);
 currentToken=null;
}
export function listenForForegroundMessages(onReceive){
 let stopped=false,unsubscribe=()=>{};
 messagingReady.then(messaging=>{if(messaging&&!stopped)unsubscribe=onMessage(messaging,onReceive);});
 return ()=>{stopped=true;unsubscribe();};
}
