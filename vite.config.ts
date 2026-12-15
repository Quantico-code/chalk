import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({base:'/chalk/',plugins:[tailwind(),{
 name:'offline-shell',apply:'build',enforce:'post',
 generateBundle(_,bundle){
  // Relative URLs resolve against /chalk/sw.js, so this works under any sub-path.
  const files=['./','./launch/','./manifest.webmanifest','./reader.svg','./chalk.svg','./launch/fonts/fraunces.woff2','./launch/fonts/fraunces-italic.woff2','./launch/fonts/manrope.woff2','./launch/launch.css','./launch/launch.js',...Object.keys(bundle).map(f=>'./'+f)]
  this.emitFile({type:'asset',fileName:'sw.js',source:`
const version='chalk-${Date.now()}', files=${JSON.stringify(files)};
const shell=new URL('./',self.location.href).href, scope=new URL('./',self.location.href).pathname;
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('chalk-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request, u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(scope))return;
 e.respondWith(caches.open(version).then(async c=>{
  const hit=await c.match(req,{ignoreSearch:true,ignoreVary:true});
  if(hit)return hit;
  try{return await fetch(req)}catch(err){
   if(req.mode==='navigate'){const page=await c.match(shell,{ignoreVary:true});if(page)return page}
   throw err
  }
 }));
});`})
 }
}]})
