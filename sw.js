const nameOfCache='softhour-__BUILD__'
const assets=['/','/supabase.js','/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png','/SoftHour.js']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(nameOfCache)
 await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('softhour-')&&key!==nameOfCache)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin||!assets.includes(u.pathname))return
 event.respondWith((async()=>{
 try{return await fetch(r)}catch(error){
 const cached=await (await caches.open(nameOfCache)).match(u.pathname)
 if(!cached)throw error
 return cached
 }
 })())
})