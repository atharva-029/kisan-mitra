/* Offline shell, never cache API/forecast/AI requests or photos. */
const CACHE='kisan-mitra-shell-v2';
const SHELL=['/','/indian_locations.js','/weather3d.js','/app.js','/farm-notebook.js','/dashboard.js','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(SHELL);
 // Vite emits hashed stylesheet links. Cache the actual deployed shell asset.
 const page=await cache.match('/');
 const markup=await page.text();
 const assets=[...markup.matchAll(/(?:href|src)=["'](\/assets\/[^"']+)["']/g)].map(x=>x[1]);
 await Promise.allSettled(assets.map(path=>cache.add(path)));
 const cssAssets=assets.filter(path=>path.endsWith('.css'));
 for(const path of cssAssets){const r=await cache.match(path);if(r){const css=await r.text();const fonts=[...css.matchAll(/url\(["']?(\/assets\/[^)"']+)["']?\)/g)].map(x=>x[1]);await Promise.allSettled(fonts.filter(f=>f.endsWith('.woff2')).map(f=>cache.add(f)));}}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('kisan-mitra-shell-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(req.mode==='navigate'){
  event.respondWith((async()=>{try{const res=await fetch(req);if(res.ok){const cache=await caches.open(CACHE);await cache.put('/',res.clone());}return res;}catch{return await caches.match('/')||new Response('Kisan Mitra offline. Open once while online to cache the app.',{status:503,headers:{'Content-Type':'text/plain'}});}})());return;
 }
 if(SHELL.includes(url.pathname)||url.pathname.startsWith('/assets/')){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(req);if(cached)return cached;const res=await fetch(req);if(res.ok)await cache.put(req,res.clone());return res;})());
 }
});
