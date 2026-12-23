const prefix='rally-'+new URL(self.registration.scope).pathname+'-'
const version=prefix+'1.1.0'
const files=['./','./index.html','./app.css','./graphics.js','./core.js','./voice.js','./voice.wav','./app.js','./controls.js','./app.webmanifest','./apple.png','./icon.png','./rally.png']
const paths=new Set(files.map(path=>new URL(path,self.registration.scope).pathname))
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version)
  await Promise.all(files.map(async path=>{
    const response=await fetch(path,{cache:'reload',credentials:'same-origin'})
    if (!response.ok || new URL(response.url).origin!==self.location.origin ||
         (path.endsWith('.js') && !response.headers.get('content-type')?.includes('javascript'))) throw new Error(path)
    await cache.put(path,response)
  }))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url)
  if(e.request.method!=='GET'||url.origin!==self.location.origin||!paths.has(url.pathname))return
  e.respondWith(caches.open(version).then(cache=>cache.match(e.request,{ignoreSearch:true})).then(cached=>cached||fetch(e.request)))
})
