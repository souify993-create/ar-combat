const CACHE='wafapass-shell-v19';
const APP_SHELL=['./','./index.html','./manifest.json','./app.js','./wafapass-logo.svg','./wallet-metamask.svg','./wallet-bybit.svg','./wallet-phantom.svg','./wallet-trust.svg'];
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(APP_SHELL);await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('wafapass-shell-')&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})())});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 const url=new URL(request.url);
 if(request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/app.js')||url.pathname.endsWith('/manifest.json')){
  event.respondWith((async()=>{try{const response=await fetch(request,{cache:'no-store'});if(response.ok&&url.pathname.endsWith('/index.html')){const cache=await caches.open(CACHE);cache.put('./index.html',response.clone())}return response}catch(error){const cached=await caches.match(request);if(cached)return cached;return caches.match('./index.html')}})());
 }
});
