'use strict';
// Bump version whenever a precached asset changes. Scope isolates installations.
const PREFIX = 'toolsinreach-pwa-' + self.registration.scope + '-';
const CACHE = PREFIX + 'pages-app-polish-13';
const assets = ['index.html','offline.html','manifest.webmanifest','assets/offline-catalog.js','assets/offline.js','assets/directory-v2.js','assets/directory-light-8.js','assets/directory-live-9.js','assets/directory-live-9.js?v=13','merge-pdf.html','resize-image.html','assets/local-file-tools.css','assets/pdf-lib-1.17.1.min.js','assets/pdf-merge.js','assets/resize-image.js','assets/home-light-8.css','assets/home-light-8.css?v=13','assets/header-v1.js','assets/header-v1.js?v=13','assets/header-v1.css','assets/header-v1.css?v=13','assets/directory-v2.css','assets/style.css','assets/engine.js', 'assets/regex-worker.js','assets/app.js','assets/pwa.js','assets/pwa.js?v=13','assets/pull-tab-logo-light.png','assets/pull-tab-logo-dark.png','assets/pull-tab-icon-32.png','assets/pull-tab-icon-192.png','assets/pull-tab-icon-512.png','assets/pull-tab-icon-maskable-512.png'];
const urls = new Set(assets.map(path => new URL(path,self.registration.scope).href));
const offline = new URL('offline.html',self.registration.scope).href;
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload',credentials:'omit',redirect:'error'}))))));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  for (const key of await caches.keys()) if ((key.startsWith(PREFIX) && key !== CACHE) || key === 'tools-hub-static-v3-darkfix') await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message', event => { if(event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting()); });
self.addEventListener('fetch', event => {
  const request=event.request, url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope)) return;
  // Never cache authenticated pages, form submissions, uploads or tool results.
  if(request.mode==='navigate') {
    event.respondWith((async()=>{try{return await fetch(request,{cache:'no-cache'});}catch{const cache=await caches.open(CACHE);const localTool=["merge-pdf.html","resize-image.html"].map(p=>new URL(p,self.registration.scope)).find(u=>u.pathname===url.pathname);return (localTool&&await cache.match(localTool.href))||await cache.match(offline)||new Response('Offline resources are not ready. Connect to the internet and try again.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});}})());return;
  }
  if(urls.has(url.href)) event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(request)||fetch(request);})());
});
