import {useCallback,useEffect,useState} from 'react';
import type {Atlas} from './anatomy';

/* ---------- environment ---------- */
export const isStandalone=()=>typeof window!=='undefined'&&(window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||(navigator as unknown as {standalone?:boolean}).standalone===true);
export const isIOS=()=>typeof navigator!=='undefined'&&(/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
export const isTelegram=()=>{
 try{
  if(/tgWebApp/.test(location.hash)||/tgWebApp/.test(location.search))return true;
  return sessionStorage.getItem('p3d-tg')==='1';
 }catch{return false;}
};

/* ---------- service worker ---------- */
export function registerSW(){
 const prod=(import.meta as unknown as {env?:{PROD?:boolean}}).env?.PROD;
 if(!prod||!('serviceWorker' in navigator))return;
 let hadController=!!navigator.serviceWorker.controller,reloading=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(!hadController){hadController=true;return;}
  if(reloading)return;
  reloading=true;location.reload();
 });
 window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});});
}

/** Mobile browsers can drop the WebGL context while the app is in the background (black screen).
 *  When the app comes back and the context is gone, reload it cleanly. */
export function watchGL(){
 const check=()=>{
  if(document.visibilityState!=='visible')return;
  const canvas=document.querySelector('canvas') as HTMLCanvasElement|null;
  if(!canvas)return;
  try{
   const gl=(canvas.getContext('webgl2')||canvas.getContext('webgl')) as WebGLRenderingContext|null;
   if(gl&&gl.isContextLost())location.reload();
  }catch{/* ignore */}
 };
 document.addEventListener('visibilitychange',check);
 window.addEventListener('pageshow',check);
}

/* ---------- offline model cache ---------- */
const MODEL_CACHE='p3d-models-v1';
/** Make sure every geometry chunk is stored on the device. Safe to call on every launch. */
export async function warmModels(atlas:Atlas):Promise<boolean>{
 if(!('caches' in window))return false;
 try{
  const cache=await caches.open(MODEL_CACHE);
  const gz=typeof DecompressionStream!=='undefined';
  for(const chunk of atlas.chunks){
   const url=new URL(gz&&chunk.gzip?chunk.gzip:chunk.url,document.baseURI).href;
   if(await cache.match(url))continue;
   const res=await fetch(url);
   if(!res.ok)return false;
   await cache.put(url,res);
  }
  return true;
 }catch{return false;}
}

export function useOfflineReady(atlas:Atlas|null,loaded:boolean){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  if(!atlas||!loaded)return;
  let live=true;
  try{navigator.storage?.persist?.().catch(()=>{});}catch{/* ignore */}
  warmModels(atlas).then(async ok=>{
   if(!ok||!live||!('serviceWorker' in navigator))return;
   await navigator.serviceWorker.ready;
   if(live)setReady(true);
  });
  return()=>{live=false;};
 },[atlas,loaded]);
 return ready;
}

/* ---------- install prompt ---------- */
interface BIP extends Event{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
export interface InstallApi{canInstall:boolean;installed:boolean;install:()=>Promise<void>}
export function useInstall():InstallApi{
 const [evt,setEvt]=useState<BIP|null>(()=>(window as unknown as {__bip?:BIP}).__bip??null);
 const [installed,setInstalled]=useState(()=>isStandalone());
 useEffect(()=>{
  const before=(e:Event)=>{e.preventDefault();setEvt(e as BIP);};
  const done=()=>{setInstalled(true);setEvt(null);};
  window.addEventListener('beforeinstallprompt',before);
  window.addEventListener('appinstalled',done);
  return()=>{window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',done);};
 },[]);
 const install=useCallback(async()=>{
  if(!evt)return;
  try{await evt.prompt();await evt.userChoice;}catch{/* ignore */}
  (window as unknown as {__bip?:BIP|null}).__bip=null;
  setEvt(null);
 },[evt]);
 return {canInstall:!!evt&&!installed,installed,install};
}

/* ---------- Telegram Mini App ---------- */
/* eslint-disable @typescript-eslint/no-explicit-any */
type TG=any;
function loadTelegram():Promise<TG|null>{
 return new Promise(resolve=>{
  if(!isTelegram()){resolve(null);return;}
  try{sessionStorage.setItem('p3d-tg','1');}catch{/* ignore */}
  const w=window as any;
  if(w.Telegram?.WebApp){resolve(w.Telegram.WebApp);return;}
  const s=document.createElement('script');
  s.src='https://telegram.org/js/telegram-web-app.js';s.async=true;
  s.onload=()=>resolve(w.Telegram?.WebApp??null);
  s.onerror=()=>resolve(null);
  document.head.appendChild(s);
 });
}
const MOBILE_TG=['ios','android','android_x'];
function setupTelegram(tg:TG){
 const root=document.documentElement;
 const apply=()=>{
  const s=tg.safeAreaInset||{},c=tg.contentSafeAreaInset||{};
  root.style.setProperty('--tg-top',(tg.isFullscreen?(s.top||0)+(c.top||0):0)+'px');
  root.classList.toggle('tg-fs',!!tg.isFullscreen);
 };
 root.classList.add('tg');
 try{tg.ready();}catch{/* ignore */}
 try{tg.expand();}catch{/* ignore */}
 try{tg.disableVerticalSwipes?.();}catch{/* ignore */}
 try{tg.setHeaderColor?.('#f3f4f4');tg.setBackgroundColor?.('#f3f4f4');tg.setBottomBarColor?.('#f3f4f4');}catch{/* ignore */}
 for(const ev of ['fullscreenChanged','safeAreaChanged','contentSafeAreaChanged'])try{tg.onEvent(ev,apply);}catch{/* ignore */}
 try{if(tg.isVersionAtLeast?.('8.0')&&MOBILE_TG.includes(tg.platform)&&!tg.isFullscreen)tg.requestFullscreen();}catch{/* ignore */}
 apply();
}
export function useTelegram(){
 const [tg,setTg]=useState<TG|null>(null),[fullscreen,setFullscreen]=useState(false);
 useEffect(()=>{
  let off=()=>{},live=true;
  loadTelegram().then(t=>{
   if(!t||!live)return;
   setupTelegram(t);setTg(t);setFullscreen(!!t.isFullscreen);
   const h=()=>setFullscreen(!!t.isFullscreen);
   try{t.onEvent('fullscreenChanged',h);off=()=>t.offEvent('fullscreenChanged',h);}catch{/* ignore */}
  });
  return()=>{live=false;off();};
 },[]);
 const canFullscreen=!!tg&&!!tg.isVersionAtLeast?.('8.0');
 const toggleFullscreen=useCallback(()=>{
  if(!tg)return;
  try{if(tg.isFullscreen)tg.exitFullscreen();else tg.requestFullscreen();}catch{/* ignore */}
 },[tg]);
 const addToHome=useCallback(()=>{try{tg?.addToHomeScreen?.();}catch{/* ignore */}},[tg]);
 const canAddToHome=!!tg&&!!tg.isVersionAtLeast?.('8.0')&&typeof tg.addToHomeScreen==='function';
 return {tg,fullscreen,canFullscreen,toggleFullscreen,addToHome,canAddToHome};
}

/** Light tap feedback: Telegram haptics inside Telegram, vibration where the browser allows it. */
export function haptic(){
 try{
  const hf=(window as any).Telegram?.WebApp?.HapticFeedback;
  if(hf?.selectionChanged){hf.selectionChanged();return;}
  navigator.vibrate?.(8);
 }catch{/* ignore */}
}
