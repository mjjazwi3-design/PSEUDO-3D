import {useEffect,useState} from 'react';
import {Download,Share,X} from 'lucide-react';
import {isIOS,isTelegram,type InstallApi} from './pwa';
const KEY='p3d-install-dismissed',WEEK=7*864e5;
export default function InstallBanner({install,ready}:{install:InstallApi;ready:boolean}){
 const [hidden,setHidden]=useState(true);
 useEffect(()=>{
  if(!ready)return;
  let skip=false;
  try{skip=Date.now()-Number(localStorage.getItem(KEY)||0)<WEEK;}catch{/* ignore */}
  const t=setTimeout(()=>setHidden(skip),1200);
  return()=>clearTimeout(t);
 },[ready]);
 if(hidden||install.installed||isTelegram())return null;
 const ios=isIOS();
 if(!install.canInstall&&!ios)return null;
 const close=()=>{try{localStorage.setItem(KEY,String(Date.now()));}catch{/* ignore */}setHidden(true);};
 return <aside className="install-banner glass" role="dialog" aria-label="Install Pseudo 3D">
  <img src="icons/icon-192.png" alt="" width={44} height={44}/>
  <div className="ib-text">
   <strong>Install Pseudo 3D</strong>
   {install.canInstall?<span>Full screen, works offline, runs on your device.</span>:<span>Tap <Share size={14} className="ib-share"/> then <b>Add to Home Screen</b>.</span>}
  </div>
  <div className="ib-actions">
   {install.canInstall&&<button className="ib-go" onClick={()=>{void install.install();close();}}><Download size={15}/>Install</button>}
   <button className="ib-later" onClick={close} aria-label="Not now">{install.canInstall?'Not now':<X size={18}/>}</button>
  </div>
 </aside>;
}
