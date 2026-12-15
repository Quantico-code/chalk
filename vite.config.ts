import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({plugins:[tailwind(),{
 name:'offline-shell',apply:'build',enforce:'post',
 generateBundle(_,bundle){
  const files=['/','/manifest.webmanifest','/reader.svg','/chalk.svg',...Object.keys(bundle).map(f=>'/'+f)]
  this.emitFile({type:'asset',fileName:'sw.js',source:`
const version='chalk-${Date.now()}', files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('chalk-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(u.pathname))e.respondWith(caches.open(version).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)));
});`})
 }
}]})
