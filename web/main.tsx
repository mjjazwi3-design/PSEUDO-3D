import {createRoot} from 'react-dom/client';
import Home from '../app/page';
import '../app/globals.css';
import {registerSW,watchGL} from '../app/pwa';
// Capture the install prompt as early as possible; the UI uses it later.
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();(window as unknown as {__bip?:Event}).__bip=e;});
registerSW();
watchGL();
createRoot(document.getElementById('root')!).render(<Home/>);
