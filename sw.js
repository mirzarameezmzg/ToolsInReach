'use strict';
// Versioned static app shell. Never cache submissions, uploads or results.
const PREFIX='toolsinreach-pwa-'+self.registration.scope+'-';
const CACHE=PREFIX+'pages-workbench-26';
const assets=['index.html','offline.html','merge-pdf.html','resize-image.html','file-download.html','about.html','privacy.html','terms.html','word-counter.html','character-counter.html','slug.html','json-format.html','json-validate.html','percentage.html','random-password.html','base64-encode.html','base64-decode.html','utm-builder.html','date-diff.html','manifest.webmanifest','assets/manrope-latin.woff2','assets/workbench-hero.webp','assets/app-shell-v26.css','assets/app-shell-v26.js','assets/file-shell-v26.css','assets/file-shell-v26.js','assets/engine-v17.js','assets/regex-worker.js','assets/pdf-lib-1.17.1.min.js','assets/pdf-merge.js','assets/resize-image.js','assets/info-v25.css','assets/file-download-v24.css','assets/file-download-v24.js','assets/social-export.js','assets/pull-tab-logo-light.png','assets/pull-tab-logo-dark.png','assets/pull-tab-icon-32.png','assets/pull-tab-icon-192.png','assets/pull-tab-icon-512.png','assets/pull-tab-icon-maskable-512.png'];
const root=new URL(self.registration.scope);
const urlFor=p=>new URL(p,root).href;
const urls=new Set(assets.map(urlFor));
const pages=new Map(['index.html','offline.html','merge-pdf.html','resize-image.html','file-download.html','about.html','privacy.html','terms.html','word-counter.html','character-counter.html','slug.html','json-format.html','json-validate.html','percentage.html','random-password.html','base64-encode.html','base64-decode.html','utm-builder.html','date-diff.html'].map(p=>[new URL(p,root).pathname,urlFor(p)]));
pages.set(root.pathname,urlFor('index.html'));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 // The versioned PDF library is immutable; reuse it during upgrades when already cached.
 const pdf='assets/pdf-lib-1.17.1.min.js';
 const previous=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE);
 for(const key of previous){const saved=await (await caches.open(key)).match(urlFor(pdf));if(saved){await cache.put(urlFor(pdf),saved);break}}
 const hasPDF=!!await cache.match(urlFor(pdf));
 await cache.addAll(assets.filter(p=>p!==pdf||!hasPDF).map(p=>new Request(urlFor(p),{cache:'reload',credentials:'omit',redirect:'error'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if((key.startsWith(PREFIX)&&key!==CACHE)||key==='tools-hub-static-v3-darkfix')await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 // Legacy clients may still request an explicit upgrade; new clients never expose a button.
 if(event.data?.type==='SKIP_WAITING'){event.waitUntil(self.skipWaiting());return}
 if(event.data?.type!=='ACTIVATE_WHEN_SAFE'||!event.source?.id)return;
 event.waitUntil((async()=>{
  const windows=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(root.href));
  if(windows.length!==1||windows[0].id!==event.source.id)return;
  const current=new URL(windows[0].url);
  if([root.pathname,new URL('index.html',root).pathname,new URL('offline.html',root).pathname].includes(current.pathname)&&!current.searchParams.has('tool'))await self.skipWaiting();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==root.origin||!url.href.startsWith(root.href))return;
 if(request.mode==='navigate'){
  const canonical=pages.get(url.pathname);
  if(!canonical)return;
  // The catalog and tool routes are static shells: query selections are interpreted by client JS.
  // The active service worker's entire version is cached atomically, so HTML and bundles cannot drift.
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(canonical))||fetch(request)})());return;
 }
 if(urls.has(url.href))event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(request))||fetch(request)})());
});
