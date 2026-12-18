import {fileURLToPath} from 'node:url';
import {readdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,relative,sep} from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
const path=(relative:string)=>fileURLToPath(new URL(relative,import.meta.url));

/** Pseudo 3D PWA glue: injects manifest/icons with relative URLs (works on any sub-path,
 *  e.g. user.github.io/pseudo-3d/) and stamps the service worker with the build file list. */
function pseudoPwa(){
 let outDir='';
 return {
  name:'pseudo-pwa',
  configResolved(config:{build:{outDir:string}}){outDir=config.build.outDir;},
  transformIndexHtml:{order:'post' as const,handler:()=>[
   {tag:'link',attrs:{rel:'manifest',href:'manifest.webmanifest'},injectTo:'head' as const},
   {tag:'link',attrs:{rel:'icon',type:'image/svg+xml',href:'favicon.svg'},injectTo:'head' as const},
   {tag:'link',attrs:{rel:'apple-touch-icon',href:'icons/apple-touch-icon.png'},injectTo:'head' as const},
  ]},
  closeBundle(){
   if(!outDir)return;
   const files:string[]=[];
   const walk=(dir:string)=>{for(const name of readdirSync(dir)){const full=join(dir,name);if(statSync(full).isDirectory())walk(full);else files.push(relative(outDir,full).split(sep).join('/'));}};
   walk(outDir);
   const shell=files.filter(f=>f!=='sw.js'&&!/^models\/body-/.test(f));
   const version=createHash('sha1').update(shell.map(f=>f+':'+statSync(join(outDir,f)).size).join('|')).digest('hex').slice(0,10);
   const swPath=join(outDir,'sw.js');
   const sw=readFileSync(swPath,'utf8').replace('__VERSION__',version).replace('/*__PRECACHE__*/[]',JSON.stringify(['./',...shell.map(f=>'./'+f)]));
   writeFileSync(swPath,sw);
  },
 };
}

export default defineConfig({
 base:'./',
 root:path('./web'),
 publicDir:path('./public'),
 plugins:[react(),pseudoPwa()],
 resolve:{alias:{'@':path('./')}},
 css:{postcss:{plugins:[tailwindcss()]}},
 server:{watch:{usePolling:true}},
 build:{outDir:path('./dist'),emptyOutDir:true,target:'es2020',chunkSizeWarningLimit:1500},
});
